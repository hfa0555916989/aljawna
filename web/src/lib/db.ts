import { Pool, types } from 'pg';

// date و numeric/decimal تبقى نصوصًا: المبالغ لا تمرّ على float والتواريخ لا تتأثر بالمنطقة الزمنية.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1700, (value) => value);
// bigint (count/sum) كنص أيضًا ثم نحوّله صراحةً.
types.setTypeParser(20, (value) => value);
// timestamp بلا منطقة: Laravel يكتبها بتوقيت APP_TIMEZONE (الرياض)، فنفسّرها كذلك لا كتوقيت الخادم.
types.setTypeParser(1114, (value) => new Date(`${value.replace(' ', 'T')}+03:00`));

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

export type Tx = { query: <T extends Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]> };

/** معاملة واحدة؛ تتراجع تلقائيًا عند أي استثناء. */
export async function transaction<R>(work: (tx: Tx) => Promise<R>): Promise<R> {
  const client = await pool().connect();

  try {
    await client.query('begin');
    const result = await work({
      query: async <T extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
        (await client.query(sql, params)).rows as T[],
    });
    await client.query('commit');

    return result;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** "الآن" بتوقيت الرياض كما يكتبه Laravel في أعمدة timestamp. */
export const NOW_RIYADH = "(now() at time zone 'Asia/Riyadh')";
