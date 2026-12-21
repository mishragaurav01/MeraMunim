import { getSql, jsonResponse } from '../_lib/db.js';

interface CreateShopBody {
  id: string;
  shopCode: string;
  pinHash: string;
  shopName: string;
  ownerName?: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as CreateShopBody;
    const shopCode = body.shopCode?.trim().toUpperCase();
    const shopName = body.shopName?.trim();

    if (!body.id || !shopCode || !body.pinHash || !shopName) {
      return jsonResponse({ error: 'Missing required shop details.' }, 400);
    }

    const sql = getSql();
    await sql`
      INSERT INTO shops (id, shop_code, pin_hash, shop_name, owner_name, currency)
      VALUES (${body.id}, ${shopCode}, ${body.pinHash}, ${shopName}, ${body.ownerName?.trim() || null}, 'INR')
      ON CONFLICT (shop_code) DO NOTHING
    `;

    return jsonResponse({ ok: true, shopCode }, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create shop on server.';
    return jsonResponse({ error: message }, 500);
  }
}
