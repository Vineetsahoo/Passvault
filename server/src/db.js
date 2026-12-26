import pg from 'pg';

let pool;
const getPool = () => (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 }));

export const query = async (text, params) => (await getPool().query(text, params)).rows;
export const one = async (text, params) => (await query(text, params))[0];

/** Run fn inside a transaction. fn receives a query function bound to it. */
export async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const result = await fn(async (text, params) => (await client.query(text, params)).rows);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

export const close = () => pool?.end();
