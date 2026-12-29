
import express from 'express';

import {
    listHiringRequests,
    createHiringRequest,
    reviewHiringRequest
} from '../controllers/hiringRequestController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', listHiringRequests);

router.post(
    '/',
    authorize('ADMIN', 'HR', 'RECRUITER', 'EMPLOYEE'),
    createHiringRequest
);

router.patch(
    '/:id/review',
    authorize('ADMIN', 'HR'),
    reviewHiringRequest
);

export default router;
