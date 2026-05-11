import { useState } from 'react';
import { formatFileSize } from '../../utils/cloudinary';
import Avatar from '../Layout/Avatar';
import styles from './MessageBubble.module.css';

const QUICK_EMOJIS = ['❤️', '😂', '👍', '🔥', '😮', '😢'];

export default function MessageBubble({ message, isMe, onReact, onDelete, onOpenProfile }) {
  const [showActions, setShowActions] = useState(false);
  const [showReactPicker, setShowReactPicker] = useState(false);

  const deleted = !!message.deletedAt;
  const time = new Date(message.createdAt || Date.now()).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit',
  });

  const handleImageClick = () => {
    if (message.mediaUrl) window.open(message.mediaUrl, '_blank');
  };

  return (
    <div
      className={`${styles.row} ${isMe ? styles.me : styles.them} animate-in`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowReactPicker(false); }}
    >
      {!isMe && (
        <div className={styles.avatar}>
          <Avatar
            name={message.sender?.name}
            avatar={message.sender?.avatar}
            size={28}
            onClick={() => message.sender?._id && onOpenProfile(message.sender._id)}
          />
        </div>
      )}

      <div className={styles.content}>
        {/* Sender name (group) */}
        {!isMe && message.group && (
          <div className={styles.senderName}
            style={{ cursor: 'pointer' }}
            onClick={() => onOpenProfile?.(message.sender?._id)}
          >
            {message.sender?.name}
          </div>
        )}

        <div className={styles.bubbleWrap}>
          {/* Action buttons */}
          {showActions && !deleted && (
            <div className={`${styles.actions} ${isMe ? styles.actionsMe : styles.actionsThem}`}>
              <button
                className={styles.actionBtn}
                onClick={() => setShowReactPicker(v => !v)}
                title="React"
              >
                😊
              </button>
              {isMe && (
                <button
                  className={styles.actionBtn}
                  onClick={() => onDelete(true)}
                  title="Delete for everyone"
                >
                  🗑
                </button>
              )}
            </div>
          )}

          {/* Emoji quick picker */}
          {showReactPicker && (
            <div className={`${styles.emojiPicker} ${isMe ? styles.emojiMe : styles.emojiThem}`}>
              {QUICK_EMOJIS.map(e => (
                <button
                  key={e}
                  className={styles.emojiBtn}
                  onClick={() => { onReact(e); setShowReactPicker(false); }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {/* Bubble */}
          <div className={`${styles.bubble} ${isMe ? styles.bubbleMe : styles.bubbleThem} ${deleted ? styles.deleted : ''}`}>
            {deleted ? (
              <span className={styles.deletedText}>🚫 This message was deleted</span>
            ) : (
              <>
                {/* Image */}
                {message.type === 'image' && message.mediaUrl && (
                  <img
                    src={message.mediaUrl}
                    alt="sent image"
                    className={styles.msgImage}
                    onClick={handleImageClick}
                    loading="lazy"
                  />
                )}

                {/* File */}
                {message.type === 'file' && (
                  <a
                    href={message.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.fileBubble}
                  >
                    <span className={styles.fileIcon}>📄</span>
                    <div className={styles.fileInfo}>
                      <div className={styles.fileName}>{message.fileName || 'File'}</div>
                      <div className={styles.fileSize}>{formatFileSize(message.fileSize)}</div>
                    </div>
                    <span className={styles.downloadIcon}>↓</span>
                  </a>
                )}

                {/* Text */}
                {message.text && (
                  <div className={styles.text}>{message.text}</div>
                )}

                {/* Time + read */}
                <div className={styles.meta}>
                  <span className={styles.time}>{time}</span>
                  {isMe && <span className={styles.readReceipt}>✓✓</span>}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className={`${styles.reactions} ${isMe ? styles.reactionsMe : ''}`}>
            {message.reactions.map(r => (
              <button
                key={r.emoji}
                className={styles.reactionBadge}
                onClick={() => onReact(r.emoji)}
                title={`${r.users?.length} reaction(s)`}
              >
                {r.emoji} {r.users?.length > 1 ? r.users.length : ''}
              </button>
            ))}
          </div>
        )}
      </div>

      {isMe && (
        <div className={styles.avatar}>
          <Avatar
            name={message.sender?.name}
            avatar={message.sender?.avatar}
            size={28}
          />
        </div>
      )}
    </div>
  );
}
