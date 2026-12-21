import { readFileSync } from 'node:fs';
import { Pool } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const pool = new Pool({ connectionString: url });
const schema = readFileSync(new URL('./neon-schema.sql', import.meta.url), 'utf8');

try {
  await pool.query(schema);
  const { rows } = await pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
  );
  console.log('Neon tables ready:', rows.map((r) => r.tablename).join(', '));
} finally {
  await pool.end();
}
