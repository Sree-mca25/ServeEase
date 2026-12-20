let clientInstance = null;

/**
 * Normalizes Neon PostgreSQL connection strings for Prisma 5.22 compatibility:
 * - Removes `channel_binding=require` which breaks Prisma's Rust engine on Neon.
 * - Ensures generous connect/pool timeouts for remote cloud wakeups.
 */
function normalizeDatabaseUrl(rawUrl) {
  if (!rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'postgresql:' || parsed.protocol === 'postgres:') {
      parsed.searchParams.delete('channel_binding');
      if (parsed.hostname.endsWith('.neon.tech')) {
        if (!parsed.searchParams.has('sslmode')) parsed.searchParams.set('sslmode', 'require');
        if (!parsed.searchParams.has('connect_timeout')) parsed.searchParams.set('connect_timeout', '30');
        if (!parsed.searchParams.has('pool_timeout')) parsed.searchParams.set('pool_timeout', '30');
      }
      return parsed.toString();
    }
  } catch {
    // leave non-URL values untouched
  }
  return rawUrl;
}

function getClient() {
  if (!clientInstance) {
    // Lazy require so tests can inject a mock before @prisma/client initializes
    const { PrismaClient } = require('@prisma/client');
    const dbUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
    clientInstance = new PrismaClient({
      ...(dbUrl ? { datasources: { db: { url: dbUrl } } } : {}),
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return clientInstance;
}

const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const active = getClient();
      const value = active[prop];
      return typeof value === 'function' ? value.bind(active) : value;
    },
  }
);

function setPrismaForTesting(mockClient) {
  clientInstance = mockClient;
}

module.exports = { prisma, setPrismaForTesting, normalizeDatabaseUrl };
