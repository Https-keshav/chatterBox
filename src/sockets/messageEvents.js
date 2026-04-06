import MessageModel from '../models/Message.js';
import ConversationModel from '../models/Conversation.js';

export default (io, socket) => {
  socket.on('conversation:join', async ({ conversationId }) => {
    const allowed = await ConversationModel.isParticipant(
      conversationId,
      socket.user.userId
    );
    if (!allowed) return socket.emit('error', { message: 'Not a participant' });

    socket.join(conversationId);
    await ConversationModel.updateLastRead(conversationId, socket.user.userId);
  });

  socket.on('conversation:leave', ({ conversationId }) => {
    socket.leave(conversationId);
  });

  socket.on('message:send', async ({ conversationId, content }) => {
    try {
      if (!content?.trim()) return;

      const allowed = await ConversationModel.isParticipant(
        conversationId,
        socket.user.userId
      );
      if (!allowed) return socket.emit('error', { message: 'Not a participant' });

      const message = await MessageModel.create({
        conversationId,
        senderId: socket.user.userId,
        content: content.trim(),
      });

      io.to(conversationId).emit('message:new', {
        ...message,
        sender_username: socket.user.username,
        conversationId,
      });

      socket.emit('message:delivered', { messageId: message.id });
    } catch (err) {
      console.error('message:send error:', err);
      socket.emit('error', { message: 'Failed to send' });
    }
  });

  socket.on('message:read', async ({ messageId, conversationId }) => {
    try {
      const receipt = await MessageModel.markRead(messageId, socket.user.userId);
      if (receipt) {
        io.to(conversationId).emit('read:ack', {
          messageId,
          userId: socket.user.userId,
          readAt: receipt.read_at,
        });
      }
    } catch {
      /* non-critical */
    }
  });
};