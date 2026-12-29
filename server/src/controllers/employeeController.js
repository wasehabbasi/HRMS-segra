import pool from '../config/db.js';

export async function listEmployees(req, res, next) {
  try {
    const [rows] = await pool.execute(`SELECT e.id, e.employee_code, e.first_name, e.last_name, e.phone, e.hire_date, e.status,
      e.department_id, e.job_title, d.name AS department, u.email
      FROM employees e LEFT JOIN departments d ON d.id=e.department_id LEFT JOIN users u ON u.id=e.user_id
      ORDER BY e.created_at DESC`);
    res.json(rows);
  } catch (error) { next(error); }
}

export async function createEmployee(req, res, next) {
  const { employee_code, first_name, last_name, email, phone, department_id, job_title, hire_date } = req.body;
  if (!employee_code || !first_name || !last_name || !email) return res.status(400).json({ message: 'Employee code, name and email are required.' });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute('SELECT id FROM users WHERE email=?', [email.toLowerCase().trim()]);
    if (existing.length) { await connection.rollback(); return res.status(409).json({ message: 'Email already exists.' }); }
    const temporaryPassword = Math.random().toString(36).slice(-12) + 'A1!';
    const bcrypt = (await import('bcryptjs')).default;
    const hash = await bcrypt.hash(temporaryPassword, 12);
    const [user] = await connection.execute('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)', [`${first_name} ${last_name}`, email.toLowerCase().trim(), hash, 'EMPLOYEE']);
    const [employee] = await connection.execute(`INSERT INTO employees
      (user_id,employee_code,first_name,last_name,phone,department_id,job_title,hire_date)
      VALUES (?,?,?,?,?,?,?,?)`, [user.insertId, employee_code, first_name, last_name, phone || null, department_id || null, job_title || null, hire_date || null]);
    await connection.commit();
    res.status(201).json({ id: employee.insertId, message: 'Employee created. Set up a secure password invitation flow before production.' });
  } catch (error) { await connection.rollback(); next(error); }
  finally { connection.release(); }
}

export async function updateEmployee(req, res, next) {
  try {
    const { first_name, last_name, phone, department_id, job_title, status } = req.body;
    const [result] = await pool.execute(`UPDATE employees SET first_name=COALESCE(?,first_name), last_name=COALESCE(?,last_name),
      phone=COALESCE(?,phone), department_id=COALESCE(?,department_id), job_title=COALESCE(?,job_title), status=COALESCE(?,status)
      WHERE id=?`, [first_name ?? null, last_name ?? null, phone ?? null, department_id ?? null, job_title ?? null, status ?? null, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Employee not found.' });
    res.json({ message: 'Employee updated.' });
  } catch (error) { next(error); }
}

export async function deleteEmployee(req, res, next) {
  try {
    const [result] = await pool.execute('UPDATE employees SET status=? WHERE id=?', ['INACTIVE', req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Employee not found.' });
    res.json({ message: 'Employee deactivated.' });
  } catch (error) { next(error); }
}
 