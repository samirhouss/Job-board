import { Router } from 'express';
import * as jobController from '../controllers/jobController.js';
import { verifyToken } from '../guards/authGuard.js';
import { isRecruiter } from '../guards/roleGuard.js';

const router = Router();

router.post('/', verifyToken, isRecruiter, jobController.createJob);
router.get('/', jobController.getAllJobs);
router.get('/:id', jobController.getJobById);
router.put('/:id', verifyToken, isRecruiter, jobController.updateJob);
router.delete('/:id', verifyToken, isRecruiter, jobController.deleteJob)


export default router;
