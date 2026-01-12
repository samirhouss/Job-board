import { Router } from 'express';
import { verifyToken } from '../guards/authGuard.js';
import { createMessage, listMessages } from '../controllers/messageController.js';

const router = Router();

router.get('/:candidatureId', verifyToken, listMessages);
router.post('/', verifyToken, createMessage);

export default router;
