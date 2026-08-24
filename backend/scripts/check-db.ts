import { config } from 'dotenv'; config();
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const tables = await prisma.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public'`;
  console.log('TABLES:', JSON.stringify(tables));
  console.log('USERS:', await prisma.user.count());
}
main().finally(() => prisma.$disconnect());
