import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { debounce } from "../../utils/helpers";
import useAuthStore from "../../store/authStore";
import useChatStore from "../../store/chatStore";
import api from "../../utils/api";
import { joinChat, leaveChat } from "../../utils/socket";
import Avatar from './Avatar';
import styles from './Sidebar.module.css';

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { activeChat, setActiveChat, chats, setChats, addChat, clearUnread, isOnline } = useChatStore();

  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Search users (debounced)
  const doSearch = useCallback(
    debounce(async (q) => {
      if (!q || q.length < 2) { setSearchResults([]); setSearching(false); return; }
      try {
        const { data } = await api.get('/users/search', { params: { q } });
        setSearchResults(data.users);
      } catch { setSearchResults([]); }
      setSearching(false);
    }, 400),
    []
  );

  useEffect(() => {
    if (search) { setSearching(true); doSearch(search); }
    else { setSearchResults([]); }
  }, [search]);

  const openDirectChat = (otherUser) => {
    const ids = [user._id, otherUser._id].sort();
    const chatId = ids.join('_');
    const chat = {
      chatId,
      type: 'direct',
      participant: otherUser,
    };
    addChat({ ...chat, unread: 0 });
    if (activeChat) leaveChat(activeChat.chatId);
    joinChat(chatId);
    setActiveChat(chat);
    clearUnread(chatId);
    setSearch('');
    setSearchResults([]);
  };

  const openChat = (chat) => {
    if (activeChat) leaveChat(activeChat.chatId);
    joinChat(chat.chatId);
    setActiveChat(chat);
    clearUnread(chat.chatId);
  };

  const displayChats = search ? [] : chats.filter(c => {
    if (tab === 'direct') return c.type === 'direct';
    if (tab === 'groups') return c.type === 'group';
    return true;
  });

  return (
    <aside className={styles.sidebar}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.logo}>Echo<span>Sphere</span></div>
        <button className={styles.iconBtn} onClick={() => navigate('/settings')} title="Settings">
          ⚙
        </button>
      </div>

      {/* Search */}
      <div className={styles.searchWrap}>
        <span className={styles.searchIcon}>🔍</span>
        <input
          className={styles.searchInput}
          placeholder="Search people…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button className={styles.clearBtn} onClick={() => { setSearch(''); setSearchResults([]); }}>✕</button>
        )}
      </div>

      {/* Tabs */}
      {!search && (
        <div className={styles.tabs}>
          {['all', 'direct', 'groups'].map(t => (
            <button
              key={t}
              className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      )}

      {/* Chat list or search results */}
      <div className={styles.list}>
        {search ? (
          searching ? (
            <div className={styles.hint}>Searching…</div>
          ) : searchResults.length === 0 ? (
            <div className={styles.hint}>No users found</div>
          ) : (
            searchResults.map(u => (
              <button key={u._id} className={styles.chatItem} onClick={() => openDirectChat(u)}>
                <div className={styles.avatarWrap}>
                  <Avatar name={u.name} avatar={u.avatar} size={44} />
                  <span className={isOnline(u._id) ? styles.onlineDot : styles.offlineDot} />
                </div>
                <div className={styles.chatInfo}>
                  <div className={styles.chatName}>{u.name}</div>
                  <div className={styles.chatPreview}>@{u.username || u.email}</div>
                </div>
              </button>
            ))
          )
        ) : displayChats.length === 0 ? (
          <div className={styles.hint}>
            {tab === 'all' ? 'Search to start a conversation' : `No ${tab} chats yet`}
          </div>
        ) : (
          displayChats.map(chat => (
            <ChatItem
              key={chat.chatId}
              chat={chat}
              active={activeChat?.chatId === chat.chatId}
              isOnline={isOnline}
              onClick={() => openChat(chat)}
            />
          ))
        )}
      </div>

      {/* My profile footer */}
      <div className={styles.myProfile} onClick={() => navigate('/settings')}>
        <Avatar name={user?.name} avatar={user?.avatar} size={40} />
        <div className={styles.myInfo}>
          <div className={styles.myName}>{user?.name}</div>
          <div className={styles.myStatus}>● Active now</div>
        </div>
        <button className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); logout(); navigate('/login'); }}>
          ↪
        </button>
      </div>
    </aside>
  );
}

function ChatItem({ chat, active, isOnline, onClick }) {
  const name = chat.participant?.name || chat.group?.name || 'Unknown';
  const avatar = chat.participant?.avatar || chat.group?.avatar;
  const online = chat.type === 'direct' ? isOnline(chat.participant?._id) : false;
  const lastMsg = chat.lastMessage;
  const preview = lastMsg
    ? lastMsg.type === 'image' ? '📷 Photo'
    : lastMsg.type === 'file' ? `📎 ${lastMsg.fileName}`
    : lastMsg.text?.slice(0, 40) || ''
    : '';

  return (
    <button className={`${styles.chatItem} ${active ? styles.chatItemActive : ''}`} onClick={onClick}>
      <div className={styles.avatarWrap}>
        <Avatar name={name} avatar={avatar} size={44} />
        {chat.type === 'direct' && (
          <span className={online ? styles.onlineDot : styles.offlineDot} />
        )}
      </div>
      <div className={styles.chatInfo}>
        <div className={styles.chatName}>
          {name}
          {chat.type === 'group' && <span className={styles.groupBadge}>Group</span>}
        </div>
        <div className={styles.chatPreview}>{preview}</div>
      </div>
      <div className={styles.chatMeta}>
        {lastMsg && (
          <div className={styles.chatTime}>
            {new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
        {chat.unread > 0 && <div className={styles.badge}>{chat.unread}</div>}
      </div>
    </button>
  );
}
