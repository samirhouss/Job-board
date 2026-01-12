import { Router } from 'express';
import * as controller from '../controllers/UserControllers.js';
import { verifyToken } from '../guards/authGuard.js';
import multer from 'multer';
import path from 'path';

const router = Router();

const profileStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve('uploads/profile'));
  },
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const sanitized = file.originalname.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
    cb(null, `${timestamp}-${sanitized}`);
  }
});

const imageFilter = (_req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) {
    cb(new Error('Only image files are allowed'));
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage: profileStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.get('/me', verifyToken, controller.getMe);
router.put('/:id', verifyToken, controller.updateUser);
router.post('/:id/profile-picture', verifyToken, upload.single('profilePicture'), controller.uploadProfilePicture);
router.delete('/:id/profile-picture', verifyToken, controller.deleteProfilePicture);



export default router;
