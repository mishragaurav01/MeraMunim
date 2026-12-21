import { neon } from '@neondatabase/serverless';

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  return neon(url);
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function verifyShopCredentials(
  sql: ReturnType<typeof neon>,
  shopCode: string,
  pinHash: string,
): Promise<{ ok: true; shop: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const normalizedCode = shopCode.trim().toUpperCase();
  const rows = (await sql`
    SELECT id, shop_code, pin_hash, shop_name, owner_name, currency, failed_attempts, locked_until, created_at, updated_at
    FROM shops
    WHERE shop_code = ${normalizedCode}
    LIMIT 1
  `) as Record<string, unknown>[];

  if (rows.length === 0) {
    return { ok: false, status: 404, error: 'Shop Code not found. Please check and try again.' };
  }

  const shop = rows[0];
  if (shop.locked_until && new Date(String(shop.locked_until)) > new Date()) {
    return {
      ok: false,
      status: 429,
      error: 'Too many wrong PIN attempts. Please try again in 15 minutes.',
    };
  }

  if (shop.pin_hash !== pinHash) {
    const nextAttempts = Number(shop.failed_attempts ?? 0) + 1;
    const lockUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await sql`
      UPDATE shops
      SET failed_attempts = ${nextAttempts}, locked_until = ${lockUntil}
      WHERE shop_code = ${normalizedCode}
    `;
    return { ok: false, status: 401, error: 'Incorrect 4-digit PIN. Please try again.' };
  }

  if (Number(shop.failed_attempts ?? 0) > 0 || shop.locked_until) {
    await sql`
      UPDATE shops
      SET failed_attempts = 0, locked_until = NULL
      WHERE shop_code = ${normalizedCode}
    `;
  }

  return { ok: true, shop };
}
