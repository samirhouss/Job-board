import { Router } from 'express';
import * as adminController from '../../controllers/admin/adminController.js';
import { verifyToken } from '../../guards/authGuard.js';
import { isAdmin } from '../../guards/roleGuard.js';

const router = Router();

router.use(verifyToken, isAdmin);

// USER ROUTES
router.post('/users', adminController.createUser);
router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

//  JOB ROUTES
router.get('/jobs', adminController.getAllJobs);
router.get('/jobs/:id', adminController.getJobById);
router.post('/jobs', adminController.createJob);
router.put('/jobs/:id', adminController.updateJob);
router.delete('/jobs/:id', adminController.deleteJob);

//  COMPANY ROUTES
router.get('/companies', adminController.getAllCompanies);
router.put('/companies/:id', adminController.updateCompany);
router.delete('/companies/:id', adminController.deleteCompany);

// CATEGORY ROUTES
router.get('/categories', adminController.getAllCategories);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

// CANDIDATURE ROUTES
router.get('/candidatures', adminController.getAllCandidatures);
router.put('/candidatures/:id', adminController.updateCandidature);
router.delete('/candidatures/:id', adminController.deleteCandidature);

// MESSAGE ROUTES
router.get('/messages', adminController.getAllMessages);
router.delete('/messages/:id', adminController.deleteMessage);

// DASHBOARD STATS
router.get('/stats', adminController.getDashboardStats);

export default router;
