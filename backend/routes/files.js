const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { generateSignedUploadParams } = require('../config/cloudinary');

// ── GET SIGNED UPLOAD PARAMS ──────────────────────────
// Client uploads directly to Cloudinary using these params
router.get('/upload-params', authenticate, (req, res) => {
  const { folder = 'echosphere/files' } = req.query;
  const params = generateSignedUploadParams(folder);
  res.json(params);
});

// ── GET AVATAR UPLOAD PARAMS ──────────────────────────
router.get('/avatar-params', authenticate, (req, res) => {
  const params = generateSignedUploadParams('echosphere/avatars');
  res.json(params);
});

module.exports = router;
