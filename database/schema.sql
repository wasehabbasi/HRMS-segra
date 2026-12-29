CREATE DATABASE IF NOT EXISTS hrms_ats CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hrms_ats;

CREATE TABLE departments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL UNIQUE,
 description VARCHAR(255),
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE users (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(150) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role ENUM('ADMIN','HR','RECRUITER','EMPLOYEE') NOT NULL DEFAULT 'EMPLOYEE',
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE employees (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED UNIQUE,
 employee_code VARCHAR(40) NOT NULL UNIQUE,
 first_name VARCHAR(80) NOT NULL,
 last_name VARCHAR(80) NOT NULL,
 phone VARCHAR(30),
 department_id BIGINT UNSIGNED,
 job_title VARCHAR(120),
 hire_date DATE,
 status ENUM('ACTIVE','INACTIVE','ON_LEAVE') NOT NULL DEFAULT 'ACTIVE',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(id),
 FOREIGN KEY (department_id) REFERENCES departments(id)
);
CREATE TABLE jobs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 department_id BIGINT UNSIGNED,
 location VARCHAR(160),
 employment_type ENUM('FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP') DEFAULT 'FULL_TIME',
 description TEXT NOT NULL,
 status ENUM('DRAFT','OPEN','CLOSED') DEFAULT 'DRAFT',
 created_by BIGINT UNSIGNED,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (department_id) REFERENCES departments(id),
 FOREIGN KEY (created_by) REFERENCES users(id)
);
CREATE TABLE candidates (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 first_name VARCHAR(80) NOT NULL,
 last_name VARCHAR(80) NOT NULL,
 email VARCHAR(190) NOT NULL,
 phone VARCHAR(30),
 resume_path VARCHAR(500),
 skills TEXT,
 experience_years DECIMAL(4,1) DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_candidate_email(email)
);
CREATE TABLE applications (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 candidate_id BIGINT UNSIGNED NOT NULL,
 job_id BIGINT UNSIGNED NOT NULL,
 status ENUM('APPLIED','SCREENING','SHORTLISTED','INTERVIEW','SELECTED','REJECTED','HIRED') DEFAULT 'APPLIED',
 source VARCHAR(80),
 notes TEXT,
 applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY unique_candidate_job(candidate_id,job_id),
 FOREIGN KEY (candidate_id) REFERENCES candidates(id),
 FOREIGN KEY (job_id) REFERENCES jobs(id)
);
CREATE TABLE interviews (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 application_id BIGINT UNSIGNED NOT NULL,
 scheduled_at DATETIME NOT NULL,
 interview_type ENUM('PHONE','VIDEO','ONSITE') DEFAULT 'VIDEO',
 interviewer VARCHAR(150),
 meeting_link VARCHAR(500),
 feedback TEXT,
 result ENUM('PENDING','PASS','FAIL') DEFAULT 'PENDING',
 FOREIGN KEY (application_id) REFERENCES applications(id)
);
CREATE TABLE attendance (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 employee_id BIGINT UNSIGNED NOT NULL,
 work_date DATE NOT NULL,
 check_in DATETIME,
 check_out DATETIME,
 status ENUM('PRESENT','ABSENT','HALF_DAY','REMOTE') DEFAULT 'PRESENT',
 UNIQUE KEY unique_employee_day(employee_id,work_date),
 FOREIGN KEY (employee_id) REFERENCES employees(id)
);
CREATE TABLE leave_requests (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 employee_id BIGINT UNSIGNED NOT NULL,
 leave_type ENUM('ANNUAL','SICK','UNPAID','OTHER') DEFAULT 'ANNUAL',
 start_date DATE NOT NULL,
 end_date DATE NOT NULL,
 reason TEXT,
 status ENUM('PENDING','APPROVED','REJECTED') DEFAULT 'PENDING',
 reviewed_by BIGINT UNSIGNED,
 reviewed_at DATETIME,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (employee_id) REFERENCES employees(id),
 FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

INSERT INTO departments(name,description) VALUES
('Human Resources','People operations'),('Engineering','Product and engineering'),('Sales','Sales and partnerships'),('Finance','Finance and accounting');
