import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import Avatar from '../Layout/Avatar';
import styles from './ProfilePanel.module.css';

export default function ProfilePanel({ userId, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    api.get(`/users/${userId}`)
      .then(({ data }) => setProfile(data.user))
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, [userId]);

  const handleBlock = async () => {
    try {
      if (blocked) {
        await api.put(`/privacy/unblock/${userId}`);
        setBlocked(false);
        toast.success('User unblocked');
      } else {
        await api.put(`/privacy/block/${userId}`);
        setBlocked(true);
        toast.success('User blocked');
      }
    } catch {
      toast.error('Action failed');
    }
  };

  const handleReport = async () => {
    const reason = window.prompt('Reason for report (abuse, spam, etc):');
    if (!reason) return;
    try {
      await api.post('/privacy/report', { targetId: userId, reason });
      toast.success('Report submitted. Thank you.');
    } catch {
      toast.error('Report failed');
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 15 }}>Profile</span>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading…</div>
      ) : !profile ? (
        <div className={styles.loading}>User not found</div>
      ) : (
        <>
          <div className={styles.cover} />
          <div className={styles.avatarWrap}>
            <Avatar name={profile.name} avatar={profile.avatar} size={72} />
          </div>

          <div className={styles.content}>
            <div className={styles.name}>{profile.name}</div>
            <div className={styles.handle}>
              @{profile.username || profile.email?.split('@')[0]}
              {profile.online
                ? <span className={styles.onlineBadge}>● Online</span>
                : profile.lastSeen
                  ? <span className={styles.offlineBadge}>Last seen {new Date(profile.lastSeen).toLocaleDateString()}</span>
                  : null
              }
            </div>

            {profile.bio && <p className={styles.bio}>{profile.bio}</p>}

            <div className={styles.actions}>
              <button className={styles.btnDanger} onClick={handleBlock}>
                {blocked ? '✓ Unblock' : '🚫 Block'}
              </button>
              <button className={styles.btnDanger} onClick={handleReport}>
                ⚑ Report
              </button>
            </div>

            <div className={styles.sectionLabel}>About</div>
            <div className={styles.infoRow}>
              <span className={styles.infoLabel}>Member since</span>
              <span className={styles.infoValue}>
                {new Date(profile.createdAt).toLocaleDateString([], { month: 'long', year: 'numeric' })}
              </span>
            </div>

            {profile.publicKey && (
              <div className={styles.e2eInfo}>
                🔒 End-to-end encryption enabled
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
