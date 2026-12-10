import multer from 'multer';
import { IMAGE_TYPES, LIMITS } from '../../shared/constants.js';
import { bad } from '../services/common.js';

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: LIMITS.imageMaxMB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(bad('Chỉ nhận ảnh PNG, JPG hoặc WebP'));
  },
});
