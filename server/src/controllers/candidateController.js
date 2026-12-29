
import pool from '../config/db.js';

import path from 'path';
import fs from 'fs/promises';

export async function getCandidates(req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT id, first_name, last_name, email, phone,
             skills, experience_years, created_at
      FROM candidates
      ORDER BY created_at DESC
    `);
    res.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function createCandidate(req, res, next) {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      skills,
      experience_years
    } = req.body;

    if (!first_name || !last_name || !email) {
      return res.status(400).json({
        message: 'First name, last name and email are required.'
      });
    }

    const [result] = await pool.query(
      `INSERT INTO candidates
       (first_name, last_name, email, phone, skills, experience_years)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        first_name.trim(),
        last_name.trim(),
        email.trim().toLowerCase(),
        phone || null,
        skills || null,
        Number(experience_years || 0)
      ]
    );

    res.status(201).json({
      message: 'Candidate created successfully.',
      id: result.insertId
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Candidate already exists.'
      });
    }
    next(error);
  }
}

export async function updateCandidate(req, res, next) {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      skills,
      experience_years
    } = req.body;

    const [result] = await pool.query(
      `UPDATE candidates SET
       first_name = ?, last_name = ?, email = ?,
       phone = ?, skills = ?, experience_years = ?
       WHERE id = ?`,
      [
        first_name,
        last_name,
        email,
        phone || null,
        skills || null,
        Number(experience_years || 0),
        req.params.id
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    res.json({ message: 'Candidate updated successfully.' });
  } catch (error) {
    next(error);
  }
}

export async function deleteCandidate(req, res, next) {
  try {
    const [result] = await pool.query(
      'DELETE FROM candidates WHERE id = ?',
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    res.json({ message: 'Candidate deleted successfully.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'Candidate has applications and cannot be deleted.'
      });
    }
    next(error);
  }
}

export async function uploadCandidateResume(req, res, next) {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({
        message: 'Please select a resume file.'
      });
    }

    const [result] = await pool.query(
      'SELECT resume_path FROM candidates WHERE id = ?',
      [id]
    );

    if (!result.length) {
      await fs.unlink(req.file.path);
      return res.status(404).json({
        message: 'Candidate not found.'
      });
    }

    const oldResume = result[0].resume_path;

    const resumePath = path.relative(
      process.cwd(),
      req.file.path
    ).replace(/\\/g, '/');

    await pool.query(
      'UPDATE candidates SET resume_path = ? WHERE id = ?',
      [resumePath, id]
    );

    if (oldResume) {
      const oldPath = path.resolve(process.cwd(), oldResume);
      await fs.unlink(oldPath).catch(() => {});
    }

    res.json({
      message: 'Resume uploaded successfully.',
      resume_path: resumePath
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadCandidateResume(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT resume_path FROM candidates WHERE id = ?',
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        message: 'Candidate not found.'
      });
    }

    if (!rows[0].resume_path) {
      return res.status(404).json({
        message: 'No resume uploaded for this candidate.'
      });
    }

    const resumePath = path.resolve(
      process.cwd(),
      rows[0].resume_path
    );

    const uploadDirectory = path.resolve('uploads/resumes');

    if (!resumePath.startsWith(uploadDirectory + path.sep)) {
      return res.status(400).json({
        message: 'Invalid resume path.'
      });
    }

    await fs.access(resumePath);

    res.download(resumePath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({
        message: 'Resume file not found.'
      });
    }

    next(error);
  }
}

export async function getCandidateProfile(req, res, next) {
    try {
        const { id } = req.params;

        const [candidates] = await pool.query(
            `SELECT
                id,
                first_name,
                last_name,
                email,
                phone,
                skills,
                experience_years,
                education,
                resume_path,
                resume_text,
                created_at
             FROM candidates
             WHERE id = ?`,
            [id]
        );

        if (!candidates.length) {
            return res.status(404).json({
                message: 'Candidate not found.'
            });
        }

        const [applications] = await pool.query(
            `SELECT
                a.id,
                a.job_id,
                a.status,
                a.source,
                a.notes,
                a.applied_at,
                a.match_score,
                a.match_reasons,
                a.screening_status,
                j.title AS job_title
             FROM applications a
             LEFT JOIN jobs j ON j.id = a.job_id
             WHERE a.candidate_id = ?
             ORDER BY a.applied_at DESC`,
            [id]
        );

        res.json({
            candidate: candidates[0],
            applications
        });

    } catch (error) {
        next(error);
    }
}