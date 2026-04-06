export default (_io, socket) => {
    const timers = {};
  
    const broadcast = (conversationId, isTyping) =>
      socket.to(conversationId).emit('typing:update', {
        userId: socket.user.userId,
        username: socket.user.username,
        isTyping,
        conversationId,
      });
  
    socket.on('typing:start', ({ conversationId }) => {
      broadcast(conversationId, true);
      clearTimeout(timers[conversationId]);
      timers[conversationId] = setTimeout(
        () => broadcast(conversationId, false),
        3000
      );
    });
  
    socket.on('typing:stop', ({ conversationId }) => {
      clearTimeout(timers[conversationId]);
      broadcast(conversationId, false);
    });
  };