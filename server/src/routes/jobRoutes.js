import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { listJobs, createJob, updateJob, deleteJob, listDepartments } from '../controllers/jobController.js';

const router = Router();
router.use(authenticate);
router.get('/departments', listDepartments);
router.get('/', listJobs);
router.post('/', authorize('ADMIN', 'HR', 'RECRUITER'), createJob);
router.patch('/:id', authorize('ADMIN', 'HR', 'RECRUITER'), updateJob);
router.delete('/:id', authorize('ADMIN', 'HR'), deleteJob);
export default router;
 