import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/tenanto',
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },
  cors: {
    origins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    credentials: true,
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  keepAlive: {
    enabled:
      process.env.KEEP_ALIVE_ENABLED !== 'false' &&
      (process.env.KEEP_ALIVE_ENABLED === 'true' || (process.env.NODE_ENV || 'development') === 'production'),
    url: process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '',
    intervalMinutes: Number.parseInt(process.env.KEEP_ALIVE_INTERVAL_MINUTES || '14', 10) || 14,
  },
};