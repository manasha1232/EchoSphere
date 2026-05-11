import { create } from 'zustand';
import api from '../utils/api';

const useChatStore = create((set, get) => ({
  chats: [],           // [{ chatId, user/group, lastMessage, unread }]
  activeChat: null,    // { chatId, type:'direct'|'group', participant }
  messages: {},        // { [chatId]: Message[] }
  typingUsers: {},     // { [chatId]: Set<userId> }
  onlineUsers: new Set(),
  loading: false,

  // ── ONLINE STATUS ────────────────────────────────────
  setUserOnline: (userId) => {
    const s = new Set(get().onlineUsers);
    s.add(userId);
    set({ onlineUsers: s });
  },
  setUserOffline: (userId) => {
    const s = new Set(get().onlineUsers);
    s.delete(userId);
    set({ onlineUsers: s });
  },
  isOnline: (userId) => get().onlineUsers.has(userId),

  // ── TYPING ───────────────────────────────────────────
  setTyping: (chatId, userId, isTyping) => {
    const t = { ...get().typingUsers };
    if (!t[chatId]) t[chatId] = new Set();
    else t[chatId] = new Set(t[chatId]);
    if (isTyping) t[chatId].add(userId);
    else t[chatId].delete(userId);
    set({ typingUsers: t });
  },

  // ── ACTIVE CHAT ──────────────────────────────────────
  setActiveChat: (chat) => set({ activeChat: chat }),

  // ── LOAD MESSAGES ────────────────────────────────────
  loadMessages: async (chatId, cursor = null) => {
    const params = cursor ? { cursor, limit: 40 } : { limit: 40 };
    const res = await api.get(`/messages/${chatId}`, { params });
    const { messages, hasMore, nextCursor } = res.data;

    set((state) => ({
      messages: {
        ...state.messages,
        [chatId]: cursor
          ? [...messages, ...(state.messages[chatId] || [])]
          : messages,
      },
    }));

    return { hasMore, nextCursor };
  },

  // ── RECEIVE MESSAGE ───────────────────────────────────
  receiveMessage: (message) => {
    const { chatId } = message;
    set((state) => {
      const existing = state.messages[chatId] || [];
      // Avoid duplicates
      if (existing.some(m => m._id === message._id)) return {};
      return {
        messages: {
          ...state.messages,
          [chatId]: [...existing, message],
        },
      };
    });
    // Update chat list preview
    get().updateChatPreview(chatId, message);
  },

  // ── UPDATE CHAT PREVIEW ───────────────────────────────
  updateChatPreview: (chatId, message) => {
    set((state) => {
      const chats = [...state.chats];
      const idx = chats.findIndex(c => c.chatId === chatId);
      const isActive = state.activeChat?.chatId === chatId;

      if (idx > -1) {
        chats[idx] = {
          ...chats[idx],
          lastMessage: message,
          unread: isActive ? 0 : (chats[idx].unread || 0) + 1,
        };
        // Move to top
        const [chat] = chats.splice(idx, 1);
        return { chats: [chat, ...chats] };
      }
      return {};
    });
  },

  // ── UPDATE REACTION ───────────────────────────────────
  updateReaction: (messageId, chatId, reactions) => {
    set((state) => {
      const msgs = state.messages[chatId] || [];
      return {
        messages: {
          ...state.messages,
          [chatId]: msgs.map(m => m._id === messageId ? { ...m, reactions } : m),
        },
      };
    });
  },

  // ── DELETE MESSAGE ────────────────────────────────────
  markMessageDeleted: (messageId, chatId) => {
    set((state) => {
      const msgs = state.messages[chatId] || [];
      return {
        messages: {
          ...state.messages,
          [chatId]: msgs.map(m =>
            m._id === messageId
              ? { ...m, text: 'This message was deleted', mediaUrl: null, deletedAt: new Date() }
              : m
          ),
        },
      };
    });
  },

  // ── CLEAR UNREAD ─────────────────────────────────────
  clearUnread: (chatId) => {
    set((state) => ({
      chats: state.chats.map(c => c.chatId === chatId ? { ...c, unread: 0 } : c),
    }));
  },

  // ── SET CHATS ─────────────────────────────────────────
  setChats: (chats) => set({ chats }),

  addChat: (chat) => {
    set((state) => {
      const exists = state.chats.some(c => c.chatId === chat.chatId);
      if (exists) return {};
      return { chats: [chat, ...state.chats] };
    });
  },
}));

export default useChatStore;
