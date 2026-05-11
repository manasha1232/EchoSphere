import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import useChatStore from '../../store/chatStore';
import {
  sendSocketMessage, emitTypingStart, emitTypingStop,
  emitReaction, emitDeleteMessage, markMessagesRead,
} from '../../utils/socket';
import { uploadToCloudinary, formatFileSize, isImageFile } from '../../utils/cloudinary';
import Avatar from '../Layout/Avatar';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import styles from './ChatWindow.module.css';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export default function ChatWindow({ onOpenProfile }) {
  const { user } = useAuthStore();
  const { activeChat, messages, typingUsers, loadMessages, isOnline } = useChatStore();

  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  const chatId = activeChat?.chatId;
  const chatMessages = messages[chatId] || [];
  const typingSet = typingUsers[chatId] || new Set();
  const isTyping = typingSet.size > 0;

  const participant = activeChat?.participant;
  const participantOnline = participant ? isOnline(participant._id) : false;

  // Load messages when chat changes
  useEffect(() => {
    if (!chatId) return;
    setText('');
    setHasMore(false);
    setCursor(null);
    loadMessages(chatId).then(({ hasMore: hm, nextCursor: nc }) => {
      setHasMore(hm);
      setCursor(nc);
    });
  }, [chatId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    // Mark messages read
    const unread = chatMessages
      .filter(m => m.sender?._id !== user._id && !m.readBy?.includes(user._id))
      .map(m => m._id);
    if (unread.length) markMessagesRead(chatId, unread);
  }, [chatMessages]);

  // Load older messages on scroll to top
  const handleScroll = useCallback(async () => {
    const container = messagesContainerRef.current;
    if (!container || loadingOlder || !hasMore) return;
    if (container.scrollTop < 80) {
      setLoadingOlder(true);
      const { hasMore: hm, nextCursor: nc } = await loadMessages(chatId, cursor);
      setHasMore(hm);
      setCursor(nc);
      setLoadingOlder(false);
    }
  }, [loadingOlder, hasMore, cursor, chatId]);

  // Typing handlers
  const handleTyping = (val) => {
    setText(val);
    emitTypingStart(chatId);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => emitTypingStop(chatId), 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Send text message
  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || !chatId) return;
    emitTypingStop(chatId);
    clearTimeout(typingTimerRef.current);

    sendSocketMessage({ chatId, type: 'text', text: trimmed }, (ack) => {
      if (!ack?.ok) toast.error('Message failed to send');
    });

    setText('');
    textareaRef.current?.focus();
  };

  // File / image upload
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) return toast.error('File too large (max 25 MB)');

    setUploading(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadToCloudinary(file, 'file', setUploadProgress);
      const type = isImageFile(file.type) ? 'image' : 'file';

      sendSocketMessage({
        chatId,
        type,
        mediaUrl: uploaded.url,
        mediaPublicId: uploaded.publicId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      }, (ack) => {
        if (!ack?.ok) toast.error('Failed to send file');
      });

      toast.success(type === 'image' ? 'Photo sent!' : 'File sent!');
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const title = participant?.name || activeChat?.group?.name || 'Chat';
  const subtitle = participant
    ? participantOnline ? '● Online now' : 'Last seen recently'
    : `${activeChat?.group?.members?.length || 0} members`;

  return (
    <div className={styles.window}>
      {/* Top bar */}
      <div className={styles.topbar}>
        <Avatar
          name={title}
          avatar={participant?.avatar || activeChat?.group?.avatar}
          size={38}
          onClick={() => participant && onOpenProfile(participant._id)}
        />
        <div className={styles.topbarInfo}>
          <div
            className={styles.topbarName}
            onClick={() => participant && onOpenProfile(participant._id)}
            style={{ cursor: participant ? 'pointer' : 'default' }}
          >
            {title}
          </div>
          <div className={`${styles.topbarStatus} ${participantOnline ? styles.online : ''}`}>
            {subtitle}
          </div>
        </div>
        <div className={styles.topbarActions}>
          <button
            className={styles.actionBtn}
            onClick={() => participant && onOpenProfile(participant._id)}
            title="View profile"
          >
            👤
          </button>
          <button className={styles.actionBtn} onClick={() => toast('Calls coming soon!')} title="Call">
            📞
          </button>
        </div>
      </div>

      {/* E2E banner */}
      <div className={styles.e2eBanner}>
        🔒 Messages are end-to-end encrypted
      </div>

      {/* Messages */}
      <div className={styles.messages} ref={messagesContainerRef} onScroll={handleScroll}>
        {loadingOlder && <div className={styles.loadingOlder}>Loading older messages…</div>}

        {chatMessages.map((msg, i) => {
          const prevMsg = chatMessages[i - 1];
          const showDate = !prevMsg ||
            new Date(msg.createdAt).toDateString() !== new Date(prevMsg.createdAt).toDateString();
          return (
            <div key={msg._id || i}>
              {showDate && (
                <div className={styles.dateDivider}>
                  {new Date(msg.createdAt).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
                </div>
              )}
              <MessageBubble
                message={msg}
                isMe={msg.sender?._id === user._id}
                onReact={(emoji) => emitReaction(msg._id, emoji, chatId)}
                onDelete={(forEveryone) => emitDeleteMessage(msg._id, chatId, forEveryone)}
                onOpenProfile={onOpenProfile}
              />
            </div>
          );
        })}

        {isTyping && <TypingIndicator chatId={chatId} />}
        <div ref={messagesEndRef} />
      </div>

      {/* Upload progress */}
      {uploading && (
        <div className={styles.uploadBar}>
          <div className={styles.uploadProgress} style={{ width: `${uploadProgress}%` }} />
          <span className={styles.uploadLabel}>Uploading… {uploadProgress}%</span>
        </div>
      )}

      {/* Input area */}
      <div className={styles.inputArea}>
        <label className={styles.attachBtn} title="Attach file">
          📎
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            accept="image/*,video/*,.pdf,.doc,.docx,.zip,.txt"
            onChange={handleFileSelect}
            disabled={uploading}
          />
        </label>

        <textarea
          ref={textareaRef}
          className={styles.input}
          placeholder="Type a message…"
          value={text}
          onChange={e => handleTyping(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          style={{ height: 'auto' }}
          onInput={e => {
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
          }}
          disabled={uploading}
        />

        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={!text.trim() || uploading}
          title="Send message"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
