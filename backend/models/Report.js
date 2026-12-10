import mongoose from 'mongoose';
import { REPORT_REASONS } from '../../shared/constants.js';

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetPost: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' },
    reason: { type: String, enum: Object.keys(REPORT_REASONS), required: true },
    details: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: ['pending', 'resolved', 'dismissed'], default: 'pending' },
    action: { type: String, enum: ['none', 'warn', 'lock_user', 'remove_post'], default: 'none' },
    adminNote: { type: String, default: '' },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    handledAt: Date,
  },
  { timestamps: true },
);

export const Report = mongoose.model('Report', reportSchema);
