import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import api from '../utils/api';
import { uploadToCloudinary } from '../utils/cloudinary';
import Avatar from '../components/Layout/Avatar';
import styles from './SettingsPage.module.css';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuthStore();

  const [form, setForm] = useState({
    name: user?.name || '',
    username: user?.username || '',
    bio: user?.bio || '',
  });
  const [privacy, setPrivacy] = useState({
    showLastSeen: user?.showLastSeen ?? true,
    showOnlineStatus: user?.showOnlineStatus ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeSection, setActiveSection] = useState('profile');
  const fileRef = useRef(null);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put('/users/me', { ...form, ...privacy });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    }
    setSaving(false);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please select an image');

    setUploading(true);
    try {
      const uploaded = await uploadToCloudinary(file, 'avatar');
      await api.post('/users/avatar', { avatarUrl: uploaded.url, publicId: uploaded.publicId });
      updateUser({ avatar: uploaded.url, avatarPublicId: uploaded.publicId });
      toast.success('Avatar updated!');
    } catch (err) {
      toast.error('Avatar upload failed');
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure? Your account will be deleted in 30 days.')) return;
    try {
      await api.delete('/privacy/account');
      toast.success('Account deletion scheduled. Logging out.');
      logout();
      navigate('/signup');
    } catch {
      toast.error('Deletion failed');
    }
  };

  const handleExportData = async () => {
    try {
      const res = await api.get('/privacy/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'echosphere-data.json';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Data exported!');
    } catch {
      toast.error('Export failed');
    }
  };

  const sections = [
    { id: 'profile', label: '✏ Profile', icon: '👤' },
    { id: 'privacy', label: '🔒 Privacy', icon: '🛡' },
    { id: 'notifications', label: '🔔 Notifications', icon: '🔔' },
    { id: 'security', label: '🔑 Security', icon: '🔑' },
    { id: 'data', label: '📦 Data', icon: '📦' },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        {/* Header */}
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={() => navigate('/')}>← Back</button>
          <h1 className={styles.title}>Settings</h1>
        </div>

        <div className={styles.layout}>
          {/* Sidebar nav */}
          <nav className={styles.nav}>
            {sections.map(s => (
              <button
                key={s.id}
                className={`${styles.navItem} ${activeSection === s.id ? styles.navActive : ''}`}
                onClick={() => setActiveSection(s.id)}
              >
                {s.icon} {s.label.split(' ').slice(1).join(' ')}
              </button>
            ))}
            <div className={styles.navDivider} />
            <button className={styles.navItem} onClick={() => { logout(); navigate('/login'); }} style={{ color: 'var(--danger)' }}>
              ↪ Sign out
            </button>
          </nav>

          {/* Content */}
          <div className={styles.content}>

            {/* Profile */}
            {activeSection === 'profile' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Edit Profile</h2>

                <div className={styles.avatarSection}>
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    <Avatar name={user?.name} avatar={user?.avatar} size={80} />
                    <label className={styles.avatarEditBtn} title="Change photo">
                      📷
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleAvatarUpload}
                      />
                    </label>
                  </div>
                  <div>
                    <div className={styles.avatarName}>{user?.name}</div>
                    <div className={styles.avatarSub}>{uploading ? 'Uploading…' : 'Click the camera to change photo'}</div>
                  </div>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Full name</label>
                  <input
                    className={styles.input}
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Username</label>
                  <input
                    className={styles.input}
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value.toLowerCase() })}
                    placeholder="e.g. manashaa"
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Bio</label>
                  <textarea
                    className={styles.input}
                    value={form.bio}
                    onChange={e => setForm({ ...form, bio: e.target.value })}
                    placeholder="Tell people about yourself"
                    rows={3}
                    maxLength={200}
                  />
                  <span className={styles.charCount}>{form.bio.length}/200</span>
                </div>

                <button className={styles.btnPrimary} onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            )}

            {/* Privacy */}
            {activeSection === 'privacy' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Privacy Controls</h2>

                <Toggle
                  label="Show last seen"
                  desc="Let others see when you were last active"
                  value={privacy.showLastSeen}
                  onChange={v => setPrivacy({ ...privacy, showLastSeen: v })}
                />
                <Toggle
                  label="Show online status"
                  desc="Let others see when you're currently online"
                  value={privacy.showOnlineStatus}
                  onChange={v => setPrivacy({ ...privacy, showOnlineStatus: v })}
                />
                <Toggle
                  label="End-to-end encryption"
                  desc="Encrypt all messages (both parties must support it)"
                  value={true}
                  onChange={() => toast('E2E encryption is always on for security')}
                />

                <button className={styles.btnPrimary} onClick={handleSave} disabled={saving} style={{ marginTop: 8 }}>
                  {saving ? 'Saving…' : 'Save Privacy Settings'}
                </button>

                <div className={styles.divider} />

                <SettingsItem
                  icon="🚫"
                  title="Blocked Users"
                  desc="Manage who you've blocked"
                  onClick={() => toast('Blocked users list')}
                />
                <SettingsItem
                  icon="⚑"
                  title="Your Reports"
                  desc="Reports you've submitted"
                  onClick={() => toast('Your reports')}
                />
              </div>
            )}

            {/* Notifications */}
            {activeSection === 'notifications' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Notifications</h2>
                <Toggle label="Push notifications" desc="Receive push alerts for new messages" value={true} onChange={() => {}} />
                <Toggle label="Message sounds" desc="Play sound when a message arrives" value={true} onChange={() => {}} />
                <Toggle label="Group mentions" desc="Notify when someone @mentions you" value={false} onChange={() => {}} />
                <Toggle label="Email digests" desc="Weekly summary of activity" value={false} onChange={() => {}} />
                <p className={styles.note}>Push notifications require browser permission. Click Allow if prompted.</p>
              </div>
            )}

            {/* Security */}
            {activeSection === 'security' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Security</h2>
                <SettingsItem icon="🔑" title="Change Password" desc="Update your login password" onClick={() => toast('Password change flow')} />
                <SettingsItem icon="📱" title="Active Sessions" desc="See where you're logged in" onClick={() => toast('Active sessions')} />
                <SettingsItem icon="🔐" title="Two-Factor Auth" desc="Add extra login security" onClick={() => toast('2FA coming soon!')} />
                <div className={styles.securityNote}>
                  <div className={styles.securityNoteTitle}>🔒 End-to-end encryption</div>
                  <p>Your messages are encrypted with libsodium X25519. Only you and your recipients can read them. EchoSphere has zero access to message content.</p>
                </div>
              </div>
            )}

            {/* Data */}
            {activeSection === 'data' && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>Data & Privacy</h2>
                <SettingsItem
                  icon="📦"
                  title="Export My Data"
                  desc="Download a copy of all your data (JSON)"
                  onClick={handleExportData}
                />
                <SettingsItem
                  icon="📋"
                  title="Privacy Policy"
                  desc="Read our GDPR-compliant privacy policy"
                  onClick={() => window.open('/privacy', '_blank')}
                />
                <div className={styles.divider} />
                <div className={styles.dangerZone}>
                  <h3 className={styles.dangerTitle}>Danger Zone</h3>
                  <p className={styles.dangerDesc}>Deleting your account permanently removes all your data after a 30-day grace period.</p>
                  <button className={styles.btnDanger} onClick={handleDeleteAccount}>
                    🗑 Delete My Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, desc, value, onChange }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 14px', background: 'var(--surface)', borderRadius: 10, marginBottom: 6,
    }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{desc}</div>
      </div>
      <div
        onClick={() => onChange(!value)}
        style={{
          width: 40, height: 22, borderRadius: 11,
          background: value ? 'var(--accent)' : 'var(--surface3)',
          position: 'relative', cursor: 'pointer', transition: 'background .2s', flexShrink: 0,
        }}
      >
        <div style={{
          position: 'absolute', top: 3, left: value ? 21 : 3,
          width: 16, height: 16, borderRadius: '50%', background: '#fff',
          transition: 'left .2s',
        }} />
      </div>
    </div>
  );
}

function SettingsItem({ icon, title, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
        background: 'var(--surface)', borderRadius: 10, marginBottom: 6,
        border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer',
        transition: 'background .12s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--surface)'}
    >
      <span style={{ fontSize: 18 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{title}</div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{desc}</div>
      </div>
      <span style={{ color: 'var(--text3)', fontSize: 14 }}>›</span>
    </button>
  );
}
