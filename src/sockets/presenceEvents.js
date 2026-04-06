import PresenceService from '../services/PresenceService.js';
import UserModel from '../models/User.js';

export default (io, socket) => {
  const { userId, username } = socket.user;

  PresenceService.add(userId, socket.id);
  UserModel.updateOnlineStatus(userId, true);
  io.emit('user:online', { userId, username });
  socket.emit('users:online:list', PresenceService.getAllOnline());

  socket.on('disconnect', async () => {
    PresenceService.remove(userId, socket.id);
    if (!PresenceService.isOnline(userId)) {
      const lastSeen = new Date();
      await UserModel.setLastSeen(userId, lastSeen);
      io.emit('user:offline', { userId, lastSeen });
    }
  });
};