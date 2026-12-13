
import { afterAll, beforeEach } from 'vitest';
import { assertTestDatabaseName, assertTestDatabaseUrl } from './helpers/testDatabase';

// Verify the URL before creating the Prisma client.
assertTestDatabaseUrl(process.env.DATABASE_URL);

// Import Prisma only after the database URL has been checked.
const { prisma } = await import('../src/lib/prisma');

async function getConnectedDatabaseName(): Promise<string> {
  const [row] = await prisma.$queryRaw<
    { current_database: string }[]
  >`SELECT current_database()`;

  return row.current_database;
}

beforeEach(async () => {
  // Verify the actual PostgreSQL connection before deleting anything.
  const databaseName = await getConnectedDatabaseName();
  assertTestDatabaseName(databaseName);

  // Clear users and events before every test.
  await prisma.$executeRaw`TRUNCATE TABLE events, users RESTART IDENTITY CASCADE`;
});

afterAll(async () => {
  await prisma.$disconnect();
});
