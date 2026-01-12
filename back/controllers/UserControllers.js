import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import { Op } from 'sequelize';

const profileUploadDir = path.resolve('uploads/profile');
fs.mkdirSync(profileUploadDir, { recursive: true });

const sanitizeUser = (user) => {
  const plain = user.toJSON();
  delete plain.password;
  return plain;
};

const removeFileIfExists = (filePath) => {
  if (!filePath) return;
  const relativePath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
  const absolutePath = path.resolve(relativePath);
  if (absolutePath.startsWith(path.resolve('uploads')) && fs.existsSync(absolutePath)) {
    try {
      fs.unlinkSync(absolutePath);
    } catch (error) {
      console.warn('Unable to remove profile picture:', error.message);
    }
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { firstname, lastname, profile_picture } = req.body;
    
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    user.firstname = firstname ?? user.firstname;
    user.lastname = lastname ?? user.lastname;
    user.profile_picture = profile_picture ?? user.profile_picture;
    
    await user.save();

    res.status(200).json({
      message: 'Profile updated successfully',
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
};

export const updateProfilePicture = async (req, res) => {
  try {
    const { id } = req.params;
    const { profile_picture } = req.body;
    
    if (!profile_picture) {
      return res.status(400).json({ error: 'Profile picture is required' });
    }
    
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    user.profile_picture = profile_picture;
    await user.save();
    
    res.status(200).json({
      message: 'Profile picture updated successfully',
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile picture' });
  }
};

export const deleteProfilePicture = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    removeFileIfExists(user.profile_picture);
    user.profile_picture = null;
    await user.save();

    res.status(200).json({
      message: 'Profile picture removed',
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete profile picture' });
  }
};

export const uploadProfilePicture = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier reçu.' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      fs.unlink(req.file.path, () => {});
      return res.status(404).json({ error: 'User not found' });
    }

    removeFileIfExists(user.profile_picture);

    const relativePath = `/uploads/profile/${req.file.filename}`;
    user.profile_picture = relativePath;
    await user.save();

    res.status(200).json({
      message: 'Photo de profil mise à jour',
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error('Profile upload error:', err);
    res.status(500).json({ error: 'Failed to upload profile picture' });
  }
};
