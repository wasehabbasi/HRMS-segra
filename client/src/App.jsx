import React from "react";
import { useEffect, useState } from "react";
import {
  NavLink,
  Route,
  Routes,
  useNavigate
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarDays,
  BriefcaseBusiness,
  UserRoundSearch,
  LogOut,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  Clock3,
  Menu,
  X
} from "lucide-react";

import ATS from './ATS';

import api from "./api";

const nav = [
  ['Overview', '/', LayoutDashboard], ['Employees', '/employees', Users], ['Attendance', '/attendance', CalendarCheck], ['Leave Requests', '/leaves', CalendarDays], ['Jobs', '/jobs', BriefcaseBusiness], ['ATS Pipeline', '/ats', UserRoundSearch]
];
function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@peopleflow.local'); const [password, setPassword] = useState('Admin@12345'); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try { const { data } = await api.post('/auth/login', { email, password }); localStorage.setItem('hrms_token', data.token); onLogin(data.user); } catch (err) { setError(err.response?.data?.message || 'Could not connect to API.'); } finally { setBusy(false); } }
  return <main className="login-page"><form className="login-card" onSubmit={submit}><div className="brand-mark">P</div><p className="eyebrow">PEOPLE OPERATIONS PLATFORM</p><h1>Welcome back</h1><p className="muted">Sign in to your HR workspace.</p><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>{error && <p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><small className="muted">Demo credentials are seeded during setup.</small></form></main>
}
function App() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [employees, setEmployees] = useState([]);
  useEffect(() => {
    if (user) {
      api.get('/jobs')
        .then(r => setJobs(r.data))
        .catch(err => console.error('Jobs loading error:', err));
    }
  }, [user]);
  const [menu, setMenu] = useState(false); const [loading, setLoading] = useState(false); const navigate = useNavigate();
  useEffect(() => { const token = localStorage.getItem('hrms_token'); if (token) api.get('/auth/me').then(r => setUser(r.data.user)).catch(() => localStorage.removeItem('hrms_token')); }, []);
  useEffect(() => { if (user) { setLoading(true); api.get('/employees').then(r => setEmployees(r.data)).catch(() => { }).finally(() => setLoading(false)); } }, [user]);
  function logout() { localStorage.removeItem('hrms_token'); setUser(null); navigate('/'); }
  if (!user) return <Login onLogin={setUser} />;
  const active = employees.filter(e => e.status === 'ACTIVE').length;
  const openPositions = jobs.filter(
    job => job.status === 'OPEN'
  ).length;
  return <div className="shell"><aside className={`sidebar ${menu ? 'open' : ''}`}><div className="logo"><div className="brand-mark">P</div><div><b>PeopleFlow</b><small>HRMS + ATS</small></div><button className="mobile-close" onClick={() => setMenu(false)}><X /></button></div><p className="nav-caption">WORKSPACE</p><nav>{nav.map(([name, path, Icon]) => <NavLink key={path} to={path} onClick={() => setMenu(false)} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}><Icon size={18} />{name}</NavLink>)}</nav><div className="sidebar-bottom"><div className="profile"><div className="avatar">{user.name?.[0] || 'A'}</div><div><b>{user.name}</b><small>{user.role}</small></div></div><button className="logout" onClick={logout}><LogOut size={17} /> Sign out</button></div></aside>
    <main className="main"><header className="topbar"><button className="mobile-menu" onClick={() => setMenu(true)}><Menu /></button><div><span className="muted">Workspace / </span><b>Overview</b></div><div className="top-actions"><button className="icon-btn"><Search size={18} /></button><button className="icon-btn"><Bell size={18} /></button><div className="avatar small-avatar">{user.name?.[0] || 'A'}</div></div></header>
      <section className="content"><div className="welcome-row"><div><p className="eyebrow">TUESDAY, YOUR WORKSPACE</p><h1>Good morning, {user.name?.split(' ')[0]} 👋</h1><p className="muted">Here’s what’s happening across your organisation today.</p></div><button className="primary" onClick={() => navigate('/employees')}><Plus size={17} /> Add employee</button></div>
        <div className="stat-grid"><Stat title="Total employees" value={employees.length} note={`${active} active employees`} icon={Users} /><Stat
          title="Open positions"
          value={openPositions}
          note="Recruitment overview"
          icon={BriefcaseBusiness}
        /><Stat title="Pending leave" value="—" note="Awaiting review" icon={CalendarDays} /><Stat title="Attendance today" value="—" note="Live attendance" icon={Clock3} /></div>
        <div className="panel-grid"><section className="panel"><div className="panel-head"><div><h2>Recent employees</h2><p className="muted">Your latest team members</p></div><button className="text-btn" onClick={() => navigate('/employees')}>View all <ArrowUpRight size={15} /></button></div><div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>ROLE</th><th>STATUS</th></tr></thead><tbody>{employees.slice(0, 5).map(e => <tr key={e.id}><td><b>{e.first_name} {e.last_name}</b><small>{e.employee_code}</small></td><td>{e.department || '—'}</td><td>{e.job_title || '—'}</td><td><span className={`status ${e.status?.toLowerCase()}`}>{e.status}</span></td></tr>)}{!employees.length && <tr><td colSpan="4" className="empty">{loading ? 'Loading employees…' : 'No employees yet. Add your first team member.'}</td></tr>}</tbody></table></div></section>
          <section className="panel quick-panel"><div className="panel-head"><div><h2>Quick actions</h2><p className="muted">Common HR tasks</p></div></div><button onClick={() => navigate('/employees')}><span className="quick-icon"><Users size={18} /></span><span><b>Manage employees</b><small>Add or update employee records</small></span><ArrowUpRight size={16} /></button><button onClick={() => navigate('/ats')}><span className="quick-icon purple"><UserRoundSearch size={18} /></span><span><b>Review candidates</b><small>Move applicants through ATS</small></span><ArrowUpRight size={16} /></button><button onClick={() => navigate('/leaves')}><span className="quick-icon orange"><CalendarDays size={18} /></span><span><b>Review leave requests</b><small>Approve or decline requests</small></span><ArrowUpRight size={16} /></button></section></div>
        <Routes>
          <Route path="/employees" element={<Employees employees={employees} refresh={() => api.get('/employees').then(r => setEmployees(r.data))} />} /><Route path="/ats" element={<ATS />} /><Route path="/attendance" element={<Coming title="Attendance management" desc="Employee check-in, check-out and daily attendance records." />} /><Route path="/leaves" element={<Coming title="Leave management" desc="Review leave requests and manage employee time off." />} /><Route path="/jobs" element={<Jobs />} /></Routes>

      </section></main></div>
}
function Stat({ title, value, note, icon: Icon }) { return <article className="stat-card"><div className="stat-top"><span>{title}</span><span className="stat-icon"><Icon size={18} /></span></div><strong>{value}</strong><small>{note}</small></article> }
function Employees({ employees, refresh }) { const [show, setShow] = useState(false); const [form, setForm] = useState({ employee_code: 'EMP-' + String(Date.now()).slice(-5), first_name: '', last_name: '', email: '', phone: '', job_title: '', hire_date: '' }); const [error, setError] = useState(''); async function save(e) { e.preventDefault(); setError(''); try { await api.post('/employees', form); setShow(false); refresh(); } catch (err) { setError(err.response?.data?.message || 'Unable to save employee.'); } } return <section className="panel employees-panel"><div className="panel-head"><div><h2>Employee directory</h2><p className="muted">Manage your organisation’s people.</p></div><button className="primary" onClick={() => setShow(!show)}><Plus size={16} /> Add employee</button></div>{show && <form className="employee-form" onSubmit={save}>{[['employee_code', 'Employee ID'], ['first_name', 'First name'], ['last_name', 'Last name'], ['email', 'Work email'], ['phone', 'Phone'], ['job_title', 'Job title'], ['hire_date', 'Hire date']].map(([key, label]) => <label key={key}>{label}<input type={key === 'email' ? 'email' : key === 'hire_date' ? 'date' : 'text'} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} required={['employee_code', 'first_name', 'last_name', 'email'].includes(key)} /></label>)}{error && <p className="error">{error}</p>}<button className="primary">Save employee</button></form>}<div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>EMAIL</th><th>DEPARTMENT</th><th>JOB TITLE</th><th>STATUS</th></tr></thead><tbody>{employees.map(e => <tr key={e.id}><td><b>{e.first_name} {e.last_name}</b><small>{e.employee_code}</small></td><td>{e.email || '—'}</td><td>{e.department || '—'}</td><td>{e.job_title || '—'}</td><td><span className={`status ${e.status?.toLowerCase()}`}>{e.status}</span></td></tr>)}{!employees.length && <tr><td colSpan="5" className="empty">No employee records found.</td></tr>}</tbody></table></div></section> }

function Jobs() {
  const [jobs, setJobs] = useState([]); const [departments, setDepartments] = useState([]);
  const [show, setShow] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const empty = {
    title: '',
    department_id: '',
    location: '',
    employment_type: 'FULL_TIME',
    description: '',
    status: 'DRAFT',
    required_skills: '',
    min_experience_years: 0,
    education_requirement: '',
    screening_threshold: 70
  };
  const [form, setForm] = useState(empty);
  async function load() { try { const [j, d] = await Promise.all([api.get('/jobs'), api.get('/jobs/departments')]); setJobs(j.data); setDepartments(d.data); } catch (err) { setError(err.response?.data?.message || 'Unable to load jobs.'); } }
  useEffect(() => { load(); }, []);
  async function save(e) { e.preventDefault(); setBusy(true); setError(''); setNotice(''); try { await api.post('/jobs', { ...form, department_id: form.department_id || null }); setForm(empty); setShow(false); setNotice('Job opening created.'); await load(); } catch (err) { setError(err.response?.data?.message || 'Unable to create job.'); } finally { setBusy(false); } }
  async function changeStatus(job, status) { setError(''); setNotice(''); try { await api.patch(`/jobs/${job.id}`, { status }); setNotice(`Job marked ${status.toLowerCase()}.`); await load(); } catch (err) { setError(err.response?.data?.message || 'Unable to update job.'); } }
  async function remove(job) { if (!window.confirm(`Delete "${job.title}"?`)) return; setError(''); try { await api.delete(`/jobs/${job.id}`); setNotice('Job deleted.'); await load(); } catch (err) { setError(err.response?.data?.message || 'Unable to delete job.'); } }
  return <section className="panel employees-panel"><div className="panel-head"><div><h2>Job openings</h2><p className="muted">Create and manage vacancies for your recruitment pipeline.</p></div><button className="primary" onClick={() => setShow(!show)}><Plus size={16} />{show ? 'Cancel' : 'Create job'}</button></div>
    {error && <p className="error">{error}</p>}{notice && <p className="success-message">{notice}</p>}
    {show && <form className="employee-form" onSubmit={save}>
      <label>Job title<input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Frontend Developer" required /></label>
      <label>Department<select value={form.department_id} onChange={e => setForm({ ...form, department_id: e.target.value })}><option value="">Select department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <label>Location<input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="e.g. Remote / London" /></label>
      <label>Employment type<select value={form.employment_type} onChange={e => setForm({ ...form, employment_type: e.target.value })}><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="INTERNSHIP">Internship</option></select></label>
      <label>Status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="DRAFT">Draft</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select></label>
      <label>
        Required Skills
        <textarea
          rows="3"
          value={form.required_skills}
          onChange={e => setForm({
            ...form,
            required_skills: e.target.value
          })}
          placeholder="React, Node.js, MySQL, JavaScript"
        />
      </label>

      <label>
        Minimum Experience (Years)
        <input
          type="number"
          min="0"
          step="0.5"
          value={form.min_experience_years}
          onChange={e => setForm({
            ...form,
            min_experience_years: e.target.value
          })}
        />
      </label>

      <label>
        Education Requirement
        <input
          value={form.education_requirement}
          onChange={e => setForm({
            ...form,
            education_requirement: e.target.value
          })}
          placeholder="BS Computer Science or equivalent"
        />
      </label>

      <label>
        Auto Shortlisting Score (%)
        <input
          type="number"
          min="1"
          max="100"
          value={form.screening_threshold}
          onChange={e => setForm({
            ...form,
            screening_threshold: e.target.value
          })}
        />
      </label>
      <label className="job-description">Job description<textarea rows="4" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Responsibilities, requirements and qualifications..." required /></label>
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save job'}</button>
    </form>}
    <div className="table-wrap"><table><thead><tr><th>POSITION</th><th>DEPARTMENT</th><th>LOCATION</th><th>TYPE</th><th>APPLICANTS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
      {jobs.map(job => <tr key={job.id}><td><b>{job.title}</b><small>Created {new Date(job.created_at).toLocaleDateString()}</small></td><td>{job.department || '—'}</td><td>{job.location || '—'}</td><td>{job.employment_type.replace('_', ' ')}</td><td>{job.applications_count}</td><td><span className={`status ${job.status.toLowerCase()}`}>{job.status}</span></td><td><div className="job-actions">{job.status !== 'OPEN' && <button className="text-btn" onClick={() => changeStatus(job, 'OPEN')}>Open</button>}{job.status !== 'CLOSED' && <button className="text-btn" onClick={() => changeStatus(job, 'CLOSED')}>Close</button>}{job.status === 'DRAFT' && <button className="text-btn" onClick={() => remove(job)}>Delete</button>}</div></td></tr>)}
      {!jobs.length && <tr><td colSpan="7" className="empty">No job openings yet. Create your first vacancy.</td></tr>}
    </tbody></table></div></section>
}

function Coming({ title, desc }) { return <section className="panel coming"><div className="coming-symbol"><BriefcaseBusiness size={24} /></div><h2>{title}</h2><p className="muted">{desc}</p><span className="status pending">Module scaffolded — implementation next</span></section> }
export default App;
