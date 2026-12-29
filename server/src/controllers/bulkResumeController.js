
import pool from '../config/db.js';
import mammoth from 'mammoth';
import path from 'path';
import fs from 'fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');

function extractEmail(text) {
    return text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase() || null;
}

function extractPhone(text) {
    return text.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim() || null;
}

function extractName(text, originalName) {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

    const firstLine = lines.find(line =>
        /^[a-zA-Z][a-zA-Z .'-]{2,50}$/.test(line) &&
        !/resume|curriculum vitae|profile|contact|email/i.test(line)
    );

    const name = firstLine || path.parse(originalName).name;
    const parts = name.trim().split(/\s+/);

    return {
        first_name: parts[0] || 'Unknown',
        last_name: parts.slice(1).join(' ') || 'Candidate'
    };
}

function extractExperience(text) {
    const match = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*years?\s+(?:of\s+)?experience/i);
    return match ? Number(match[1]) : 0;
}

function extractSkills(text) {
    const skillsList = [
        'JavaScript', 'TypeScript', 'React', 'Node.js',
        'Express', 'MySQL', 'MongoDB', 'Python',
        'Java', 'PHP', 'HTML', 'CSS', 'AWS',
        'Docker', 'Git', 'Angular', 'Vue'
    ];

    const lowerText = text.toLowerCase();

    return skillsList
        .filter(skill => lowerText.includes(skill.toLowerCase()))
        .join(', ');
}

function calculateMatchScore(candidateSkills, candidateExperience, job) {
    const requiredSkills = (job.required_skills || '')
        .split(',')
        .map(skill => skill.trim().toLowerCase())
        .filter(Boolean);

    const candidateSkillList = (candidateSkills || '')
        .split(',')
        .map(skill => skill.trim().toLowerCase());

    let skillScore = 100;

    if (requiredSkills.length > 0) {
        const matchedSkills = requiredSkills.filter(skill =>
            candidateSkillList.includes(skill)
        );

        skillScore = (matchedSkills.length / requiredSkills.length) * 100;
    }

    const minimumExperience = Number(job.min_experience_years || 0);
    let experienceScore = 100;

    if (minimumExperience > 0) {
        experienceScore = Math.min(
            (Number(candidateExperience) / minimumExperience) * 100,
            100
        );
    }

    return Number(
        (skillScore * 0.7 + experienceScore * 0.3).toFixed(2)
    );
}

async function extractResumeText(file) {
    const buffer = await fs.readFile(file.path);
    const extension = path.extname(file.originalname).toLowerCase();

    if (extension === '.pdf') {
        const result = await pdf(buffer);
        return result.text;
    }

    if (extension === '.docx') {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
    }

    throw new Error('Only PDF and DOCX files are supported.');
}

export async function bulkUploadResumes(req, res, next) {
    const results = {
        total: req.files?.length || 0,
        imported: 0,
        skipped: 0,
        candidates: [],
        errors: []
    };

    try {
        if (!req.files?.length) {
            return res.status(400).json({
                message: 'Please select resume files.'
            });
        }

        const jobId = Number(req.body.job_id);

        if (!Number.isInteger(jobId) || jobId <= 0) {
            return res.status(400).json({
                message: 'Please select a valid job.'
            });
        }

        const [jobs] = await pool.query(
            `SELECT id, title, required_skills,
          min_experience_years, screening_threshold
   FROM jobs
   WHERE id = ? AND status = 'OPEN'`,
            [jobId]
        );

        if (!jobs.length) {
            return res.status(404).json({
                message: 'Selected job not found or not open.'
            });
        }

        const selectedJob = jobs[0];

        for (const file of req.files) {
            try {
                const extension = path.extname(file.originalname).toLowerCase();

                if (!['.pdf', '.docx'].includes(extension)) {
                    throw new Error('Only PDF and DOCX files are supported.');
                }

                const resumeText = await extractResumeText(file);

                if (!resumeText.trim()) {
                    throw new Error('No readable text found in resume.');
                }

                const email = extractEmail(resumeText);

                if (!email) {
                    throw new Error('Email address not found in resume.');
                }

                const name = extractName(resumeText, file.originalname);
                const phone = extractPhone(resumeText);
                const skills = extractSkills(resumeText);
                const experience = extractExperience(resumeText);

                const resumePath = path.relative(
                    process.cwd(),
                    file.path
                ).replace(/\\/g, '/');

                const [existing] = await pool.query(
                    'SELECT id FROM candidates WHERE email = ?',
                    [email]
                );

                if (existing.length) {
                    throw new Error('Candidate already exists: ' + email);
                }

                const [insert] = await pool.query(
                    `INSERT INTO candidates
           (first_name, last_name, email, phone, skills,
            experience_years, resume_path, resume_text)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        name.first_name,
                        name.last_name,
                        email,
                        phone,
                        skills || null,
                        experience,
                        resumePath,
                        resumeText
                    ]
                );

                const matchScore = calculateMatchScore(
                    skills,
                    experience,
                    selectedJob
                );

                const threshold = Number(
                    selectedJob.screening_threshold || 70
                );

                const applicationStatus =
                    matchScore >= threshold ? 'INTERVIEW' : 'SCREENING';

                await pool.query(
                    `INSERT INTO applications
   (candidate_id, job_id, status, source, notes, match_score, match_reasons)
   VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        insert.insertId,
                        jobId,
                        applicationStatus,
                        'BULK_UPLOAD',
                        'Automatically screened against ' + selectedJob.title,
                        matchScore,
                        `Matched skills: ${skills || 'Not detected'}; Experience: ${experience} years`
                    ]
                );

                results.imported++;

                results.candidates.push({
                    id: insert.insertId,
                    name: `${name.first_name} ${name.last_name}`,
                    email,
                    skills,
                    experience_years: experience,
                    match_score: matchScore,
                    application_status: applicationStatus
                });

            } catch (error) {
                results.skipped++;
                results.errors.push({
                    file: file.originalname,
                    reason: error.message
                });

                await fs.unlink(file.path).catch(() => { });
            }
        }

        res.status(200).json({
            message: 'Bulk resume processing completed.',
            ...results
        });

    } catch (error) {
        next(error);
    }
}
