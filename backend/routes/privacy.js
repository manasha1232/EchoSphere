const router = require('express').Router();
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const User = require('../models/User');
const Message = require('../models/Message');

// ── BLOCK USER ────────────────────────────────────────
router.put('/block/:targetId', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.blockedUsers.includes(req.params.targetId)) {
      user.blockedUsers.push(req.params.targetId);
      await user.save();
    }
    res.json({ message: 'User blocked' });
  } catch (err) {
    res.status(500).json({ error: 'Block failed' });
  }
});

// ── UNBLOCK USER ──────────────────────────────────────
router.put('/unblock/:targetId', authenticate, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { blockedUsers: req.params.targetId },
    });
    res.json({ message: 'User unblocked' });
  } catch (err) {
    res.status(500).json({ error: 'Unblock failed' });
  }
});

// ── GET BLOCKED USERS ─────────────────────────────────
router.get('/blocked', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('blockedUsers', 'name username avatar');
    res.json({ blockedUsers: user.blockedUsers });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch blocked users' });
  }
});

// ── REPORT USER ───────────────────────────────────────
router.post('/report', authenticate, [
  body('targetId').notEmpty(),
  body('reason').notEmpty(),
], async (req, res) => {
  try {
    // In production: save to a Report collection and notify admins
    const { targetId, reason, messageId } = req.body;
    console.log(`[Report] ${req.user._id} reported ${targetId}: ${reason}`);
    res.json({ message: 'Report submitted. Thank you.' });
  } catch (err) {
    res.status(500).json({ error: 'Report failed' });
  }
});

// ── DELETE ACCOUNT (soft delete, 30-day grace) ────────
router.delete('/account', authenticate, async (req, res) => {
  try {
    // Soft delete: set deletedAt, run hard delete after 30 days via a cron job
    await User.findByIdAndUpdate(req.user._id, {
      deletedAt: new Date(),
      name: 'Deleted User',
      avatar: null,
      bio: '',
    });

    // Delete messages content (keep structure for other users' history)
    await Message.updateMany(
      { sender: req.user._id },
      { $set: { text: 'This message was deleted', mediaUrl: null } }
    );

    res.json({ message: 'Account scheduled for deletion in 30 days. You can cancel by logging in.' });
  } catch (err) {
    res.status(500).json({ error: 'Account deletion failed' });
  }
});

// ── EXPORT DATA ───────────────────────────────────────
router.get('/export', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -blockedUsers');
    const messages = await Message.find({ sender: req.user._id, deletedAt: null });

    const exportData = {
      exportedAt: new Date().toISOString(),
      user: user.toPublicJSON(),
      messageCount: messages.length,
      messages: messages.map(m => ({
        chatId: m.chatId,
        type: m.type,
        text: m.text,
        createdAt: m.createdAt,
      })),
    };

    res.setHeader('Content-Disposition', 'attachment; filename="echosphere-data.json"');
    res.setHeader('Content-Type', 'application/json');
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

module.exports = router;
