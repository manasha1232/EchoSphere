const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOTPEmail(email, otp, name = 'there') {
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family:system-ui,sans-serif;background:#f8f7ff;padding:40px 0;margin:0">
      <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e8e4ff">
        <div style="background:linear-gradient(135deg,#7c6bff,#ff5fa0);padding:32px;text-align:center">
          <h1 style="color:#fff;margin:0;font-size:28px;letter-spacing:-1px">EchoSphere</h1>
          <p style="color:rgba(255,255,255,.8);margin:6px 0 0;font-size:13px">Real-time messaging</p>
        </div>
        <div style="padding:32px">
          <h2 style="color:#1a1a2e;margin:0 0 8px;font-size:20px">Verify your email</h2>
          <p style="color:#6b6b8a;font-size:14px;line-height:1.6;margin:0 0 24px">
            Hi ${name}! Your verification code is:
          </p>
          <div style="background:#f0eeff;border-radius:12px;padding:20px;text-align:center;letter-spacing:12px;font-size:32px;font-weight:700;color:#6c47ff;border:1px solid #d8d0ff;margin:0 0 24px">
            ${otp}
          </div>
          <p style="color:#9896c8;font-size:12px;margin:0">
            This code expires in <strong>10 minutes</strong>. Do not share it with anyone.<br>
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
  await transporter.sendMail({
    from: `"EchoSphere" <${process.env.FROM_EMAIL}>`,
    to: email,
    subject: `${otp} is your EchoSphere verification code`,
    html,
  });
}

async function sendWelcomeEmail(email, name) {
  await transporter.sendMail({
    from: `"EchoSphere" <${process.env.FROM_EMAIL}>`,
    to: email,
    subject: `Welcome to EchoSphere, ${name}! 🚀`,
    html: `<p>Hi ${name}, your account is verified. Start chatting at <a href="${process.env.FRONTEND_URL}">EchoSphere</a>!</p>`,
  });
}

module.exports = { generateOTP, sendOTPEmail, sendWelcomeEmail };
