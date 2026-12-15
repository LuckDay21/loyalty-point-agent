const app = require('./app');
const prisma = require('./utils/prisma');

const PORT = Number(process.env.PORT) || 5001;

const server = app.listen(PORT, (err) => {
  if (err) {
    console.error(`Failed to bind port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`Loyalty Point Agent API running on http://localhost:${PORT}`);
  console.log(`Swagger API Docs available at http://localhost:${PORT}/api/docs`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing HTTP server and database connections...`);
  server.close(async () => {
    await prisma.$disconnect();
    if (prisma.$pool) await prisma.$pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
