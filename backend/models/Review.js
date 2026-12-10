import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true },
);

reviewSchema.index({ trip: 1, reviewer: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema);
