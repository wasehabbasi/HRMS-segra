
import pool from '../config/db.js';

export async function getOffers(req, res, next) {
    try {
        const [rows] = await pool.query(`
            SELECT
                o.*,
                a.candidate_id,
                CONCAT(c.first_name, ' ', c.last_name) AS candidate_name,
                c.email AS candidate_email
            FROM offers o
            JOIN applications a ON a.id = o.application_id
            JOIN candidates c ON c.id = a.candidate_id
            ORDER BY o.created_at DESC
        `);

        res.json(rows);
    } catch (error) {
        next(error);
    }
}

export async function createOffer(req, res, next) {
    try {
        const {
            application_id,
            job_title,
            salary,
            joining_date,
            offer_date,
            expiry_date,
            notes
        } = req.body;

        if (!application_id || !job_title || salary == null || !offer_date) {
            return res.status(400).json({
                message: 'Application, job title, salary and offer date are required.'
            });
        }

        const [applications] = await pool.query(
            'SELECT id FROM applications WHERE id = ?',
            [application_id]
        );

        if (!applications.length) {
            return res.status(404).json({
                message: 'Application not found.'
            });
        }

        const [result] = await pool.query(
            `INSERT INTO offers
            (application_id, job_title, salary, joining_date, offer_date, expiry_date, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                application_id,
                job_title,
                salary,
                joining_date || null,
                offer_date,
                expiry_date || null,
                notes || null
            ]
        );

        res.status(201).json({
            message: 'Offer created successfully.',
            id: result.insertId
        });
    } catch (error) {
        next(error);
    }
}

export async function updateOffer(req, res, next) {
    try {
        const { id } = req.params;
        const {
            salary,
            joining_date,
            expiry_date,
            status,
            notes
        } = req.body;

        const [result] = await pool.query(
            `UPDATE offers
             SET salary = COALESCE(?, salary),
                 joining_date = COALESCE(?, joining_date),
                 expiry_date = COALESCE(?, expiry_date),
                 status = COALESCE(?, status),
                 notes = COALESCE(?, notes)
             WHERE id = ?`,
            [
                salary ?? null,
                joining_date ?? null,
                expiry_date ?? null,
                status ?? null,
                notes ?? null,
                id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: 'Offer not found.' });
        }

        res.json({ message: 'Offer updated successfully.' });
    } catch (error) {
        next(error);
    }
}

export async function deleteOffer(req, res, next) {
    try {
        const [result] = await pool.query(
            'DELETE FROM offers WHERE id = ?',
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ message: 'Offer not found.' });
        }

        res.json({ message: 'Offer deleted successfully.' });
    } catch (error) {
        next(error);
    }
}
