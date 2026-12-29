import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { listEmployees, createEmployee, updateEmployee, deleteEmployee } from '../controllers/employeeController.js';
const router = Router();
router.use(authenticate);
router.get('/', listEmployees);
router.post('/', authorize('ADMIN','HR'), createEmployee);
router.patch('/:id', authorize('ADMIN','HR'), updateEmployee);
router.delete('/:id', authorize('ADMIN','HR'), deleteEmployee);
export default router;
 