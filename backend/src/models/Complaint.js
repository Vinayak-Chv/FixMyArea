import mongoose from 'mongoose';

export const COMPLAINT_CATEGORIES = [
  'Pothole / road damage',
  'Garbage / waste',
  'Waterlogging / drainage',
  'Streetlight outage',
  'Water supply / leakage',
  'Broken footpath / encroachment',
  'Fallen tree / debris',
  'Stray / injured animal',
];

export const COMPLAINT_STATUSES = [
  'open',
  'in_progress',
  'awaiting_confirmation',
  'escalated',
  'closed',
];

const complaintSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'open',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords.every((n) => typeof n === 'number' && Number.isFinite(n)),
          message: 'Location coordinates must be [lng, lat]',
        },
      },
    },
    wardCode: {
      type: String,
      required: true,
      trim: true,
    },
    wardName: {
      type: String,
      required: true,
      trim: true,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    images: {
      type: [
        {
          _id: false,
          url: { type: String, required: true, trim: true },
          publicId: { type: String, trim: true, default: '' },
        },
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: 'A maximum of 5 images is allowed per complaint',
      },
    },
    meTooUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    meTooCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    dueAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    attemptCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, versionKey: false }
);

complaintSchema.index({ location: '2dsphere' });
complaintSchema.index({ status: 1, category: 1, wardCode: 1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
