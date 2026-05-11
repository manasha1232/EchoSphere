const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const Notification = require('../models/Notification');
const User = require('../models/User');

// ── GET NOTIFICATIONS ─────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id,
    }).sort('-createdAt').limit(50);
    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// ── MARK READ ─────────────────────────────────────────
router.put('/read-all', authenticate, async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  res.json({ message: 'All marked read' });
});

router.put('/:id/read', authenticate, async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { read: true });
  res.json({ message: 'Marked read' });
});

// ── REGISTER PUSH TOKEN ───────────────────────────────
router.post('/register-token', authenticate, async (req, res) => {
  const { token } = req.body;
  await User.findByIdAndUpdate(req.user._id, { pushToken: token });
  res.json({ message: 'Token registered' });
});

module.exports = router;
