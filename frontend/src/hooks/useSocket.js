import { useEffect } from 'react';
import { getSocket } from '../utils/socket';
import useChatStore from '../store/chatStore';
import toast from 'react-hot-toast';

export default function useSocket() {
  const {
    receiveMessage,
    setUserOnline,
    setUserOffline,
    setTyping,
    updateReaction,
    markMessageDeleted,
    activeChat,
  } = useChatStore();

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // ── MESSAGES ─────────────────────────────────────
    socket.on('message:receive', (message) => {
      receiveMessage(message);
    });

    socket.on('message:reaction', ({ messageId, reactions, chatId }) => {
      updateReaction(messageId, chatId, reactions);
    });

    socket.on('message:deleted', ({ messageId, chatId }) => {
      markMessageDeleted(messageId, chatId);
    });

    // ── PRESENCE ──────────────────────────────────────
    socket.on('user:online', ({ userId }) => {
      setUserOnline(userId);
    });

    socket.on('user:offline', ({ userId }) => {
      setUserOffline(userId);
    });

    // ── TYPING ────────────────────────────────────────
    socket.on('typing:start', ({ chatId, userId }) => {
      setTyping(chatId, userId, true);
    });

    socket.on('typing:stop', ({ chatId, userId }) => {
      setTyping(chatId, userId, false);
    });

    // ── NOTIFICATIONS ─────────────────────────────────
    socket.on('notification:message', ({ chatId, message }) => {
      // Only show toast if not currently in that chat
      if (activeChat?.chatId !== chatId) {
        const senderName = message.sender?.name || 'Someone';
        const preview = message.type === 'text'
          ? message.text?.slice(0, 50)
          : message.type === 'image' ? '📷 Photo'
          : message.type === 'file' ? `📎 ${message.fileName}`
          : '💬 New message';
        toast(`${senderName}: ${preview}`, { icon: '💬' });
      }
    });

    return () => {
      socket.off('message:receive');
      socket.off('message:reaction');
      socket.off('message:deleted');
      socket.off('user:online');
      socket.off('user:offline');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('notification:message');
    };
  }, [activeChat]);
}
