import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const KNOWN_INSECURE_SECRETS = new Set([
  'supersecretjwtkey_foodorder_2026_secure',
  'change-me',
  'replace-with-strong-random-32-char-secret',
  'secret'
]);

function resolveJwtSecret() {
  const envSecret = (process.env.JWT_SECRET || '').trim();

  if (isProduction) {
    if (!envSecret || envSecret.length < 32 || KNOWN_INSECURE_SECRETS.has(envSecret)) {
      throw new Error(
        'FATAL: JWT_SECRET is missing, insecure, or shorter than 32 characters in production. ' +
        'Set a strong random JWT_SECRET environment variable (e.g. `openssl rand -hex 32`) before starting the server.'
      );
    }
    return envSecret;
  }

  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (nodeEnv !== 'test') {
    console.warn(
      '⚠️  JWT_SECRET is not configured in .env. Using an ephemeral random secret for this local process; ' +
      'tokens will invalidate on server restart.'
    );
  }
  return crypto.randomBytes(32).toString('hex');
}

function resolveCorsOrigins() {
  const raw = process.env.CORS_ORIGINS || process.env.CLIENT_URL || '';
  const configured = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (isProduction) {
    return configured;
  }

  const devDefaults = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  return Array.from(new Set([...configured, ...devDefaults]));
}

export const config = {
  port: Number(process.env.PORT) || 5050,
  nodeEnv,
  isProduction,
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: resolveCorsOrigins(),
  enableDemoAuth: !isProduction && (process.env.ENABLE_DEMO_AUTH === 'true' || nodeEnv === 'test'),
  platformCommissionRate: 0.15,
  deliveryFeeBase: 29,
  taxRate: 0.05
};
