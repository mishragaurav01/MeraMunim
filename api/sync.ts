import { getSql, jsonResponse, verifyShopCredentials } from './_lib/db.js';

interface SyncSalePayload {
  id: string;
  businessDate: string;
  amount: number;
  paymentMethod: 'Cash' | 'UPI' | 'Other';
  note?: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SyncExpensePayload {
  id: string;
  title: string;
  amount: number;
  category: string;
  paymentMethod: 'Cash' | 'UPI' | 'Other';
  expenseDate: string;
  description?: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SyncRequestBody {
  shopCode: string;
  pinHash: string;
  lastSyncedAt?: string;
  shopDetails?: {
    shopName: string;
    ownerName?: string;
    updatedAt: string;
  };
  sales?: SyncSalePayload[];
  expenses?: SyncExpensePayload[];
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as SyncRequestBody;
    if (!body.shopCode || !body.pinHash) {
      return jsonResponse({ error: 'Shop Code and PIN are required.' }, 400);
    }

    const sql = getSql();
    const auth = await verifyShopCredentials(sql, body.shopCode, body.pinHash);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    const shopCode = String(auth.shop.shop_code);

    if (body.shopDetails) {
      await sql`
        UPDATE shops
        SET shop_name = ${body.shopDetails.shopName},
            owner_name = ${body.shopDetails.ownerName || null},
            updated_at = ${body.shopDetails.updatedAt}
        WHERE shop_code = ${shopCode}
          AND updated_at <= ${body.shopDetails.updatedAt}::timestamptz
      `;
    }

    const syncedSaleIds: string[] = [];
    for (const s of body.sales ?? []) {
      await sql`
        INSERT INTO sales (id, shop_code, business_date, amount, payment_method, note, is_deleted, created_at, updated_at, server_updated_at)
        VALUES (${s.id}, ${shopCode}, ${s.businessDate}::date, ${Math.max(0, Math.round(s.amount))}, ${s.paymentMethod}, ${s.note || null}, ${Boolean(s.isDeleted)}, ${s.createdAt}::timestamptz, ${s.updatedAt}::timestamptz, NOW())
        ON CONFLICT (id) DO UPDATE SET
          business_date = EXCLUDED.business_date,
          amount = EXCLUDED.amount,
          payment_method = EXCLUDED.payment_method,
          note = EXCLUDED.note,
          is_deleted = EXCLUDED.is_deleted,
          updated_at = EXCLUDED.updated_at,
          server_updated_at = NOW()
        WHERE sales.shop_code = ${shopCode} AND sales.updated_at <= EXCLUDED.updated_at
      `;
      syncedSaleIds.push(s.id);
    }

    const syncedExpenseIds: string[] = [];
    for (const e of body.expenses ?? []) {
      await sql`
        INSERT INTO expenses (id, shop_code, title, amount, category, payment_method, expense_date, description, is_deleted, created_at, updated_at, server_updated_at)
        VALUES (${e.id}, ${shopCode}, ${e.title}, ${Math.max(0, Math.round(e.amount))}, ${e.category}, ${e.paymentMethod}, ${e.expenseDate}::date, ${e.description || null}, ${Boolean(e.isDeleted)}, ${e.createdAt}::timestamptz, ${e.updatedAt}::timestamptz, NOW())
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          amount = EXCLUDED.amount,
          category = EXCLUDED.category,
          payment_method = EXCLUDED.payment_method,
          expense_date = EXCLUDED.expense_date,
          description = EXCLUDED.description,
          is_deleted = EXCLUDED.is_deleted,
          updated_at = EXCLUDED.updated_at,
          server_updated_at = NOW()
        WHERE expenses.shop_code = ${shopCode} AND expenses.updated_at <= EXCLUDED.updated_at
      `;
      syncedExpenseIds.push(e.id);
    }

    const since = body.lastSyncedAt || '1970-01-01T00:00:00.000Z';
    const [remoteSales, remoteExpenses, serverTimeRows] = await Promise.all([
      sql`
        SELECT id, shop_code, TO_CHAR(business_date, 'YYYY-MM-DD') AS business_date,
               amount, payment_method, note, is_deleted, created_at, updated_at
        FROM sales
        WHERE shop_code = ${shopCode} AND server_updated_at > ${since}::timestamptz
      `,
      sql`
        SELECT id, shop_code, title, amount, category, payment_method,
               TO_CHAR(expense_date, 'YYYY-MM-DD') AS expense_date,
               description, is_deleted, created_at, updated_at
        FROM expenses
        WHERE shop_code = ${shopCode} AND server_updated_at > ${since}::timestamptz
      `,
      sql`SELECT NOW() AS server_time`,
    ]);

    return jsonResponse({
      syncedSaleIds,
      syncedExpenseIds,
      remoteSales,
      remoteExpenses,
      serverTime: (serverTimeRows as Record<string, unknown>[])[0]?.server_time,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed.';
    return jsonResponse({ error: message }, 500);
  }
}
