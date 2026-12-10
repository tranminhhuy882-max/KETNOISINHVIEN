import mongoose from 'mongoose';

const joinRequestSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, default: '', maxlength: 300 },
    pickupPoint: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
    pickupAddress: { type: String, default: '', maxlength: 300 },
    detourMeters: { type: Number, default: null },
    detourSeconds: { type: Number, default: null },
    leg1DistanceMeters: { type: Number, default: null },
    leg1DurationSeconds: { type: Number, default: null },
    leg2DistanceMeters: { type: Number, default: null },
    leg2DurationSeconds: { type: Number, default: null },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'withdrawn'], default: 'pending' },
  },
  { timestamps: true },
);

export const JoinRequest = mongoose.model('JoinRequest', joinRequestSchema);
