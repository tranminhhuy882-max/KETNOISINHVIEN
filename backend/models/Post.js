import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { _id: false },
);

// type: 'ride' = tin có xe máy, 'request' = nhu cầu đi chung
const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['ride', 'request'], required: true },
    from: { type: String, required: true, maxlength: 120 },
    to: { type: String, required: true, maxlength: 120 },
    fromPoint: { type: pointSchema, default: null },
    toPoint: { type: pointSchema, default: null },
    distanceMeters: { type: Number, default: null, min: 0 },
    durationSeconds: { type: Number, default: null, min: 0 },
    date: { type: String, required: true },
    time: { type: String, required: true },
    targetArrivalTime: { type: String, default: '' },
    departAt: { type: Date, required: true },
    vehicle: { type: String, default: '', maxlength: 80 },
    helmet: { type: Boolean, default: false },
    cost: { type: Number, default: 0, min: 0 },
    note: { type: String, default: '', maxlength: 500 },
    image: { type: String, default: '' },
    status: { type: String, enum: ['open', 'hidden', 'full', 'closed', 'removed'], default: 'open' },
    moderation: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    moderationNote: { type: String, default: '' },
  },
  { timestamps: true },
);

postSchema.index({ type: 1, moderation: 1, status: 1, departAt: 1 });

export const Post = mongoose.model('Post', postSchema);
