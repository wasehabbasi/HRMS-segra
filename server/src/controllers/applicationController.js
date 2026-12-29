
import pool from '../config/db.js';

const allowedStatuses = [
    'APPLIED',
    'SCREENING',
    'SHORTLISTED',
    'INTERVIEW',
    'SELECTED',
    'REJECTED',
    'HIRED'
];

export async function getApplications(req, res, next) {
    try {
        const [rows] = await pool.query(`
      SELECT
        a.id,
        a.candidate_id,
        a.job_id,
        a.status,
        a.source,
        a.notes,
        a.applied_at,
        a.match_score,
        a.match_reasons,
        a.screening_status,
        c.first_name,
        c.last_name,
        c.email,
        j.title AS job_title
      FROM applications a
      JOIN candidates c ON c.id = a.candidate_id
      JOIN jobs j ON j.id = a.job_id
      ORDER BY a.applied_at DESC
    `);

        res.json(rows);
    } catch (error) {
        next(error);
    }
}

export async function createApplication(req, res, next) {
    try {
        const { candidate_id, job_id, source, notes } = req.body;

        if (!candidate_id || !job_id) {
            return res.status(400).json({
                message: 'Candidate and job are required.'
            });
        }

        const [jobs] = await pool.query(
            'SELECT id, status FROM jobs WHERE id = ?',
            [job_id]
        );

        if (!jobs.length) {
            return res.status(404).json({ message: 'Job not found.' });
        }

        if (jobs[0].status !== 'OPEN') {
            return res.status(400).json({
                message: 'Applications can only be created for open jobs.'
            });
        }

        const [candidates] = await pool.query(
            'SELECT id FROM candidates WHERE id = ?',
            [candidate_id]
        );

        if (!candidates.length) {
            return res.status(404).json({ message: 'Candidate not found.' });
        }

        const [result] = await pool.query(
            `INSERT INTO applications
       (candidate_id, job_id, source, notes)
       VALUES (?, ?, ?, ?)`,
            [candidate_id, job_id, source || null, notes || null]
        );

        res.status(201).json({
            message: 'Application created successfully.',
            id: result.insertId
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'This candidate has already applied for this job.'
            });
        }
        next(error);
    }
}

export async function updateApplicationStatus(req, res, next) {
    try {
        const { status } = req.body;

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid application status.'
            });
        }

        const [result] = await pool.query(
            'UPDATE applications SET status = ? WHERE id = ?',
            [status, req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: 'Application not found.'
            });
        }

        res.json({ message: 'Application status updated successfully.' });
    } catch (error) {
        next(error);
    }
}

export async function updateScreeningDecision(req, res, next) {
    try {
        const { decision } = req.body;

        const allowedDecisions = [
            'SHORTLISTED',
            'REVIEW',
            'REJECTED'
        ];

        if (!allowedDecisions.includes(decision)) {
            return res.status(400).json({
                message: 'Invalid screening decision.'
            });
        }

        let applicationStatus = 'SCREENING';
        let screeningStatus = 'REVIEW';

        if (decision === 'SHORTLISTED') {
            applicationStatus = 'SHORTLISTED';
            screeningStatus = 'SHORTLISTED';
        }

        if (decision === 'REJECTED') {
            applicationStatus = 'REJECTED';
            screeningStatus = 'REJECTED';
        }

        const [result] = await pool.query(
            `UPDATE applications
             SET status = ?, screening_status = ?
             WHERE id = ?`,
            [
                applicationStatus,
                screeningStatus,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: 'Application not found.'
            });
        }

        res.json({
            message: 'Screening decision saved successfully.'
        });

    } catch (error) {
        next(error);
    }
}

// export async function updateScreeningDecision(req, res, next) {
//     try {
//         const { decision } = req.body;

//         const decisions = ['SHORTLISTED', 'REVIEW', 'REJECTED'];

//         if (!decisions.includes(decision)) {
//             return res.status(400).json({
//                 message: 'Invalid screening decision.'
//             });
//         }

//         const applicationStatus =
//             decision === 'SHORTLISTED' ? 'SHORTLISTED' :
//             decision === 'REJECTED' ? 'REJECTED' :
//             'SCREENING';

//         const [result] = await pool.query(
//             `UPDATE applications
//              SET status = ?, screening_status = ?
//              WHERE id = ?`,
//             [applicationStatus, decision, req.params.id]
//         );

//         if (!result.affectedRows) {
//             return res.status(404).json({
//                 message: 'Application not found.'
//             });
//         }

//         res.json({
//             message: 'Screening decision saved successfully.'
//         });

//     } catch (error) {
//         next(error);
//     }
// }

export async function deleteApplication(req, res, next) {
    try {
        const [result] = await pool.query(
            'DELETE FROM applications WHERE id = ?',
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: 'Application not found.'
            });
        }

        res.json({ message: 'Application deleted successfully.' });
    } catch (error) {
        next(error);
    }
}
