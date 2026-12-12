import { Pool, types } from 'pg';

// date و numeric/decimal تبقى نصوصًا: المبالغ لا تمرّ على float والتواريخ لا تتأثر بالمنطقة الزمنية.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1700, (value) => value);
// bigint (count/sum) كنص أيضًا ثم نحوّله صراحةً.
types.setTypeParser(20, (value) => value);

declare global {
  // eslint-disable-next-line no-var
  var __ajawnaPool: Pool | undefined;
}

export function pool(): Pool {
  if (!globalThis.__ajawnaPool) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL غير مضبوط.');
    }

    globalThis.__ajawnaPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
  }

  return globalThis.__ajawnaPool;
}

export async function query<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool().query(sql, params);

  return result.rows as T[];
}
