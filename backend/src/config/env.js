const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env first, then fill any missing vars from root .env.local (written by `neon deploy`)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env.local') });

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(
      `Missing required environment variable: ${name}. Copy backend/.env.example to backend/.env and set ${name}.`
    );
  }
  return value.trim();
}

const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cookieName: process.env.COOKIE_NAME || 'serveease_token',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  get jwtSecret() {
    return getRequiredEnv('JWT_SECRET');
  },
  get databaseUrl() {
    return getRequiredEnv('DATABASE_URL');
  },
};

module.exports = config;
