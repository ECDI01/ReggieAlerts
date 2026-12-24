import type { User } from './types';

/** Company tools (East Coast Digital Industries' own books). Administrators, or staff with the section. */

export type FyRef = { fy: number; label: string };

export type LedgerEntry = {
  id: number;
  date: string;
  type: 'income' | 'expense' | 'repayment';
  description: string;
  category: string;
  amount: number;
  gst: number;
  paid_by: 'business' | 'personal';
  account: string;
  counterparty: string;
  reference: string;
  notes: string;
  claim: null | { type: string; period: string; hours: number | null; rate: number | null; pct: number | null; bill: number | null };
  receipt: null | { name: string; url: string };
};

export type Ledger = {
  fy: number;
  label: string;
  years: FyRef[];
  entries: LedgerEntry[];
  categories: { income: string[]; expense: string[] };
  accounts: string[];
};

export type BooksSummary = {
  fy: number;
  label: string;
  income: number;
  expense: number;
  net: number;
  gst_collected: number;
  gst_paid: number;
  director_lent: number;
  director_repaid: number;
  director_owed: number;
  categories: { type: string; category: string; total: number; count: number }[];
  months: { month: string; income: number; expense: number }[];
  missing_receipts: number;
};

export type TimeSession = { id: number; start: string; end: string | null; minutes: number; note: string; source: string; edited: boolean; month: string };
export type Timesheet = { fy: number; label: string; years: FyRef[]; open: TimeSession | null; sessions: TimeSession[]; months: { month: string; hours: number }[]; total: number; tz: string };

export type HomeOffice = {
  fy: number;
  label: string;
  settings: { method: '' | 'fixed' | 'actual'; rate: number; pct_electricity: number; pct_internet: number; pct_phone: number; diary: null | { name: string; url: string } };
  months: { month: string; hours: number; complete: boolean; claim: null | { id: number; hours: number; rate: number; amount: number }; changed: boolean }[];
  bills: { id: number; date: string; kind: string; total: number; pct: number; amount: number; receipt: boolean }[];
  total: number;
  has_fixed: boolean;
  has_actual: boolean;
};

export type RoadmapStep = {
  id: string;
  title: string;
  account: string;
  details: string;
  items: { text: string; done: boolean }[];
  done: boolean;
  done_at: string;
  notes: string;
  files: { i: number; name: string; url: string }[];
  payment: null | { amount: number; category: string; paid_by: string; account: string; description: string };
  rev?: number;
  snippets?: { label: string; text: string }[];
};

export function canUse(user: User | null | undefined, section: 'books' | 'hours' | 'admin') {
  if (!user) return false;
  if (user.is_admin) return true;
  if (section === 'admin') return false;
  return (user.staff_sections ?? []).includes(section);
}

/** $1,234.50 */
export function money(n: number) {
  const neg = n < 0;
  const [w, c] = Math.abs(n).toFixed(2).split('.');
  return `${neg ? '−' : ''}$${w.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${c}`;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (ym: string) => `${MON[parseInt(ym.slice(5, 7), 10) - 1]} ${ym.slice(0, 4)}`;
export const dateLabel = (ymd: string) => `${parseInt(ymd.slice(8, 10), 10)} ${MON[parseInt(ymd.slice(5, 7), 10) - 1]} ${ymd.slice(0, 4)}`;
export const hm = (mins: number) => `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Local date + "HH:MM" -> ISO with the phone's own time zone, so the website stores the right moment. */
export function localIso(ymd: string, time: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi).toISOString();
}

/** ISO -> { date: 'YYYY-MM-DD', time: 'HH:MM' } in the phone's time zone. */
export function splitIso(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}` };
}

export function timeLabel(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Every 15 minutes through the day. */
export const QUARTER_TIMES = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = pad((i % 4) * 15);
  return { value: `${pad(h)}:${m}`, label: `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}` };
});
