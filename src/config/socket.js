import { Server } from 'socket.io';
import socketAuth from '../middleware/socketAuth.js';
import registerEvents from '../sockets/index.js';

let io;

export function init(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL ?? 'http://localhost:3000',
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on('connection', socket => {
    console.log(`■ ${socket.user.username} connected [${socket.id}]`);
    registerEvents(io, socket);
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error('Socket.IO not initialised yet');
  return io;
}