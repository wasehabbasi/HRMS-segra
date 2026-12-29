
import express from 'express';
import {
  getCandidates,
  createCandidate,
  updateCandidate,
  deleteCandidate,
  downloadCandidateResume
} from '../controllers/candidateController.js';

import { authenticate, authorize } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import { uploadCandidateResume } from '../controllers/candidateController.js';

const router = express.Router();

router.use(authenticate);

router.get(
  '/:id/resume',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  downloadCandidateResume
);

router.get('/', getCandidates);
router.post('/', authorize('ADMIN', 'HR', 'RECRUITER'), createCandidate);
router.put('/:id', authorize('ADMIN', 'HR', 'RECRUITER'), updateCandidate);
router.delete('/:id', authorize('ADMIN', 'HR'), deleteCandidate);

router.post(
  '/:id/resume',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  upload.single('resume'),
  uploadCandidateResume
);

router.get(
  '/:id/resume',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  downloadCandidateResume
);



export default router;
