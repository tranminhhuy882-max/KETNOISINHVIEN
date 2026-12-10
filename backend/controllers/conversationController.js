import { Conversation, Message, User } from '../models/index.js';
import { LIMITS } from '../../shared/constants.js';
import { bad, notFound, sameId, text } from '../services/common.js';
import { addMessage, ensureConversation, isConversationUnread } from '../services/conversationService.js';
import { AUTHOR_FIELDS, publicUser } from '../services/userService.js';

export async function listConversations(req, res) {
  const me = req.user._id;
  const list = await Conversation.find({ participants: me, lastMessage: { $ne: '' } })
    .sort({ lastMessageAt: -1 })
    .limit(100)
    .populate('participants', AUTHOR_FIELDS)
    .lean();
  res.json({
    conversations: list.map((c) => ({
      _id: c._id,
      other: publicUser(c.participants.find((p) => !sameId(p, me))),
      lastMessage: c.lastMessage,
      lastMessageAt: c.lastMessageAt,
      unread: isConversationUnread(c, me),
    })),
  });
}

export async function unreadCount(req, res) {
  const list = await Conversation.find({ participants: req.user._id, lastMessage: { $ne: '' } }).lean();
  res.json({ count: list.filter((c) => isConversationUnread(c, req.user._id)).length });
}

export async function openConversation(req, res) {
  const other = await User.findById(req.body?.userId);
  if (!other || other.status !== 'active') throw notFound('Không tìm thấy người dùng');
  if (sameId(other, req.user)) throw bad('Không thể nhắn tin cho chính mình');
  const conv = await ensureConversation(req.user._id, other._id);
  res.json({ conversationId: conv._id });
}

async function loadConv(req) {
  const conv = await Conversation.findById(req.params.id);
  if (!conv || !conv.participants.some((p) => sameId(p, req.user))) {
    throw notFound('Không tìm thấy cuộc trò chuyện');
  }
  return conv;
}

export async function listMessages(req, res) {
  const conv = await loadConv(req);
  const messages = (await Message.find({ conversation: conv._id }).sort({ createdAt: -1 }).limit(200).lean()).reverse();
  conv.lastReadAt.set(String(req.user._id), new Date());
  await conv.save();
  const otherId = conv.participants.find((p) => !sameId(p, req.user));
  const other = await User.findById(otherId).select(AUTHOR_FIELDS).lean();
  res.json({ conversation: { _id: conv._id, other: publicUser(other) }, messages });
}

export async function sendMessage(req, res) {
  const conv = await loadConv(req);
  const body = text(req.body?.text, LIMITS.messageMax);
  if (!body) throw bad('Tin nhắn không được để trống');
  const message = await addMessage(conv, req.user._id, body);
  res.status(201).json({ message });
}
