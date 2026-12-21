const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates an easy-to-read, non-ambiguous Shop Code like SL-7K9P-42M.
 */
export function generateShopCode(): string {
  const randomChars = (len: number): string => {
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
  };
  return `SL-${randomChars(4)}-${randomChars(3)}`;
}

/**
 * Computes a salted SHA-256 hex digest of the 4-digit PIN scoped to shopCode.
 */
export async function hashPin(pin: string, shopCode: string): Promise<string> {
  const normalizedCode = shopCode.trim().toUpperCase();
  const data = new TextEncoder().encode(`shoplens:${normalizedCode}:${pin.trim()}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizeShopCode(code: string): string {
  return code.trim().toUpperCase();
}
