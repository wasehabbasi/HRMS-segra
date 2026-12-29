import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from './config/db.js';
dotenv.config();
try {
  const passwordHash = await bcrypt.hash('Admin@12345', 12);
  await pool.execute(
    `INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'ADMIN')
     ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash), role='ADMIN', is_active=TRUE`,
    ['System Admin', 'admin@peopleflow.local', passwordHash]
  );
  console.log('Admin user ready: admin@peopleflow.local / Admin@12345');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { await pool.end(); }
 