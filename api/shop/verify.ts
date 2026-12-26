import { getSql, jsonResponse, verifyShopCredentials } from '../_lib/db.js';

interface VerifyBody {
  shopCode: string;
  pinHash: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as VerifyBody;
    if (!body.shopCode || !body.pinHash) {
      return jsonResponse({ error: 'Shop Code and PIN are required.' }, 400);
    }

    const sql = getSql();
    const auth = await verifyShopCredentials(sql, body.shopCode, body.pinHash);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    const shopCode = String(auth.shop.shop_code);

    const [sales, expenses, customers, udhaarEntries, serverTimeRows] = await Promise.all([
      sql`
        SELECT id, shop_code, TO_CHAR(business_date, 'YYYY-MM-DD') AS business_date,
               amount, payment_method, note, is_deleted, created_at, updated_at
        FROM sales
        WHERE shop_code = ${shopCode}
      `,
      sql`
        SELECT id, shop_code, title, amount, category, payment_method,
               TO_CHAR(expense_date, 'YYYY-MM-DD') AS expense_date,
               description, is_deleted, created_at, updated_at
        FROM expenses
        WHERE shop_code = ${shopCode}
      `,
      sql`
        SELECT id, shop_code, name, phone, is_deleted, created_at, updated_at
        FROM customers
        WHERE shop_code = ${shopCode}
      `,
      sql`
        SELECT id, shop_code, customer_id, type, amount,
               TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date,
               note, is_deleted, created_at, updated_at
        FROM udhaar_entries
        WHERE shop_code = ${shopCode}
      `,
      sql`SELECT NOW() AS server_time`,
    ]);

    return jsonResponse({
      shop: {
        id: auth.shop.id,
        shopCode,
        shopName: auth.shop.shop_name,
        ownerName: auth.shop.owner_name ?? undefined,
        currency: auth.shop.currency,
        createdAt: auth.shop.created_at,
        updatedAt: auth.shop.updated_at,
      },
      sales,
      expenses,
      customers,
      udhaarEntries,
      serverTime: (serverTimeRows as Record<string, unknown>[])[0]?.server_time,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to restore shop.';
    return jsonResponse({ error: message }, 500);
  }
}
