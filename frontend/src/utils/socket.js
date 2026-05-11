import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  return socket;
}

export function connectSocket(token) {
  if (socket?.connected) return socket;

  socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => console.log('[Socket] Connected', socket.id));
  socket.on('disconnect', (reason) => console.log('[Socket] Disconnected:', reason));
  socket.on('connect_error', (err) => console.error('[Socket] Error:', err.message));

  // Heartbeat every 20s to maintain Redis presence TTL
  const heartbeat = setInterval(() => {
    if (socket?.connected) socket.emit('heartbeat');
  }, 20000);

  socket.on('disconnect', () => clearInterval(heartbeat));

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinChat(chatId) {
  socket?.emit('chat:join', { chatId });
}

export function leaveChat(chatId) {
  socket?.emit('chat:leave', { chatId });
}

export function sendSocketMessage(data, callback) {
  socket?.emit('message:send', data, callback);
}

export function emitTypingStart(chatId) {
  socket?.emit('typing:start', { chatId });
}

export function emitTypingStop(chatId) {
  socket?.emit('typing:stop', { chatId });
}

export function emitReaction(messageId, emoji, chatId) {
  socket?.emit('message:react', { messageId, emoji, chatId });
}

export function emitDeleteMessage(messageId, chatId, forEveryone = false) {
  socket?.emit('message:delete', { messageId, chatId, forEveryone });
}

export function markMessagesRead(chatId, messageIds) {
  socket?.emit('message:read', { chatId, messageIds });
}
