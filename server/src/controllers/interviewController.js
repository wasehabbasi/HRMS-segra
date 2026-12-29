
import pool from '../config/db.js';

const allowedTypes = ['PHONE', 'VIDEO', 'ONSITE'];
const allowedResults = ['PENDING', 'PASS', 'FAIL'];

export async function getInterviews(req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        i.id,
        i.application_id,
        i.scheduled_at,
        i.interview_type,
        i.interviewer,
        i.meeting_link,
        i.feedback,
        i.result,
        a.status AS application_status,
        c.first_name,
        c.last_name,
        c.email,
        j.title AS job_title
      FROM interviews i
      JOIN applications a ON a.id = i.application_id
      JOIN candidates c ON c.id = a.candidate_id
      JOIN jobs j ON j.id = a.job_id
      ORDER BY i.scheduled_at ASC
    `);

    res.json(rows);
  } catch (error) {
    next(error);
  }
}

export async function createInterview(req, res, next) {
  try {
    const {
      application_id,
      scheduled_at,
      interview_type,
      interviewer,
      meeting_link
    } = req.body;

    if (!application_id || !scheduled_at) {
      return res.status(400).json({
        message: 'Application and interview date are required.'
      });
    }

    const date = new Date(scheduled_at);

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        message: 'Invalid interview date.'
      });
    }

    const type = interview_type || 'VIDEO';

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: 'Invalid interview type.'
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
      `INSERT INTO interviews
       (application_id, scheduled_at, interview_type, interviewer, meeting_link)
       VALUES (?, ?, ?, ?, ?)`,
      [
        application_id,
        scheduled_at,
        type,
        interviewer || null,
        meeting_link || null
      ]
    );

    res.status(201).json({
      message: 'Interview scheduled successfully.',
      id: result.insertId
    });
  } catch (error) {
    next(error);
  }
}

export async function updateInterview(req, res, next) {
  try {
    const {
      scheduled_at,
      interview_type,
      interviewer,
      meeting_link,
      feedback,
      result
    } = req.body;

    if (interview_type && !allowedTypes.includes(interview_type)) {
      return res.status(400).json({
        message: 'Invalid interview type.'
      });
    }

    if (result && !allowedResults.includes(result)) {
      return res.status(400).json({
        message: 'Invalid interview result.'
      });
    }

    if (scheduled_at && Number.isNaN(new Date(scheduled_at).getTime())) {
      return res.status(400).json({
        message: 'Invalid interview date.'
      });
    }

    const [existing] = await pool.query(
      'SELECT * FROM interviews WHERE id = ?',
      [req.params.id]
    );

    if (!existing.length) {
      return res.status(404).json({
        message: 'Interview not found.'
      });
    }

    const current = existing[0];

    await pool.query(
      `UPDATE interviews SET
       scheduled_at = ?,
       interview_type = ?,
       interviewer = ?,
       meeting_link = ?,
       feedback = ?,
       result = ?
       WHERE id = ?`,
      [
        scheduled_at ?? current.scheduled_at,
        interview_type ?? current.interview_type,
        interviewer ?? current.interviewer,
        meeting_link ?? current.meeting_link,
        feedback ?? current.feedback,
        result ?? current.result,
        req.params.id
      ]
    );

    res.json({
      message: 'Interview updated successfully.'
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteInterview(req, res, next) {
  try {
    const [result] = await pool.query(
      'DELETE FROM interviews WHERE id = ?',
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: 'Interview not found.'
      });
    }

    res.json({
      message: 'Interview deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}
