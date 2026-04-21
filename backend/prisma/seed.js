const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ 
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const hashedPassword = await bcrypt.hash('adminpassword123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@loyalty.com' },
    update: {},
    create: {
      email: 'admin@loyalty.com',
      name: 'System Admin',
      password: hashedPassword,
      role: 'ADMIN',
      points: 0,
    },
  });

  console.log({ admin });
  console.log('Seed successful: Admin user created!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
