const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { generateOTP, sendOTPEmail, sendWelcomeEmail } = require('../utils/email');
const { storeOTP, verifyOTP: redisVerifyOTP } = require('../config/redis');

// ── SIGNUP ────────────────────────────────────────────
router.post('/signup', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const otp = generateOTP();
    await storeOTP(email, otp);

    // Store unverified user temp data in Redis, don't save to DB yet
    // (or save with isVerified:false and clean up later)
    const user = await User.create({ name, email, password, isVerified: false });

    await sendOTPEmail(email, otp, name);

    res.status(201).json({
      message: 'OTP sent to your email',
      userId: user._id,
      email,
    });
  } catch (err) {
    console.error('[Auth] signup error:', err.message);
    res.status(500).json({ error: 'Signup failed' });
  }
});

// ── VERIFY OTP ────────────────────────────────────────
router.post('/verify-otp', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, otp } = req.body;
    const valid = await redisVerifyOTP(email, otp);
    if (!valid) return res.status(400).json({ error: 'Invalid or expired OTP' });

    const user = await User.findOneAndUpdate(
      { email },
      { isVerified: true },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    await sendWelcomeEmail(email, user.name);
    const token = generateToken(user._id);

    res.json({
      message: 'Email verified successfully',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    console.error('[Auth] verify-otp error:', err.message);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// ── RESEND OTP ────────────────────────────────────────
router.post('/resend-otp', [
  body('email').isEmail().normalizeEmail(),
], async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const otp = generateOTP();
    await storeOTP(email, otp);
    await sendOTPEmail(email, otp, user.name);

    res.json({ message: 'OTP resent' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to resend OTP' });
  }
});

// ── LOGIN ─────────────────────────────────────────────
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, deletedAt: null });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    if (!user.isVerified) return res.status(403).json({ error: 'Email not verified', needsVerification: true });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    const token = generateToken(user._id);
    res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// ── OAUTH (Google/GitHub - simplified, use passport.js for production) ────
router.post('/oauth', [
  body('provider').isIn(['google', 'github']),
  body('token').notEmpty(),
  body('email').isEmail().normalizeEmail(),
  body('name').notEmpty(),
], async (req, res) => {
  try {
    const { provider, email, name, avatar, oauthId } = req.body;

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name,
        email,
        avatar,
        oauthProvider: provider,
        oauthId,
        isVerified: true,
      });
    } else if (!user.oauthProvider) {
      user.oauthProvider = provider;
      user.oauthId = oauthId;
      if (!user.avatar && avatar) user.avatar = avatar;
      await user.save();
    }

    const token = generateToken(user._id);
    res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    res.status(500).json({ error: 'OAuth login failed' });
  }
});

// ── FORGOT PASSWORD ───────────────────────────────────
router.post('/forgot-password', [body('email').isEmail().normalizeEmail()], async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email, deletedAt: null });
    if (!user) return res.json({ message: 'If this email exists, a reset OTP was sent' }); // security: don't leak

    const otp = generateOTP();
    await storeOTP(`reset:${email}`, otp);
    await sendOTPEmail(email, otp, user.name);

    res.json({ message: 'Password reset OTP sent' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send reset email' });
  }
});

// ── RESET PASSWORD ────────────────────────────────────
router.post('/reset-password', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 }),
  body('newPassword').isLength({ min: 6 }),
], async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const valid = await redisVerifyOTP(`reset:${email}`, otp);
    if (!valid) return res.status(400).json({ error: 'Invalid or expired OTP' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Password reset failed' });
  }
});

module.exports = router;
