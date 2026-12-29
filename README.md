# PeopleFlow HRMS + ATS (local starter)

## Requirements
- Node.js 20+ (LTS)
- MySQL 8+

## 1. Database
Create/import the schema:

```bash
mysql -u root -p < database/schema.sql
```

Or open `database/schema.sql` in MySQL Workbench and execute it.

## 2. Backend

```bash
cd server
npm install
```

Copy `.env.example` to `.env` and set your MySQL password and a long random JWT_SECRET.

```bash
npm run dev
```

API health check: `http://localhost:5000/api/health`

Run the initial admin seed (after `.env` is configured):

```bash
npm run seed
```

Demo login: `admin@peopleflow.local` / `Admin@12345` (change this before any public deployment).

## 3. Frontend
Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Important
This is the first runnable foundation: JWT login, role middleware, employee directory, dashboard shell and database schema for HR + ATS. ATS, attendance and leave screens are scaffolds and still need their API/controller/UI implementation. Run `npm run seed` to create the initial local admin account. Do not deploy with demo credentials, weak secrets, or public CV uploads before access controls and file validation are completed.
