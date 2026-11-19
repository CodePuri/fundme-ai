function configurationError(message) {
  return new Error(`Refusing to run write-capable integration tests: ${message}`);
}

export function assertStagingIntegrationEnvironment() {
  if (process.env.FUNDME_TEST_TARGET !== "staging") {
    throw configurationError("set FUNDME_TEST_TARGET=staging through the staging integration test command.");
  }

  const expectedHost = process.env.FUNDME_STAGING_DATABASE_HOST;
  const expectedDatabase = process.env.FUNDME_STAGING_DATABASE_NAME;
  if (!expectedHost || !expectedDatabase) {
    throw configurationError("configure the isolated staging Neon endpoint and database name.");
  }

  let url;
  let role;
  let database;
  try {
    url = new URL(process.env.DATABASE_URL ?? "");
    role = decodeURIComponent(url.username);
    database = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw configurationError("DATABASE_URL is not a valid PostgreSQL URL.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || role !== "fundme_runtime" || !url.password
    || !/^[a-z0-9-]+-pooler\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname)
    || (url.port && url.port !== "5432")
    || url.hostname !== expectedHost || database !== expectedDatabase) {
    throw configurationError("DATABASE_URL must match the isolated staging Neon endpoint and runtime login.");
  }
}
