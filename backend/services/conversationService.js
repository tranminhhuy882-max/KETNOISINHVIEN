import { Conversation, Message } from '../models/index.js';
import { sameId } from './common.js';

export async function ensureConversation(a, b) {
  const ids = [String(a._id ?? a), String(b._id ?? b)].sort();
  const key = ids.join('_');
  let conv = await Conversation.findOne({ key });
  if (!conv) {
    try {
      conv = await Conversation.create({ key, participants: ids });
    } catch (e) {
      if (e.code !== 11000) throw e;
      conv = await Conversation.findOne({ key });
    }
  }
  return conv;
}

export async function addMessage(conv, senderId, body, system = false) {
  const msg = await Message.create({
    conversation: conv._id,
    sender: system ? null : senderId,
    text: body,
    system,
  });
  conv.lastMessage = body;
  conv.lastMessageAt = msg.createdAt;
  conv.lastSender = system ? null : senderId;
  if (senderId && !system) conv.lastReadAt.set(String(senderId), msg.createdAt);
  await conv.save();
  return msg;
}

export async function notifyBetween(a, b, body) {
  const conv = await ensureConversation(a, b);
  await addMessage(conv, null, body, true);
  return conv;
}

export function isConversationUnread(convLean, meId) {
  if (!convLean.lastMessage) return false;
  if (convLean.lastSender && sameId(convLean.lastSender, meId)) return false;
  const read = convLean.lastReadAt?.[String(meId)];
  return !read || new Date(read) < new Date(convLean.lastMessageAt);
}
