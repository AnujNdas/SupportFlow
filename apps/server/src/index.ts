import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const app = express();
const httpServer = createServer(app);
const port = Number(process.env.PORT ?? 5000);
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173';

app.use(cors({ origin: clientOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'supportflow-api',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

const io = new Server(httpServer, {
  cors: { origin: clientOrigin, methods: ['GET', 'POST'] },
});

io.on('connection', (socket) => {
  socket.emit('server:welcome', { message: 'Connected to SupportFlow realtime server' });
});

httpServer.listen(port, '127.0.0.1', () => {
  console.log(`SupportFlow API listening at http://127.0.0.1:${port}`);
});
