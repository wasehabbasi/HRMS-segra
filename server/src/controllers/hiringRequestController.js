
import pool from '../config/db.js';

const allowedTypes = [
    'FULL_TIME',
    'PART_TIME',
    'CONTRACT',
    'INTERNSHIP'
];

export async function listHiringRequests(req, res, next) {
    try {
        let query = `
            SELECT
                h.*,
                d.name AS department_name,
                u.name AS requester_name,
                reviewer.name AS reviewer_name
            FROM hiring_requests h
            LEFT JOIN departments d ON d.id = h.department_id
            LEFT JOIN users u ON u.id = h.requested_by
            LEFT JOIN users reviewer ON reviewer.id = h.reviewed_by
        `;

        const params = [];

        // Employees can only see their own requests.
        if (req.user.role === 'EMPLOYEE') {
            query += ' WHERE h.requested_by = ?';
            params.push(req.user.id);
        }

        query += ' ORDER BY h.created_at DESC';

        const [rows] = await pool.execute(query, params);
        res.json(rows);

    } catch (error) {
        next(error);
    }
}

export async function createHiringRequest(req, res, next) {
    try {
        const {
            department_id,
            job_title,
            employment_type = 'FULL_TIME',
            positions = 1,
            experience_required,
            education_required,
            required_skills,
            job_description,
            justification
        } = req.body;

        if (
            !department_id ||
            !job_title?.trim() ||
            !job_description?.trim()
        ) {
            return res.status(400).json({
                message: 'Department, job title and job description are required.'
            });
        }

        if (!allowedTypes.includes(employment_type)) {
            return res.status(400).json({
                message: 'Invalid employment type.'
            });
        }

        if (!Number.isInteger(Number(positions)) || Number(positions) < 1) {
            return res.status(400).json({
                message: 'Positions must be at least 1.'
            });
        }

        const [departments] = await pool.execute(
            'SELECT id FROM departments WHERE id = ?',
            [department_id]
        );

        if (!departments.length) {
            return res.status(404).json({
                message: 'Department not found.'
            });
        }

        const [result] = await pool.execute(
            `INSERT INTO hiring_requests (
                department_id,
                requested_by,
                job_title,
                employment_type,
                positions,
                experience_required,
                education_required,
                required_skills,
                job_description,
                justification
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                department_id,
                req.user.id,
                job_title.trim(),
                employment_type,
                Number(positions),
                experience_required || null,
                education_required || null,
                required_skills || null,
                job_description.trim(),
                justification || null
            ]
        );

        res.status(201).json({
            id: result.insertId,
            message: 'Hiring request submitted successfully.'
        });

    } catch (error) {
        next(error);
    }
}

export async function reviewHiringRequest(req, res, next) {
    try {
        const { status, review_notes } = req.body;

        if (!['APPROVED', 'REJECTED'].includes(status)) {
            return res.status(400).json({
                message: 'Status must be APPROVED or REJECTED.'
            });
        }

        const [result] = await pool.execute(
            `UPDATE hiring_requests
             SET status = ?,
                 reviewed_by = ?,
                 reviewed_at = NOW(),
                 review_notes = ?
             WHERE id = ? AND status = 'PENDING'`,
            [
                status,
                req.user.id,
                review_notes || null,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: 'Pending hiring request not found.'
            });
        }

        res.json({
            message: `Hiring request ${status.toLowerCase()} successfully.`
        });

    } catch (error) {
        next(error);
    }
}
