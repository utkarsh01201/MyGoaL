import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  senderName: { type: String, required: true },
  senderAvatar: { type: String, default: '' },
  message: { type: String, default: '' },
  fileName: { type: String, default: '' },
  type: { type: String, enum: ['text', 'image', 'file', 'system', 'ai'], default: 'text' },
  isAnonymous: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
});

export default mongoose.model('Message', messageSchema);
