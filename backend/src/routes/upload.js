import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WebP, or HEIC images are allowed');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function hasCloudinaryConfig() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function uploadBufferToCloudinary(buffer) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'fixmyarea/complaints',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

router.post('/', requireAuth, (req, res, next) => {
  upload.single('photo')(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Photo must be 5 MB or smaller' });
      }
      return res.status(err.status || 400).json({ message: err.message });
    }

    if (!hasCloudinaryConfig()) {
      return res.status(503).json({
        message: 'Image upload is not configured (missing Cloudinary environment variables)',
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please attach an image file under field "photo"' });
    }

    try {
      const result = await uploadBufferToCloudinary(req.file.buffer);
      return res.status(201).json({ url: result.secure_url });
    } catch (uploadErr) {
      return next(uploadErr);
    }
  });
});

export default router;
