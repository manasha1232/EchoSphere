const { authenticateSocket } = require('../middleware/auth');
const { setUserOnline, setUserOffline } = require('../config/redis');
const Message = require('../models/Message');
const User = require('../models/User');

// Map of userId → Set of socketIds (multi-device support)
const userSockets = new Map();

function initSocket(io) {
  // Auth middleware
  io.use(authenticateSocket);

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    console.log(`[Socket] User ${userId} connected (${socket.id})`);

    // Track socket
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    // Mark online
    await setUserOnline(userId);
    socket.broadcast.emit('user:online', { userId });

    // Join personal room for notifications
    socket.join(`user:${userId}`);

    // ── JOIN CHAT ROOM ─────────────────────────────────
    socket.on('chat:join', ({ chatId }) => {
      socket.join(`chat:${chatId}`);
    });

    socket.on('chat:leave', ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
    });

    // ── SEND MESSAGE ───────────────────────────────────
    socket.on('message:send', async (data, ack) => {
      try {
        const { chatId, type = 'text', text, mediaUrl, mediaPublicId, fileName, fileSize, mimeType, replyTo, isEncrypted } = data;

        const message = await Message.create({
          chatId,
          sender: userId,
          type,
          text: text || '',
          mediaUrl,
          mediaPublicId,
          fileName,
          fileSize,
          mimeType,
          replyTo: replyTo || null,
          isEncrypted: isEncrypted || false,
          readBy: [userId],
        });

        const populated = await Message.findById(message._id)
          .populate('sender', 'name username avatar')
          .populate('replyTo', 'text sender type');

        // Broadcast to chat room (including sender for multi-device)
        io.to(`chat:${chatId}`).emit('message:receive', populated);

        // Notify offline members via notification room
        const otherUserId = getChatPartner(chatId, userId);
        if (otherUserId) {
          io.to(`user:${otherUserId}`).emit('notification:message', {
            chatId,
            message: populated,
          });
        }

        if (ack) ack({ ok: true, messageId: message._id });
      } catch (err) {
        console.error('[Socket] message:send error:', err.message);
        if (ack) ack({ ok: false, error: err.message });
      }
    });

    // ── READ RECEIPTS ──────────────────────────────────
    socket.on('message:read', async ({ chatId, messageIds }) => {
      try {
        await Message.updateMany(
          { _id: { $in: messageIds }, readBy: { $ne: userId } },
          { $addToSet: { readBy: userId } }
        );
        socket.to(`chat:${chatId}`).emit('message:read', { chatId, messageIds, readBy: userId });
      } catch (err) {
        console.error('[Socket] message:read error:', err.message);
      }
    });

    // ── TYPING INDICATORS ─────────────────────────────
    socket.on('typing:start', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing:start', { chatId, userId });
    });

    socket.on('typing:stop', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing:stop', { chatId, userId });
    });

    // ── REACTIONS ─────────────────────────────────────
    socket.on('message:react', async ({ messageId, emoji, chatId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;

        const reaction = msg.reactions.find(r => r.emoji === emoji);
        if (reaction) {
          const idx = reaction.users.indexOf(userId);
          if (idx > -1) reaction.users.splice(idx, 1);
          else reaction.users.push(userId);
          if (reaction.users.length === 0) {
            msg.reactions = msg.reactions.filter(r => r.emoji !== emoji);
          }
        } else {
          msg.reactions.push({ emoji, users: [userId] });
        }
        await msg.save();

        io.to(`chat:${chatId}`).emit('message:reaction', {
          messageId,
          reactions: msg.reactions,
          chatId,
        });
      } catch (err) {
        console.error('[Socket] message:react error:', err.message);
      }
    });

    // ── DELETE MESSAGE ────────────────────────────────
    socket.on('message:delete', async ({ messageId, chatId, forEveryone }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;
        if (msg.sender.toString() !== userId) return; // only sender can delete for everyone

        if (forEveryone) {
          await Message.findByIdAndUpdate(messageId, { deletedAt: new Date(), text: '' });
          io.to(`chat:${chatId}`).emit('message:deleted', { messageId, chatId });
        } else {
          await Message.findByIdAndUpdate(messageId, { $addToSet: { deletedFor: userId } });
        }
      } catch (err) {
        console.error('[Socket] message:delete error:', err.message);
      }
    });

    // ── HEARTBEAT (keep presence alive) ───────────────
    socket.on('heartbeat', async () => {
      await setUserOnline(userId);
    });

    // ── DISCONNECT ────────────────────────────────────
    socket.on('disconnect', async () => {
      const sockets = userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          userSockets.delete(userId);
          await setUserOffline(userId);
          await User.findByIdAndUpdate(userId, { lastSeen: new Date() });
          socket.broadcast.emit('user:offline', { userId });
          console.log(`[Socket] User ${userId} offline`);
        }
      }
    });
  });
}

// Helper: extract the other user's ID from a 1:1 chatId (format: "uid1_uid2")
function getChatPartner(chatId, myId) {
  const parts = chatId.split('_');
  if (parts.length !== 2) return null;
  return parts.find(id => id !== myId) || null;
}

function getUserSockets() {
  return userSockets;
}

module.exports = { initSocket, getUserSockets };
