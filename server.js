import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { init } from './src/config/socket.js';

const PORT = process.env.PORT ?? 3000;
const server = http.createServer(app);

init(server);

server.listen(PORT, () => {
  console.log(`■ Server running → http://localhost:${PORT}`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));