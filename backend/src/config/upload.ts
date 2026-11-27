import multer from 'multer';
import { ApiError } from '../utils/ApiError';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 5;

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_FILES_PER_REQUEST,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(ApiError.badRequest('Only JPEG, PNG and WebP images are allowed'));
      return;
    }
    callback(null, true);
  },
});
