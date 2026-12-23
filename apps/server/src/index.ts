import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { User } from './models/User.js';
import { initializeRealtime } from './services/realtime.service.js';
import { Organization } from './models/Organization.js';
async function bootstrap(): Promise<void> {
  await connectDatabase();

  const app = createApp();
  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGIN,
      methods: ['GET', 'POST'],
    },
  });
  initializeRealtime(io);
  io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (typeof token !== 'string' || !token.trim()) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.organizationId !== 'string' ||
      !/^[a-f\d]{24}$/i.test(decoded.sub) ||
      !/^[a-f\d]{24}$/i.test(decoded.organizationId)
    ) {
      return next(new Error('Invalid authentication token'));
    }

    const user = await User.findById(decoded.sub);

    if (
      !user ||
      !user.isActive ||
      user.organizationId.toString() !== decoded.organizationId
    ) {
      return next(new Error('Invalid user session'));
    }

    const organization = await Organization.findOne({
      _id: user.organizationId,
      status: 'active',
    }).select('_id');

    if (!organization) {
      return next(new Error('Organization is inactive'));
    }

    socket.data.userId = user._id.toString();
    socket.data.organizationId = organization._id.toString();

    next();
  } catch {
    next(new Error('Socket authentication failed'));
  }
});

io.on('connection', (socket) => {
  const room =
    `organization:${socket.data.organizationId}:user:${socket.data.userId}`;

  socket.join(room);

  socket.emit('server:welcome', {
    message: 'Connected to SupportFlow realtime server',
  });
});

  httpServer.listen(env.PORT, '127.0.0.1', () => {
    console.log(`SupportFlow API listening at http://127.0.0.1:${env.PORT}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`${signal} received. Shutting down SupportFlow...`);

    io.close();

    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error: unknown) => {
  console.error('SupportFlow startup failed:', error);
  process.exit(1);
});