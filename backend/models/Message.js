const mongoose = require('mongoose');

const reactionSchema = new mongoose.Schema({
  emoji: String,
  users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { _id: false });

const messageSchema = new mongoose.Schema({
  chatId: { type: String, required: true, index: true }, // userId1_userId2 or groupId
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'voice', 'system'],
    default: 'text',
  },
  // Text
  text: { type: String, default: '' },
  // Media
  mediaUrl: { type: String, default: null },
  mediaPublicId: { type: String, default: null },
  fileName: { type: String, default: null },
  fileSize: { type: Number, default: null },
  mimeType: { type: String, default: null },
  // E2E
  isEncrypted: { type: Boolean, default: false },
  // Reply
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  // Reactions
  reactions: [reactionSchema],
  // Read receipts
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Soft delete
  deletedAt: { type: Date, default: null },
  deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

messageSchema.index({ chatId: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
