
import express from 'express';
import {
  getCandidates,
  createCandidate,
  updateCandidate,
  deleteCandidate
} from '../controllers/candidateController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getCandidates);
router.post('/', authorize('ADMIN', 'HR', 'RECRUITER'), createCandidate);
router.put('/:id', authorize('ADMIN', 'HR', 'RECRUITER'), updateCandidate);
router.delete('/:id', authorize('ADMIN', 'HR'), deleteCandidate);

export default router;
