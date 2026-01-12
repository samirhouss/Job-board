import { Router } from 'express';
import * as controller from '../controllers/companyController.js';
import { verifyToken } from '../guards/authGuard.js';
import { isAdmin, isRecruiter } from '../guards/roleGuard.js';

const router = Router();

router.get('/get-all-company', controller.getAllCompany);
router.post('/get-company-by-id/:id', verifyToken, controller.getCompanyById);
router.post('/add-company', verifyToken, isRecruiter, controller.addCompany);
router.put('/:id', verifyToken, isRecruiter, controller.updateCompany);



export default router;
