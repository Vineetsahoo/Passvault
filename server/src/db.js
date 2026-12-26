import pg from 'pg';

let pool;
function getPool() {
  if (pool) return pool;
  pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10_000, // The database sleeps when idle and needs a moment to wake.
    idleTimeoutMillis: 20_000,
    query_timeout: 15_000,
    keepAlive: true,
  });
  // Without this listener, the database closing an idle connection would crash the whole process.
  pool.on('error', (error) => console.error('Idle database connection closed:', error.message));
  return pool;
}

/* Errors raised before a statement could have run, so trying again can't repeat a write. */
const NEVER_RAN = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', '57P03', '53300', '08001', '08004']);
const neverRan = (error) => NEVER_RAN.has(error.code) || /timeout exceeded when trying to connect/i.test(error.message ?? '');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect() {
  for (let attempt = 0; ; attempt++) {
    try { return await getPool().connect(); } catch (error) {
      if (attempt === 3 || !neverRan(error)) throw error;
      await wait(150 * 3 ** attempt);
    }
  }
}

export async function query(text, params) {
  const client = await connect();
  let failure;
  try { return (await client.query(text, params)).rows; } catch (error) { failure = error; throw error; } finally { client.release(broken(failure)); }
}
/** A connection that failed below the SQL level is thrown away, not handed to the next request. */
const broken = (error) => Boolean(error) && !/^[0-9A-Z]{5}$/.test(error.code ?? '');

export const one = async (text, params) => (await query(text, params))[0];

/** Run fn inside a transaction. fn receives a query function bound to it. */
export async function transaction(fn) {
  const client = await connect();
  let failure;
  try {
    await client.query('begin');
    const result = await fn(async (text, params) => (await client.query(text, params)).rows);
    await client.query('commit');
    return result;
  } catch (error) {
    failure = error;
    // If the connection itself died, the rollback fails too. The first error is the one worth reporting.
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release(broken(failure) && !failure.getResponse);
  }
}

export const close = () => pool?.end();
