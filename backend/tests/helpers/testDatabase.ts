
export function assertTestDatabaseName(name: string): void {
  if (name !== 'event_booking_test') {
    throw new Error(
      'Refusing to run tests: connected database must be event_booking_test',
    );
  }
}

export function assertTestDatabaseUrl(
  connectionString: string | undefined,
): string {
  if (!connectionString) {
    throw new Error('DATABASE_URL is missing from .env.test');
  }

  let databaseName: string;

  try {
    databaseName = decodeURIComponent(
      new URL(connectionString).pathname.slice(1),
    );
  } catch {
    throw new Error('DATABASE_URL is not a valid connection URL');
  }

  assertTestDatabaseName(databaseName);

  return connectionString;
}
