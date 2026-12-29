
import express from 'express';
import {
    getOffers,
    createOffer,
    updateOffer,
    deleteOffer
} from '../controllers/offerController.js';

import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getOffers);
router.post('/', authorize('ADMIN', 'HR', 'RECRUITER'), createOffer);
router.patch('/:id', authorize('ADMIN', 'HR', 'RECRUITER'), updateOffer);
router.delete('/:id', authorize('ADMIN', 'HR'), deleteOffer);

export default router;
