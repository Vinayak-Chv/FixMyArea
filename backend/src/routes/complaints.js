import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { COMPLAINT_CATEGORIES, Complaint } from '../models/Complaint.js';
import { matchWard } from '../utils/matchWard.js';
import { validate } from '../validators/auth.validator.js';

const router = Router();

const SLA_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ACTIVE_STATUSES = ['open', 'in_progress', 'awaiting_confirmation', 'escalated'];

const nearbyQuerySchema = z.object({
  lng: z.coerce.number().min(-180).max(180),
  lat: z.coerce.number().min(-90).max(90),
  radius: z.coerce.number().min(1).max(5000).default(50),
  category: z.enum(COMPLAINT_CATEGORIES).optional(),
});

const imageItemSchema = z.object({
  url: z.string().trim().url('Invalid image URL'),
  publicId: z.string().trim().optional().default(''),
});

const createComplaintSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(2000, 'Description is too long'),
  lng: z.coerce.number().min(-180).max(180),
  lat: z.coerce.number().min(-90).max(90),
  photoUrl: z
    .string()
    .trim()
    .url('Invalid photo URL')
    .optional()
    .or(z.literal('')),
  images: z.array(imageItemSchema).max(5, 'Maximum 5 images allowed').optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const { status, category, ward } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }
    if (category) {
      filter.category = category;
    }
    if (ward) {
      filter.wardCode = ward;
    }

    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name')
      .lean();

    return res.json({ complaints });
  } catch (err) {
    return next(err);
  }
});

router.get('/nearby', async (req, res, next) => {
  try {
    const parsed = nearbyQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'query',
        message: issue.message,
      }));
      return res.status(400).json({
        message: errors[0]?.message || 'Invalid query parameters',
        errors,
      });
    }

    const { lng, lat, radius, category } = parsed.data;
    const matchQuery = {
      status: { $in: ACTIVE_STATUSES },
    };
    if (category) {
      matchQuery.category = category;
    }

    const complaints = await Complaint.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: radius,
          spherical: true,
          query: matchQuery,
        },
      },
      { $limit: 20 },
      {
        $addFields: {
          distanceMeters: { $round: ['$distanceMeters', 1] },
        },
      },
    ]);

    return res.json({ complaints });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, validate(createComplaintSchema), async (req, res, next) => {
  try {
    const { category, description, lng, lat, photoUrl, images } = req.body;
    const { wardCode, wardName } = matchWard([lng, lat]);

    if (!wardCode || wardCode === 'UNKNOWN') {
      return res.status(422).json({
        message: "Location is outside Mumbai's 24 administrative wards",
      });
    }

    const normalizedImages = Array.isArray(images) ? images : [];
    const primaryPhotoUrl = normalizedImages[0]?.url || photoUrl || '';

    const complaint = await Complaint.create({
      category,
      description,
      status: 'open',
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      wardCode,
      wardName,
      photoUrl: primaryPhotoUrl,
      images: normalizedImages,
      dueAt: new Date(Date.now() + SLA_DAYS_MS),
      attemptCount: 1,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      ticketId: complaint._id.toString(),
      complaint,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/me-too', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid complaint ID' });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const userId = req.user._id.toString();
    const existingIndex = complaint.meTooUsers.findIndex(
      (uid) => uid.toString() === userId
    );

    let voted;
    if (existingIndex === -1) {
      complaint.meTooUsers.push(req.user._id);
      voted = true;
    } else {
      complaint.meTooUsers.splice(existingIndex, 1);
      voted = false;
    }

    complaint.meTooCount = complaint.meTooUsers.length;
    await complaint.save();

    return res.json({
      meTooCount: complaint.meTooCount,
      voted,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
