import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

const MAX_IMAGES = 5;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: MAX_IMAGES,
  },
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

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

function uploadBufferToCloudinary(buffer) {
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

async function cleanupUploadedImages(uploaded) {
  await Promise.allSettled(
    uploaded
      .filter((item) => item?.publicId)
      .map((item) => cloudinary.uploader.destroy(item.publicId))
  );
}

router.post('/', requireAuth, (req, res, next) => {
  upload.fields([
    { name: 'photos', maxCount: MAX_IMAGES },
    { name: 'photo', maxCount: 1 },
  ])(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Each image must be 5 MB or smaller' });
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: `Maximum ${MAX_IMAGES} images allowed per upload` });
      }
      return res.status(err.status || 400).json({ message: err.message });
    }

    if (!hasCloudinaryConfig()) {
      return res.status(503).json({
        message: 'Image upload is not configured (missing Cloudinary environment variables)',
      });
    }

    const files = [
      ...(req.files?.photos || []),
      ...(req.files?.photo || []),
    ].slice(0, MAX_IMAGES);

    if (files.length === 0) {
      return res.status(400).json({
        message: 'Please attach 1 to 5 image files under field "photos" or "photo"',
      });
    }

    configureCloudinary();
    const uploaded = [];

    try {
      for (const file of files) {
        const result = await uploadBufferToCloudinary(file.buffer);
        uploaded.push({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }

      return res.status(201).json({
        images: uploaded,
        url: uploaded[0].url,
      });
    } catch (uploadErr) {
      if (uploaded.length > 0) {
        await cleanupUploadedImages(uploaded);
      }
      return next(uploadErr);
    }
  });
});

export default router;
