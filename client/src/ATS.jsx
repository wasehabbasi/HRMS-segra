
import React, { useEffect, useState } from 'react';
import api from './api';

const stages = [
    'APPLIED',
    'SCREENING',
    'SHORTLISTED',
    'INTERVIEW',
    'SELECTED',
    'REJECTED',
    'HIRED'
];

export default function ATS() {
    const [tab, setTab] = useState('candidates');
    const [candidates, setCandidates] = useState([]);
    const [applications, setApplications] = useState([]);
    const [interviews, setInterviews] = useState([]);
    const [offers, setOffers] = useState([]);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);

    const [offerForm, setOfferForm] = useState({
        application_id: '',
        job_title: '',
        salary: '',
        joining_date: '',
        offer_date: '',
        expiry_date: '',
        notes: ''
    });
    const [jobs, setJobs] = useState([]);
    const [show, setShow] = useState(false);
    const [editingCandidateId, setEditingCandidateId] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const [candidateForm, setCandidateForm] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        skills: '',
        experience_years: 0
    });

    const [applicationForm, setApplicationForm] = useState({
        candidate_id: '',
        job_id: '',
        source: 'Website',
        notes: ''
    });

    const [interviewForm, setInterviewForm] = useState({
        application_id: '',
        scheduled_at: '',
        interview_type: 'VIDEO',
        interviewer: '',
        meeting_link: ''
    });

    const [bulkJobId, setBulkJobId] = useState('');
    const [bulkResumes, setBulkResumes] = useState([]);
    const [bulkResults, setBulkResults] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [hiringRequests, setHiringRequests] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [hiringForm, setHiringForm] = useState({
        department_id: '',
        job_title: '',
        employment_type: 'FULL_TIME',
        positions: 1,
        experience_required: '',
        education_required: '',
        required_skills: '',
        job_description: '',
        justification: ''
    });

    async function loadData() {
        setError('');
        try {
            const [c, a, i, j, o] = await Promise.all([
                api.get('/candidates'),
                api.get('/applications'),
                api.get('/interviews'),
                api.get('/jobs'),
                api.get('/offers')
            ]);

            setCandidates(c.data);
            setApplications(a.data);
            setInterviews(i.data);
            setJobs(j.data);
            setOffers(o.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load ATS data.');
        }
    }

    async function uploadResume(candidateId, file) {
        if (!file) return;

        const formData = new FormData();
        formData.append('resume', file);

        try {
            await api.post(`/candidates/${candidateId}/resume`, formData);

            alert('Resume uploaded successfully!');
            await loadData();
        } catch (error) {
            alert(error.response?.data?.message || 'Resume upload failed.');
        }
    }

    async function uploadBulkResumes(e) {
        e.preventDefault();

        if (!bulkJobId) {
            setError('Please select a job.');
            return;
        }

        if (!bulkResumes.length) {
            setError('Please select resume files.');
            return;
        }

        const formData = new FormData();
        formData.append('job_id', bulkJobId);

        bulkResumes.forEach(file => {
            formData.append('resumes', file);
        });

        setBulkLoading(true);
        setError('');
        setNotice('');
        setBulkResults(null);

        try {
            const response = await api.post(
                '/bulk-resumes/upload',
                formData
            );

            setBulkResults(response.data);
            setNotice('Bulk resume processing completed.');

            setBulkResumes([]);
            await loadData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Bulk resume upload failed.'
            );
        } finally {
            setBulkLoading(false);
        }
    }

    async function viewCandidateProfile(id) {
        setProfileLoading(true);
        setError('');
        setNotice('');

        try {
            const response = await api.get(`/candidates/${id}/profile`);
            setSelectedCandidate(response.data);
            setShow(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load candidate profile.'
            );
        } finally {
            setProfileLoading(false);
        }
    }

    function editCandidate(candidate) {
        setEditingCandidateId(candidate.id);

        setCandidateForm({
            first_name: candidate.first_name || '',
            last_name: candidate.last_name || '',
            email: candidate.email || '',
            phone: candidate.phone || '',
            skills: candidate.skills || '',
            experience_years: candidate.experience_years || 0
        });

        setShow(true);
        setError('');
        setNotice('');
    }

    useEffect(() => {
        loadData();
    }, []);

    async function saveCandidate(e) {
        e.preventDefault();
        setError('');
        setNotice('');

        try {
            if (editingCandidateId) {
                await api.put(`/candidates/${editingCandidateId}`, candidateForm);
            } else {
                await api.post('/candidates', candidateForm);
            }
            setCandidateForm({
                first_name: '',
                last_name: '',
                email: '',
                phone: '',
                skills: '',
                experience_years: 0
            });
            setShow(false);
            setEditingCandidateId(null);
            setNotice('Candidate added successfully.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to add candidate.');
        }
    }

    async function deleteCandidate(id) {
        if (!window.confirm('Delete this candidate?')) return;

        try {
            await api.delete(`/candidates/${id}`);
            setNotice('Candidate deleted.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to delete candidate.');
        }
    }

    async function saveApplication(e) {
        e.preventDefault();
        setError('');
        setNotice('');

        try {
            await api.post('/applications', applicationForm);
            setApplicationForm({
                candidate_id: '',
                job_id: '',
                source: 'Website',
                notes: ''
            });
            setShow(false);
            setNotice('Application created successfully.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to create application.');
        }
    }

    async function changeStage(id, status) {
        try {
            await api.patch(`/applications/${id}/status`, { status });
            setNotice('Recruitment stage updated.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update stage.');
        }
    }

    async function updateScreeningDecision(id, decision) {
        const messages = {
            SHORTLISTED: 'Are you sure you want to shortlist this candidate?',
            REVIEW: 'Move this candidate for further review?',
            REJECTED: 'Are you sure you want to reject this candidate?'
        };

        if (!window.confirm(messages[decision])) return;

        try {
            await api.patch(`/applications/${id}/screening`, {
                decision
            });

            setNotice('Screening decision saved successfully.');
            setError('');
            await loadData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to save screening decision.'
            );
        }
    }

    async function saveInterview(e) {
        e.preventDefault();
        setError('');
        setNotice('');

        try {
            await api.post('/interviews', interviewForm);
            setInterviewForm({
                application_id: '',
                scheduled_at: '',
                interview_type: 'VIDEO',
                interviewer: '',
                meeting_link: ''
            });
            setShow(false);
            setNotice('Interview scheduled successfully.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to schedule interview.');
        }
    }

    async function saveOffer(e) {
        e.preventDefault();

        try {
            await api.post('/offers', offerForm);

            setOfferForm({
                application_id: '',
                job_title: '',
                salary: '',
                joining_date: '',
                offer_date: '',
                expiry_date: '',
                notes: ''
            });

            setShow(false);
            setNotice('Offer created successfully.');
            setError('');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to create offer.');
        }
    }

    async function changeOfferStatus(id, status) {
        try {
            await api.patch(`/offers/${id}`, { status });
            setNotice('Offer status updated.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update offer.');
        }
    }

    async function deleteOffer(id) {
        if (!window.confirm('Are you sure you want to delete this offer?')) return;

        try {
            await api.delete(`/offers/${id}`);
            setNotice('Offer deleted.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to delete offer.');
        }
    }

    async function updateInterviewResult(id, result, feedback) {
        try {
            await api.put(`/interviews/${id}`, { result, feedback });
            setNotice('Interview result updated.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update interview.');
        }
    }

    async function updateInterviewFeedback(id, feedback) {
        try {
            await api.put(`/interviews/${id}`, {
                feedback
            });

            setNotice('Interview feedback saved successfully.');
            await loadData();
        } catch (error) {
            setError(
                error.response?.data?.message || 'Feedback save failed.'
            );
        }
    }

    async function deleteInterview(id) {
        if (!window.confirm('Are you sure you want to delete this interview?')) {
            return;
        }

        try {
            await api.delete(`/interviews/${id}`);
            setNotice('Interview deleted successfully.');
            await loadData();
        } catch (error) {
            setError(
                error.response?.data?.message || 'Unable to delete interview.'
            );
        }
    }

    const openJobs = jobs.filter(job => job.status === 'OPEN');

    return (
        <section className="panel employees-panel">
            <div className="panel-head">
                <div>
                    <h2>Applicant Tracking System</h2>
                    <p className="muted">
                        Manage candidates, applications and interviews.
                    </p>
                </div>

                <button className="primary" onClick={() => setShow(!show)}>
                    {show ? 'Cancel' :
                        tab === 'candidates' ? '+ Add candidate' :
                            tab === 'applications' ? '+ New application' :
                                tab === 'interviews' ? '+ Schedule interview' :
                                    tab === 'offers' ? '+ Create offer' : 'Action'}
                </button>
            </div>

            <div className="ats-tabs">
                <button
                    className={tab === 'candidates' ? 'active' : ''}
                    onClick={() => { setTab('candidates'); setShow(false); }}
                >
                    Candidates ({candidates.length})
                </button>

                <button
                    className={tab === 'applications' ? 'active' : ''}
                    onClick={() => { setTab('applications'); setShow(false); }}
                >
                    Applications ({applications.length})
                </button>

                <button
                    className={tab === 'screening' ? 'active' : ''}
                    onClick={() => {
                        setTab('screening');
                        setShow(false);
                    }}
                >
                    Screening ({applications.filter(a => a.status === 'SCREENING').length})
                </button>

                <button
                    className={tab === 'interviews' ? 'active' : ''}
                    onClick={() => { setTab('interviews'); setShow(false); }}
                >
                    Interviews ({interviews.length})
                </button>
                <button
                    className={tab === 'offers' ? 'active' : ''}
                    onClick={() => {
                        setTab('offers');
                        setShow(false);
                    }}
                >
                    Offers ({offers.length})
                </button>
                <button
                    className={tab === 'bulk' ? 'active' : ''}
                    onClick={() => {
                        setTab('bulk');
                        setShow(false);
                    }}
                >
                    Bulk Resume Upload
                </button>
            </div>

            {error && <p className="error">{error}</p>}
            {notice && <p className="success-message">{notice}</p>}

            {tab === 'bulk' && (
                <div className="employee-form">
                    <h3>Bulk Resume Upload</h3>

                    <form onSubmit={uploadBulkResumes}>
                        <label>
                            Select Job

                            <select
                                required
                                value={bulkJobId}
                                onChange={e => setBulkJobId(e.target.value)}
                            >
                                <option value="">Select an open job</option>

                                {openJobs.map(job => (
                                    <option key={job.id} value={job.id}>
                                        {job.title}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Select Resumes (PDF / DOCX)

                            <input
                                type="file"
                                accept=".pdf,.docx"
                                multiple
                                required
                                onChange={e => setBulkResumes(
                                    Array.from(e.target.files || [])
                                )}
                            />
                        </label>

                        <p className="muted">
                            Selected files: {bulkResumes.length}
                        </p>

                        <button
                            className="primary"
                            type="submit"
                            disabled={bulkLoading}
                        >
                            {bulkLoading ? 'Processing...' : 'Upload Resumes'}
                        </button>
                    </form>
                </div>
            )}

            {bulkResults && (
                <div className="table-wrap">
                    <h3>Upload Results</h3>

                    <p>Total: {bulkResults.total}</p>
                    <p>Imported: {bulkResults.imported}</p>
                    <p>Skipped: {bulkResults.skipped}</p>

                    {bulkResults.candidates?.length > 0 && (
                        <>
                            <h4>Imported Candidates</h4>

                            {bulkResults.candidates.map(candidate => (
                                <p key={candidate.id}>
                                    {candidate.name} — {candidate.email}
                                </p>
                            ))}
                        </>
                    )}

                    {bulkResults.errors?.length > 0 && (
                        <>
                            <h4>Errors</h4>

                            {bulkResults.errors.map((item, index) => (
                                <p key={index} className="error">
                                    {item.file}: {item.reason}
                                </p>
                            ))}
                        </>
                    )}
                </div>
            )}

            {show && tab === 'candidates' && (
                <form className="employee-form" onSubmit={saveCandidate}>
                    <label>First name
                        <input required value={candidateForm.first_name}
                            onChange={e => setCandidateForm({
                                ...candidateForm, first_name: e.target.value
                            })} />
                    </label>

                    <label>Last name
                        <input required value={candidateForm.last_name}
                            onChange={e => setCandidateForm({
                                ...candidateForm, last_name: e.target.value
                            })} />
                    </label>

                    <label>Email
                        <input type="email" required value={candidateForm.email}
                            onChange={e => setCandidateForm({
                                ...candidateForm, email: e.target.value
                            })} />
                    </label>

                    <label>Phone
                        <input value={candidateForm.phone}
                            onChange={e => setCandidateForm({
                                ...candidateForm, phone: e.target.value
                            })} />
                    </label>

                    <label>Experience (years)
                        <input type="number" min="0" step="0.5"
                            value={candidateForm.experience_years}
                            onChange={e => setCandidateForm({
                                ...candidateForm, experience_years: e.target.value
                            })} />
                    </label>

                    <label>Skills
                        <input placeholder="React, Node.js, MySQL"
                            value={candidateForm.skills}
                            onChange={e => setCandidateForm({
                                ...candidateForm, skills: e.target.value
                            })} />
                    </label>

                    <button className="primary">
                        {editingCandidateId ? 'Update candidate' : 'Save candidate'}
                    </button>
                </form>
            )}

            {selectedCandidate && tab === 'candidates' && (
                <div className="employee-form">
                    <button
                        type="button"
                        onClick={() => setSelectedCandidate(null)}
                    >
                        Back to Candidates
                    </button>

                    <h3>Candidate Profile</h3>

                    <h4>Personal Information</h4>

                    <p>
                        <b>Name:</b>{' '}
                        {selectedCandidate.candidate.first_name}{' '}
                        {selectedCandidate.candidate.last_name}
                    </p>

                    <p><b>Email:</b> {selectedCandidate.candidate.email}</p>
                    <p><b>Phone:</b> {selectedCandidate.candidate.phone || '—'}</p>
                    <p><b>Education:</b> {selectedCandidate.candidate.education || '—'}</p>
                    <p><b>Experience:</b> {selectedCandidate.candidate.experience_years || 0} years</p>
                    <p><b>Skills:</b> {selectedCandidate.candidate.skills || '—'}</p>

                    <h4>Application History</h4>

                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Job</th>
                                    <th>Applied Date</th>
                                    <th>Status</th>
                                    <th>Match Score</th>
                                    <th>Screening Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {selectedCandidate.applications.map(app => (
                                    <tr key={app.id}>
                                        <td>{app.job_title || '—'}</td>
                                        <td>
                                            {app.applied_at
                                                ? new Date(app.applied_at).toLocaleDateString()
                                                : '—'}
                                        </td>
                                        <td>{app.status}</td>
                                        <td>
                                            {app.match_score != null
                                                ? `${Number(app.match_score).toFixed(1)}%`
                                                : '—'}
                                        </td>
                                        <td>{app.screening_status || '—'}</td>
                                    </tr>
                                ))}

                                {selectedCandidate.applications.length === 0 && (
                                    <tr>
                                        <td colSpan="5">No applications found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {profileLoading && <p>Loading candidate profile...</p>}

            {show && tab === 'applications' && (
                <form className="employee-form" onSubmit={saveApplication}>
                    <label>Candidate
                        <select required value={applicationForm.candidate_id}
                            onChange={e => setApplicationForm({
                                ...applicationForm, candidate_id: e.target.value
                            })}>
                            <option value="">Select candidate</option>
                            {candidates.map(c => (
                                <option key={c.id} value={c.id}>
                                    {c.first_name} {c.last_name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>Open job
                        <select required value={applicationForm.job_id}
                            onChange={e => setApplicationForm({
                                ...applicationForm, job_id: e.target.value
                            })}>
                            <option value="">Select job</option>
                            {openJobs.map(j => (
                                <option key={j.id} value={j.id}>{j.title}</option>
                            ))}
                        </select>
                    </label>

                    <label>Application source
                        <input value={applicationForm.source}
                            onChange={e => setApplicationForm({
                                ...applicationForm, source: e.target.value
                            })} />
                    </label>

                    <label>Notes
                        <input value={applicationForm.notes}
                            onChange={e => setApplicationForm({
                                ...applicationForm, notes: e.target.value
                            })} />
                    </label>

                    <button className="primary">Create application</button>
                </form>
            )}

            {show && tab === 'interviews' && (
                <form className="employee-form" onSubmit={saveInterview}>
                    <label>Application
                        <select required value={interviewForm.application_id}
                            onChange={e => setInterviewForm({
                                ...interviewForm, application_id: e.target.value
                            })}>
                            <option value="">Select application</option>
                            {applications
                                .filter(a => !['REJECTED', 'HIRED'].includes(a.status))
                                .map(a => (
                                    <option key={a.id} value={a.id}>
                                        {a.first_name} {a.last_name} — {a.job_title}
                                    </option>
                                ))}
                        </select>
                    </label>

                    <label>Date and time
                        <input type="datetime-local" required
                            value={interviewForm.scheduled_at}
                            onChange={e => setInterviewForm({
                                ...interviewForm, scheduled_at: e.target.value
                            })} />
                    </label>

                    <label>Interview type
                        <select value={interviewForm.interview_type}
                            onChange={e => setInterviewForm({
                                ...interviewForm, interview_type: e.target.value
                            })}>
                            <option value="VIDEO">Video</option>
                            <option value="PHONE">Phone</option>
                            <option value="ONSITE">Onsite</option>
                        </select>
                    </label>

                    <label>Interviewer
                        <input value={interviewForm.interviewer}
                            onChange={e => setInterviewForm({
                                ...interviewForm, interviewer: e.target.value
                            })} />
                    </label>

                    <label>Meeting link
                        <input type="url" value={interviewForm.meeting_link}
                            onChange={e => setInterviewForm({
                                ...interviewForm, meeting_link: e.target.value
                            })} />
                    </label>

                    <button className="primary">Schedule interview</button>
                </form>
            )}

            {!show && !selectedCandidate && tab === 'candidates' && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CANDIDATE</th>
                                <th>EMAIL</th>
                                <th>PHONE</th>
                                <th>EXPERIENCE</th>
                                <th>SKILLS</th>
                                <th>Resume</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {candidates.map(c => (
                                <tr key={c.id}>
                                    <td><b>{c.first_name} {c.last_name}</b></td>
                                    <td>{c.email}</td>
                                    <td>{c.phone || '—'}</td>
                                    <td>{c.experience_years || 0} years</td>
                                    <td>{c.skills || '—'}</td>
                                    <td>
                                        <input
                                            type="file"
                                            accept=".pdf,.doc,.docx"
                                            onChange={(e) =>
                                                uploadResume(c.id, e.target.files[0])
                                            }
                                        />
                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const response = await api.get(
                                                        `/candidates/${c.id}/resume`,
                                                        { responseType: 'blob' }
                                                    );

                                                    const blob = new Blob(
                                                        [response.data],
                                                        {
                                                            type: response.headers['content-type'] || 'application/octet-stream'
                                                        }
                                                    );

                                                    const url = window.URL.createObjectURL(blob);

                                                    const link = document.createElement('a');
                                                    link.href = url;

                                                    const contentDisposition =
                                                        response.headers['content-disposition'] || '';

                                                    const match = contentDisposition.match(/filename="?([^"]+)"?/);

                                                    link.download = match
                                                        ? match[1]
                                                        : `${c.first_name}-${c.last_name}-resume.pdf`;

                                                    document.body.appendChild(link);
                                                    link.click();
                                                    link.remove();

                                                    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
                                                } catch (error) {
                                                    alert('Resume download failed.');
                                                }
                                            }}
                                        >
                                            Download Resume
                                        </button>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className="text-btn"
                                            onClick={() => viewCandidateProfile(c.id)}
                                        >
                                            View Profile
                                        </button>
                                        <button
                                            type="button"
                                            className="text-btn"
                                            onClick={() => editCandidate(c)}
                                        >
                                            Edit
                                        </button>
                                        <button className="text-btn"
                                            onClick={() => deleteCandidate(c.id)}>
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!candidates.length && (
                                <tr><td colSpan="7" className="empty">
                                    No candidates found. Add your first candidate.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {!show && tab === 'applications' && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CANDIDATE</th>
                                <th>JOB</th>
                                <th>APPLIED DATE</th>
                                <th>RECRUITMENT STAGE</th>
                            </tr>
                        </thead>
                        <tbody>
                            {applications.map(a => (
                                <tr key={a.id}>
                                    <td>
                                        <b>{a.first_name} {a.last_name}</b>
                                        <small>{a.email}</small>
                                    </td>
                                    <td>{a.job_title}</td>
                                    <td>{new Date(a.applied_at).toLocaleDateString()}</td>
                                    <td>
                                        <select className="stage-select"
                                            value={a.status}
                                            onChange={e => changeStage(a.id, e.target.value)}>
                                            {stages.map(s => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                            {!applications.length && (
                                <tr><td colSpan="4" className="empty">
                                    No applications found.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {!show && tab === 'screening' && (
                <div className="table-wrap">
                    <h3>Candidate Screening</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Job</th>
                                <th>Match Score</th>
                                <th>Match Reasons</th>
                                <th>Review Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {applications
                                .filter(a => a.status === 'SCREENING')
                                .map(a => (
                                    <tr key={a.id}>
                                        <td>
                                            <b>{a.first_name} {a.last_name}</b>
                                            <small>{a.email}</small>
                                        </td>

                                        <td>{a.job_title}</td>

                                        <td>
                                            {a.match_score != null
                                                ? `${Number(a.match_score).toFixed(1)}%`
                                                : 'Not calculated'}
                                        </td>

                                        <td>{a.match_reasons || 'No reasons available'}</td>

                                        <td>{a.screening_status || 'PENDING'}</td>

                                        <td>
                                            <button
                                                type="button"
                                                onClick={() => updateScreeningDecision(a.id, 'SHORTLISTED')}
                                            >
                                                Shortlist
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => updateScreeningDecision(a.id, 'REVIEW')}
                                            >
                                                Further Review
                                            </button>

                                            <button
                                                type="button"
                                                className="text-btn"
                                                onClick={() => updateScreeningDecision(a.id, 'REJECTED')}
                                            >
                                                Reject
                                            </button>
                                        </td>
                                    </tr>
                                ))}

                            {!applications.some(a => a.status === 'SCREENING') && (
                                <tr>
                                    <td colSpan="6" className="empty">
                                        No candidates pending screening.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {!show && tab === 'interviews' && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>CANDIDATE</th>
                                <th>JOB</th>
                                <th>DATE</th>
                                <th>TYPE</th>
                                <th>INTERVIEWER</th>
                                <th>RESULT</th>
                                <th>FEEDBACK</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>
                        <tbody>
                            {interviews.map(i => (
                                <tr key={i.id}>
                                    <td><b>{i.first_name} {i.last_name}</b></td>
                                    <td>{i.job_title}</td>
                                    <td>{new Date(i.scheduled_at).toLocaleString()}</td>
                                    <td>{i.interview_type}</td>
                                    <td>{i.interviewer || '—'}</td>
                                    <td>
                                        <select className="stage-select"
                                            value={i.result}
                                            onChange={e => updateInterviewResult(i.id, e.target.value)}>
                                            <option value="PENDING">PENDING</option>
                                            <option value="PASS">PASS</option>
                                            <option value="FAIL">FAIL</option>
                                        </select>
                                    </td>
                                    <td>
                                        <textarea
                                            placeholder="Enter interview feedback..."
                                            defaultValue={i.feedback || ''}
                                            id={`feedback-${i.id}`}
                                            rows="2"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const feedback = document.getElementById(
                                                    `feedback-${i.id}`
                                                ).value;

                                                updateInterviewFeedback(i.id, feedback);
                                            }}
                                        >
                                            Save Feedback
                                        </button>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className="text-btn"
                                            onClick={() => deleteInterview(i.id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!interviews.length && (
                                <tr><td colSpan="8" className="empty">
                                    No interviews scheduled.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {show && tab === 'offers' && (
                <div className="employee-form">
                    <h3>{offerForm.id ? 'Edit Offer' : 'Create Offer'}</h3>

                    <form onSubmit={saveOffer}>
                        <label>
                            Application
                            <select
                                required
                                value={offerForm.application_id}
                                onChange={e => {
                                    const app = applications.find(
                                        a => String(a.id) === e.target.value
                                    );

                                    setOfferForm({
                                        ...offerForm,
                                        application_id: e.target.value,
                                        job_title: app?.job_title || ''
                                    });
                                }}
                            >
                                <option value="">Select application</option>
                                {applications
                                    .filter(a => a.status === 'SELECTED')
                                    .map(a => (
                                        <option key={a.id} value={a.id}>
                                            {a.candidate_name} - {a.job_title}
                                        </option>
                                    ))}
                            </select>
                        </label>

                        <label>
                            Job Title
                            <input
                                required
                                value={offerForm.job_title}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        job_title: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Salary
                            <input
                                type="number"
                                required
                                min="0"
                                value={offerForm.salary}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        salary: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Offer Date
                            <input
                                type="date"
                                required
                                value={offerForm.offer_date || ''}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        offer_date: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Joining Date
                            <input
                                type="date"
                                value={offerForm.joining_date || ''}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        joining_date: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Expiry Date
                            <input
                                type="date"
                                value={offerForm.expiry_date || ''}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        expiry_date: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Notes
                            <textarea
                                value={offerForm.notes || ''}
                                onChange={e =>
                                    setOfferForm({
                                        ...offerForm,
                                        notes: e.target.value
                                    })
                                }
                            />
                        </label>

                        <button type="submit">Save Offer</button>
                    </form>
                </div>
            )}

            {!show && tab === 'offers' && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Job</th>
                                <th>Salary</th>
                                <th>Joining Date</th>
                                <th>Expiry Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {offers.map(offer => (
                                <tr key={offer.id}>
                                    <td>{offer.candidate_name}</td>
                                    <td>{offer.job_title}</td>
                                    <td>{offer.salary}</td>
                                    <td>{offer.joining_date || '-'}</td>
                                    <td>{offer.expiry_date || '-'}</td>
                                    <td>
                                        <select
                                            value={offer.status}
                                            onChange={e =>
                                                changeOfferStatus(
                                                    offer.id,
                                                    e.target.value
                                                )
                                            }
                                        >
                                            {[
                                                'DRAFT',
                                                'SENT',
                                                'ACCEPTED',
                                                'DECLINED',
                                                'EXPIRED',
                                                'WITHDRAWN'
                                            ].map(status => (
                                                <option key={status} value={status}>
                                                    {status}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td>
                                        <button
                                            onClick={() => {
                                                setOfferForm({
                                                    ...offer,
                                                    application_id: String(offer.application_id)
                                                });
                                                setShow(true);
                                            }}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => deleteOffer(offer.id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {offers.length === 0 && (
                                <tr>
                                    <td colSpan="7">No offers found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
