
import pool from '../config/db.js';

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
