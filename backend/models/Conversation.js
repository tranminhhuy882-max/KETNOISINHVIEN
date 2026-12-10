import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    lastSender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastReadAt: { type: Map, of: Date, default: () => ({}) },
  },
  { timestamps: true },
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
