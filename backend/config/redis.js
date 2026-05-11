const { createClient } = require('redis');

let client = null;

async function connectRedis() {
  try {
    client = createClient({ url: process.env.REDIS_URL });
    client.on('error', (err) => console.error('Redis error:', err));
    await client.connect();
    console.log('✅ Redis connected');
  } catch (err) {
    console.warn('⚠️  Redis unavailable — presence features disabled:', err.message);
    client = null;
  }
}

function getRedis() {
  return client;
}

// User presence helpers
async function setUserOnline(userId) {
  if (!client) return;
  await client.setEx(`user:online:${userId}`, 60, '1');
}

async function setUserOffline(userId) {
  if (!client) return;
  await client.del(`user:online:${userId}`);
}

async function isUserOnline(userId) {
  if (!client) return false;
  const val = await client.get(`user:online:${userId}`);
  return val === '1';
}

// OTP helpers
async function storeOTP(email, otp) {
  if (!client) return;
  await client.setEx(`otp:${email}`, 600, otp); // 10 min TTL
}

async function verifyOTP(email, otp) {
  if (!client) return true; // fallback: allow if Redis down
  const stored = await client.get(`otp:${email}`);
  if (stored === otp) {
    await client.del(`otp:${email}`);
    return true;
  }
  return false;
}

// Session helpers
async function storeSession(userId, tokenData) {
  if (!client) return;
  await client.setEx(`session:${userId}`, 60 * 60 * 24 * 7, JSON.stringify(tokenData));
}

async function invalidateSession(userId) {
  if (!client) return;
  await client.del(`session:${userId}`);
}

module.exports = {
  connectRedis,
  getRedis,
  setUserOnline,
  setUserOffline,
  isUserOnline,
  storeOTP,
  verifyOTP,
  storeSession,
  invalidateSession,
};
