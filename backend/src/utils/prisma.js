const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
require('dotenv').config();

/**
 * Builds a pg.Pool config that cleanly supports both:
 *  - Cloud PostgreSQL (Supabase/Neon/RDS) where sslmode=require can trigger
 *    strict verify-full / self-signed chain errors in pg v8.20+
 *  - Local Docker PostgreSQL (localhost / 127.0.0.1 / sslmode=disable)
 */
function buildPoolConfig(rawUrl) {
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const parsed = new URL(rawUrl);
  const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
  const isLocalHost = ['localhost', '127.0.0.1', '::1', 'postgres', 'db'].includes(parsed.hostname);

  // Strip sslmode so pg's connection-string parser does not override our ssl object
  parsed.searchParams.delete('sslmode');

  const disableSsl = sslMode === 'disable' || (isLocalHost && sslMode !== 'require');

  return {
    connectionString: parsed.toString(),
    ssl: disableSsl ? false : { rejectUnauthorized: false },
  };
}

function createPrismaClient() {
  const pool = new Pool(buildPoolConfig(process.env.DATABASE_URL));
  const adapter = new PrismaPg(pool);
  return { prisma: new PrismaClient({ adapter }), pool };
}

let prisma;
let pool;

if (process.env.NODE_ENV === 'production') {
  ({ prisma, pool } = createPrismaClient());
} else {
  if (!global.__prismaClient) {
    const created = createPrismaClient();
    global.__prismaClient = created.prisma;
    global.__pgPool = created.pool;
  }
  prisma = global.__prismaClient;
  pool = global.__pgPool;
}

prisma.$pool = pool;
prisma.buildPoolConfig = buildPoolConfig;

module.exports = prisma;
