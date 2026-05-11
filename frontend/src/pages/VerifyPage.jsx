import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import styles from './Auth.module.css';
import s from './VerifyPage.module.css';

export default function VerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTP, resendOTP, loading } = useAuthStore();

  const email = location.state?.email || '';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!email) navigate('/signup');
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (timer === 0) { setCanResend(true); return; }
    const t = setTimeout(() => setTimer(t => t - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[i] = val.slice(-1);
    setOtp(next);
    if (val && i < 5) inputRefs.current[i + 1]?.focus();
    if (next.every(v => v) && next.join('').length === 6) {
      handleVerify(next.join(''));
    }
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) {
      inputRefs.current[i - 1]?.focus();
    }
  };

  const handleVerify = async (code) => {
    const finalCode = code || otp.join('');
    if (finalCode.length !== 6) return toast.error('Enter the 6-digit code');
    try {
      await verifyOTP(email, finalCode);
      toast.success('Email verified! Welcome to EchoSphere 🎉');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid OTP');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    try {
      await resendOTP(email);
      toast.success('New OTP sent!');
      setTimer(30);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch {
      toast.error('Failed to resend OTP');
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logo}>Echo<span>Sphere</span></div>
        <div className={styles.sub}>Verify your email</div>

        <div className={s.hint}>
          We sent a 6-digit code to<br />
          <strong style={{ color: 'var(--text)' }}>{email}</strong>
        </div>

        <div className={s.otpRow}>
          {otp.map((val, i) => (
            <input
              key={i}
              ref={el => inputRefs.current[i] = el}
              className={s.otpBox}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={val}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
            />
          ))}
        </div>

        <button
          className={styles.btnPrimary}
          onClick={() => handleVerify()}
          disabled={loading || otp.some(v => !v)}
        >
          {loading ? 'Verifying…' : 'Verify Code'}
        </button>

        <p className={s.resend}>
          {canResend ? (
            <span onClick={handleResend} style={{ color: 'var(--accent)', cursor: 'pointer' }}>
              Resend code
            </span>
          ) : (
            <>Resend in <span style={{ color: 'var(--accent2)', fontWeight: 600 }}>{timer}s</span></>
          )}
        </p>

        <p className={styles.switch} style={{ marginTop: '16px' }}>
          Wrong email? <a onClick={() => navigate('/signup')} style={{ cursor: 'pointer' }}>Go back</a>
        </p>
      </div>
    </div>
  );
}
