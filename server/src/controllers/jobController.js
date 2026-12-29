import pool from '../config/db.js';

const allowedTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'];
const allowedStatuses = ['DRAFT', 'OPEN', 'CLOSED'];

export async function listJobs(_req, res, next) {
  try {
    const [rows] = await pool.execute(`
      SELECT j.id, j.title, j.location, j.employment_type, j.description,j.required_skills,
              j.min_experience_years,
              j.education_requirement,
              j.screening_threshold,
             j.status, j.created_at, j.department_id,
             d.name AS department,
             u.name AS created_by_name,
             (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applications_count
      FROM jobs j
      LEFT JOIN departments d ON d.id = j.department_id
      LEFT JOIN users u ON u.id = j.created_by
      ORDER BY j.created_at DESC
    `);
    res.json(rows);
  } catch (error) { next(error); }
}

export async function createJob(req, res, next) {
  try {
    const {
      title,
      department_id,
      location,
      employment_type = 'FULL_TIME',
      description,
      status = 'DRAFT',
      required_skills,
      min_experience_years = 0,
      education_requirement,
      screening_threshold = 70
    } = req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'Job title and description are required.' });
    }
    if (!allowedTypes.includes(employment_type) || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid employment type or job status.' });
    }
    const [result] = await pool.execute(
      `INSERT INTO jobs
   (title, department_id, location, employment_type, description,
    status, created_by, required_skills, min_experience_years,
    education_requirement, screening_threshold)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        department_id || null,
        location?.trim() || null,
        employment_type,
        description.trim(),
        status,
        req.user.id,
        required_skills || null,
        Number(min_experience_years),
        education_requirement || null,
        Number(screening_threshold)
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Job created successfully.' });
  } catch (error) { next(error); }
}

export async function updateJob(req, res, next) {
  try {
    const { title, department_id, location, employment_type, description, status } = req.body;
    if (employment_type && !allowedTypes.includes(employment_type)) return res.status(400).json({ message: 'Invalid employment type.' });
    if (status && !allowedStatuses.includes(status)) return res.status(400).json({ message: 'Invalid job status.' });
    const [result] = await pool.execute(
      `UPDATE jobs SET title=COALESCE(?, title), department_id=COALESCE(?, department_id),
       location=COALESCE(?, location), employment_type=COALESCE(?, employment_type),
       description=COALESCE(?, description), status=COALESCE(?, status) WHERE id=?`,
      [title ?? null, department_id ?? null, location ?? null, employment_type ?? null, description ?? null, status ?? null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Job not found.' });
    res.json({ message: 'Job updated successfully.' });
  } catch (error) { next(error); }
}

export async function deleteJob(req, res, next) {
  try {
    const [apps] = await pool.execute('SELECT COUNT(*) AS total FROM applications WHERE job_id=?', [req.params.id]);
    if (apps[0].total > 0) return res.status(409).json({ message: 'This job has applications. Close it instead of deleting it.' });
    const [result] = await pool.execute('DELETE FROM jobs WHERE id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Job not found.' });
    res.json({ message: 'Job deleted successfully.' });
  } catch (error) { next(error); }
}

export async function listDepartments(_req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT id, name FROM departments ORDER BY name');
    res.json(rows);
  } catch (error) { next(error); }
}
