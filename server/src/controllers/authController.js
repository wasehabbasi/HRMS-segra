import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.is_active, e.id AS employee_id
       FROM users u LEFT JOIN employees e ON e.user_id = u.id WHERE u.email = ? LIMIT 1`, [email.toLowerCase().trim()]
    );
    const user = rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const payload = { id: user.id, name: user.name, email: user.email, role: user.role, employeeId: user.employee_id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '12h' });
    res.json({ token, user: payload });
  } catch (error) { next(error); }
}

export async function me(req, res) { res.json({ user: req.user }); }
 