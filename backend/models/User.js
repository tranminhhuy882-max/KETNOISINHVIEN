import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    faculty: { type: String, default: '', maxlength: 100 },
    year: { type: String, default: '', maxlength: 20 },
    phone: { type: String, default: '', maxlength: 20 },
    bio: { type: String, default: '', maxlength: 500 },
    avatar: { type: String, default: '' },
    status: { type: String, enum: ['active', 'locked'], default: 'active' },
    lockReason: { type: String, default: '' },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
