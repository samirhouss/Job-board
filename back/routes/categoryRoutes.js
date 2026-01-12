import { Router } from 'express';
import * as controller from '../controllers/categoryController.js';
import { verifyToken } from '../guards/authGuard.js';

const router = Router();

router.post('/add-category', verifyToken, controller.addCategory);
router.get('/get-category', controller.getAllCategories);


export default router;
