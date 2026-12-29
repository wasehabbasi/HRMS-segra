
import express from 'express';
import {
  getApplications,
  createApplication,
  updateApplicationStatus,
  updateScreeningDecision,
  deleteApplication
} from '../controllers/applicationController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getApplications);
router.post('/', authorize('ADMIN', 'HR', 'RECRUITER'), createApplication);
router.patch('/:id/status', authorize('ADMIN', 'HR', 'RECRUITER'), updateApplicationStatus);
router.delete('/:id', authorize('ADMIN', 'HR'), deleteApplication);

router.patch(
    '/:id/screening',
    authorize('ADMIN', 'HR', 'RECRUITER'),
    updateScreeningDecision
);

export default router;
