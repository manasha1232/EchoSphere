const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: null },
  password: { type: String, default: null }, // null for OAuth users
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  avatar: { type: String, default: null }, // Cloudinary URL
  avatarPublicId: { type: String, default: null },
  bio: { type: String, default: '', maxlength: 200 },
  isVerified: { type: Boolean, default: false },
  oauthProvider: { type: String, default: null }, // 'google' | 'github'
  oauthId: { type: String, default: null },
  pushToken: { type: String, default: null }, // FCM token
  // Privacy
  showLastSeen: { type: Boolean, default: true },
  showOnlineStatus: { type: Boolean, default: true },
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // E2E key
  publicKey: { type: String, default: null },
  // Soft delete
  deletedAt: { type: Date, default: null },
  lastSeen: { type: Date, default: Date.now },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Strip sensitive fields from JSON output
userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.oauthId;
  delete obj.pushToken;
  delete obj.blockedUsers;
  return obj;
};

userSchema.index({ email: 1 });
userSchema.index({ username: 1 });

module.exports = mongoose.model('User', userSchema);
