const router = require('express').Router();
const { body, query, validationResult } = require('express-validator');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { isUserOnline } = require('../config/redis');
const { cloudinary, generateSignedUploadParams, deleteResource } = require('../config/cloudinary');

// ── GET OWN PROFILE ──────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
});

// ── UPDATE OWN PROFILE ────────────────────────────────
router.put('/me', authenticate, [
  body('name').optional().trim().notEmpty(),
  body('username').optional().toLowerCase().trim().matches(/^[a-z0-9_.]+$/),
  body('bio').optional().isLength({ max: 200 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, username, bio, showLastSeen, showOnlineStatus, publicKey } = req.body;

    if (username) {
      const existing = await User.findOne({ username, _id: { $ne: req.user._id } });
      if (existing) return res.status(409).json({ error: 'Username taken' });
    }

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (username !== undefined) updates.username = username;
    if (bio !== undefined) updates.bio = bio;
    if (showLastSeen !== undefined) updates.showLastSeen = showLastSeen;
    if (showOnlineStatus !== undefined) updates.showOnlineStatus = showOnlineStatus;
    if (publicKey !== undefined) updates.publicKey = publicKey;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
});

// ── AVATAR UPLOAD (get signed URL for client-side upload) ─────────────────
router.get('/avatar-upload-params', authenticate, (req, res) => {
  const params = generateSignedUploadParams('echosphere/avatars');
  res.json(params);
});

// ── CONFIRM AVATAR AFTER CLOUDINARY UPLOAD ────────────────────────────────
router.post('/avatar', authenticate, [
  body('avatarUrl').isURL(),
  body('publicId').notEmpty(),
], async (req, res) => {
  try {
    const { avatarUrl, publicId } = req.body;

    // Delete old avatar from Cloudinary
    if (req.user.avatarPublicId) {
      await deleteResource(req.user.avatarPublicId);
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl, avatarPublicId: publicId },
      { new: true }
    );
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: 'Avatar update failed' });
  }
});

// ── SEARCH USERS ──────────────────────────────────────
router.get('/search', authenticate, [
  query('q').trim().isLength({ min: 2 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'Query too short' });

  try {
    const { q } = req.query;
    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.user._id },
      deletedAt: null,
      isVerified: true,
    }).select('name username avatar bio').limit(20);

    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// ── GET USER BY ID ────────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const target = await User.findById(req.params.id).select(
      'name username avatar bio showLastSeen showOnlineStatus lastSeen publicKey createdAt'
    );
    if (!target || target.deletedAt) return res.status(404).json({ error: 'User not found' });

    // Check if requester is blocked by target
    const targetFull = await User.findById(req.params.id).select('blockedUsers');
    if (targetFull.blockedUsers.includes(req.user._id)) {
      return res.status(403).json({ error: 'Cannot view this profile' });
    }

    const online = target.showOnlineStatus ? await isUserOnline(req.params.id) : null;

    const profile = {
      ...target.toObject(),
      online,
      lastSeen: target.showLastSeen ? target.lastSeen : null,
    };

    res.json({ user: profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ── REGISTER PUSH TOKEN ───────────────────────────────
router.post('/push-token', authenticate, [
  body('token').notEmpty(),
], async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { pushToken: req.body.token });
    res.json({ message: 'Token registered' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register token' });
  }
});

module.exports = router;
