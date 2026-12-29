
import express from 'express';

import {
  getInterviews,
  createInterview,
  updateInterview,
  deleteInterview
} from '../controllers/interviewController.js';

import {
  authenticate,
  authorize
} from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getInterviews);

router.post(
  '/',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  createInterview
);

router.put(
  '/:id',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  updateInterview
);

router.delete(
  '/:id',
  authorize('ADMIN', 'HR'),
  deleteInterview
);

export default router;
