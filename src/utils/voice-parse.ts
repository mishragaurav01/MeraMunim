import type { UdhaarEntryType } from '../db/schema';

export interface ParsedVoiceUdhaar {
  name?: string;
  amount?: number;
  type?: UdhaarEntryType;
}

const FILLER_WORDS = new Set([
  'का',
  'की',
  'के',
  'को',
  'ने',
  'से',
  'में',
  'पर',
  'जी',
  'भाई',
  'रुपये',
  'रुपए',
  'रु',
  'उधार',
  'दिया',
  'दिए',
  'मिला',
  'मिले',
  'जमा',
  'पेमेंट',
  'ka',
  'ki',
  'ke',
  'ko',
  'ne',
  'se',
  'rs',
  'rupees',
  'udhaar',
  'udhar',
  'diya',
  'mila',
  'jama',
  'payment',
]);

const GOT_KEYWORDS = ['मिला', 'मिले', 'जमा', 'दिए', 'mila', 'mile', 'jama', 'got', 'paid', 'received'];
const GAVE_KEYWORDS = ['उधार', 'दिया', 'udhaar', 'udhar', 'diya', 'gave'];

/**
 * Extracts customer name, whole-rupee amount, and optional type from spoken Hindi/English text.
 * Example: "रमेश का 500 उधार" -> { name: "रमेश", amount: 500, type: "gave" }
 */
export function parseSpokenUdhaar(transcript: string): ParsedVoiceUdhaar {
  const cleaned = transcript.trim();
  if (!cleaned) return {};

  const lower = cleaned.toLowerCase();
  let type: UdhaarEntryType | undefined;
  if (GOT_KEYWORDS.some((kw) => lower.includes(kw))) {
    type = 'got';
  } else if (GAVE_KEYWORDS.some((kw) => lower.includes(kw))) {
    type = 'gave';
  }

  // Extract first whole-rupee number (handles commas like 1,500)
  const numMatch = cleaned.match(/(\d[\d,]*)/);
  const amount = numMatch ? Number.parseInt(numMatch[1].replace(/,/g, ''), 10) : undefined;

  // Remove numbers & filler words to get the customer name
  const withoutNumbers = cleaned.replace(/\d[\d,]*/g, ' ');
  const words = withoutNumbers
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !FILLER_WORDS.has(w.toLowerCase()));

  const name = words.length > 0 ? words.join(' ') : undefined;

  return {
    name,
    amount: amount && Number.isFinite(amount) && amount > 0 ? amount : undefined,
    type,
  };
}
