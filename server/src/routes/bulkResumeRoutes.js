import express from 'express';
import upload from '../middleware/upload.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { bulkUploadResumes } from '../controllers/bulkResumeController.js';

const router = express.Router();

router.use(authenticate);

router.post(
  '/upload',
  authorize('ADMIN', 'HR', 'RECRUITER'),
  upload.array('resumes', 50),
  bulkUploadResumes
);

export default router;