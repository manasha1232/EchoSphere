import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useChatStore from '../store/chatStore';
import useSocket from '../hooks/useSocket';
import { connectSocket } from '../utils/socket';

import Sidebar from '../components/Layout/Sidebar';
import ChatWindow from '../components/Chat/ChatWindow';
import EmptyState from '../components/Chat/EmptyState';
import ProfilePanel from '../components/Profile/ProfilePanel';
import styles from './ChatPage.module.css';

export default function ChatPage() {
  const { token } = useAuthStore();
  const { activeChat } = useChatStore();
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileUserId, setProfileUserId] = useState(null);

  // Register all socket event listeners
  useSocket();

  useEffect(() => {
    if (token) connectSocket(token);
  }, [token]);

  const openProfile = (userId) => {
    setProfileUserId(userId);
    setProfileOpen(true);
  };

  return (
    <div className={styles.layout}>
      <Sidebar />

      <main className={styles.main}>
        {activeChat ? (
          <ChatWindow onOpenProfile={openProfile} />
        ) : (
          <EmptyState />
        )}
      </main>

      {profileOpen && (
        <ProfilePanel
          userId={profileUserId}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
}
