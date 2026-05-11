const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const Group = require('../models/Group');

// ── CREATE GROUP ──────────────────────────────────────
router.post('/', authenticate, [
  body('name').trim().notEmpty().isLength({ max: 60 }),
  body('members').isArray({ min: 1 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, description, members } = req.body;
    const allMembers = [...new Set([req.user._id.toString(), ...members])];

    const group = await Group.create({
      name,
      description,
      admin: req.user._id,
      members: allMembers,
    });

    const populated = await Group.findById(group._id).populate('members', 'name username avatar');
    res.status(201).json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// ── GET MY GROUPS ─────────────────────────────────────
router.get('/my', authenticate, async (req, res) => {
  try {
    const groups = await Group.find({
      members: req.user._id,
      deletedAt: null,
    }).populate('members', 'name username avatar').sort('-updatedAt');
    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// ── GET GROUP ─────────────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id).populate('members', 'name username avatar');
    if (!group || group.deletedAt) return res.status(404).json({ error: 'Group not found' });
    if (!group.members.some(m => m._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ error: 'Not a member' });
    }
    res.json({ group });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// ── UPDATE GROUP ──────────────────────────────────────
router.put('/:id', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Admin only' });
    }
    const { name, description, avatar } = req.body;
    if (name) group.name = name;
    if (description !== undefined) group.description = description;
    if (avatar) group.avatar = avatar;
    await group.save();
    res.json({ group });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
});

// ── ADD MEMBER ────────────────────────────────────────
router.post('/:id/members', authenticate, [
  body('userId').notEmpty(),
], async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Admin only' });
    }
    if (!group.members.includes(req.body.userId)) {
      group.members.push(req.body.userId);
      await group.save();
    }
    const populated = await Group.findById(group._id).populate('members', 'name username avatar');
    res.json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add member' });
  }
});

// ── LEAVE GROUP ───────────────────────────────────────
router.delete('/:id/leave', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    group.members = group.members.filter(m => m.toString() !== req.user._id.toString());
    if (group.admin.toString() === req.user._id.toString() && group.members.length > 0) {
      group.admin = group.members[0]; // Transfer admin
    }
    if (group.members.length === 0) group.deletedAt = new Date();
    await group.save();
    res.json({ message: 'Left group' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to leave group' });
  }
});

// ── DELETE GROUP ──────────────────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Admin only' });
    }
    group.deletedAt = new Date();
    await group.save();
    res.json({ message: 'Group deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

module.exports = router;
