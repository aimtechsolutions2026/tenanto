import dotenv from 'dotenv';
import connectDB from './utils/db.js';
import app from './app.js';
import { startKeepAlive } from './utils/keepAlive.js';

// Load environment variables
dotenv.config();

const PORT = Number(process.env.PORT || 5000);

const startServer = async (): Promise<void> => {
  await connectDB();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  const keepAliveTimer = startKeepAlive();
  server.on('close', () => {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
    }
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err: unknown) => {
    console.error('Unhandled Rejection:', err);
    server.close(() => process.exit(1));
  });
};

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

startServer();