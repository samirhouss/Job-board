import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { createCandidature, listForCandidate, listForRecruiter, updateStatus } from '../controllers/candidatureController.js';
import { verifyToken } from '../guards/authGuard.js';
import { isCandidate, isRecruiter } from '../guards/roleGuard.js';

const router = Router();

const uploadsRoot = path.resolve('uploads');
const candidatureDir = path.join(uploadsRoot, 'candidatures');
fs.mkdirSync(candidatureDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, candidatureDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const sanitized = file.originalname.replace(/\s+/g, '_');
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(sanitized)}`);
  }
});

const allowedExtensions = ['.pdf', '.doc', '.docx'];

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Unsupported file type. Allowed: PDF, DOC, DOCX.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

router.post('/', verifyToken, isCandidate, (req, res, next) => {
  upload.fields([
    { name: 'cv', maxCount: 1 },
    { name: 'coverLetter', maxCount: 1 }
  ])(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}, createCandidature);

router.get('/recruiter', verifyToken, isRecruiter, listForRecruiter);
router.get('/me', verifyToken, isCandidate, listForCandidate);
router.patch('/:id/status', verifyToken, isRecruiter, updateStatus);

export default router;
