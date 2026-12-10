import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'JoinRequest' },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    from: String,
    to: String,
    pickupPoint: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
    pickupAddress: { type: String, default: '' },
    detourMeters: { type: Number, default: null },
    leg1DistanceMeters: { type: Number, default: null },
    leg1DurationSeconds: { type: Number, default: null },
    leg2DistanceMeters: { type: Number, default: null },
    leg2DurationSeconds: { type: Number, default: null },
    departAt: Date,
    targetArrivalAt: { type: Date, default: null },
    cost: Number,
    status: { type: String, enum: ['confirmed', 'completed', 'cancelled'], default: 'confirmed' },
    autoCompleted: { type: Boolean, default: false },
    cancelType: { type: String, enum: ['normal', 'late_cancel', 'no_show'], default: 'normal' },
    cancelReason: { type: String, default: '' },
    cancelProofImage: { type: String, default: '' },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: Date,
    lateNotice: {
      minutes: { type: Number, default: null },
      note: { type: String, default: '' },
      reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reportedAt: { type: Date, default: null },
      status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
      respondedAt: { type: Date, default: null },
    },
    completedAt: Date,
  },
  { timestamps: true },
);

export const Trip = mongoose.model('Trip', tripSchema);
