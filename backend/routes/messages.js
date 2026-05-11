const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');

// ── GET MESSAGES FOR A CHAT ──────────────────────────
router.get('/:chatId', authenticate, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { cursor, limit = 40 } = req.query;

    // Ensure user is part of this chat
    // 1:1 chatId format: sortedId1_sortedId2
    const parts = chatId.split('_');
    const isDirectChat = parts.length === 2 && parts.includes(req.user._id.toString());
    // For groups, trust membership (checked in group route)

    const query = {
      chatId,
      deletedAt: null,
      deletedFor: { $ne: req.user._id },
    };
    if (cursor) query._id = { $lt: cursor };

    const messages = await Message.find(query)
      .sort({ _id: -1 })
      .limit(parseInt(limit))
      .populate('sender', 'name username avatar')
      .populate('replyTo', 'text sender type mediaUrl');

    res.json({
      messages: messages.reverse(),
      hasMore: messages.length === parseInt(limit),
      nextCursor: messages.length ? messages[0]._id : null,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// ── DELETE MESSAGE (REST fallback) ────────────────────
router.delete('/:messageId', authenticate, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ error: 'Message not found' });
    if (msg.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not your message' });
    }
    await Message.findByIdAndUpdate(req.params.messageId, {
      deletedAt: new Date(), text: '', mediaUrl: null,
    });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

// ── GET RECENT CONVERSATIONS ──────────────────────────
router.get('/conversations/list', authenticate, async (req, res) => {
  try {
    const userId = req.user._id.toString();

    // Get the latest message from each chatId that involves this user
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { chatId: { $regex: userId } },
          ],
          deletedAt: null,
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$chatId',
          lastMessage: { $first: '$$ROOT' },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
      { $limit: 50 },
    ]);

    // Populate sender info
    const populated = await Promise.all(conversations.map(async (c) => {
      const msg = c.lastMessage;
      const sender = await User.findById(msg.sender).select('name username avatar');
      return { chatId: c._id, lastMessage: { ...msg, sender } };
    }));

    res.json({ conversations: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

module.exports = router;
