import cookie from 'cookie';
import AuthService from '../services/AuthService.js';

export default (socket, next) => {
  try {
    const cookies = cookie.parse(socket.handshake.headers.cookie ?? '');
    if (!cookies.token) return next(new Error('No auth token'));

    socket.user = AuthService.verifyToken(cookies.token);
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
};