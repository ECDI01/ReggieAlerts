// Small helpers for reading website data whose exact field names can vary.

/** First non-empty value among several possible field names. */
export function pick(obj: any, keys: string[], fallback: any = ''): any {
  if (!obj) return fallback;
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return fallback;
}

/** Turns an array, or an object of {value: label}, into a list of options. */
export function toOptions(src: any): { value: string; label: string }[] {
  if (!src) return [];
  if (Array.isArray(src)) {
    return src.map((o: any) =>
      typeof o === 'string' || typeof o === 'number'
        ? { value: String(o), label: String(o) }
        : {
            value: String(pick(o, ['value', 'key', 'slug', 'id', 'code'])),
            label: String(pick(o, ['label', 'name', 'title', 'value'])),
          },
    );
  }
  if (typeof src === 'object') {
    return Object.entries(src).map(([k, v]) => ({
      value: k,
      label: typeof v === 'string' ? v : String(pick(v, ['label', 'name', 'title'], k)),
    }));
  }
  return [];
}

/** Lists from the API may come back as an array or wrapped in {items: []}. */
export function listOf(data: any, keys: string[] = ['items', 'results', 'data']): any[] {
  if (Array.isArray(data)) return data;
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return [];
}

export function money(v: any): string {
  if (v === undefined || v === null || v === '') return '';
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.]/g, ''));
  if (isNaN(n)) return String(v);
  return '$' + n.toLocaleString('en-AU', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function niceDate(v: any): string {
  if (!v) return '';
  const d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(String(v).replace(' ', 'T'));
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function vehicleTitle(v: any): string {
  const name = pick(v, ['nickname', 'title', 'name']);
  if (name) return String(name);
  const mm = [pick(v, ['year']), pick(v, ['make']), pick(v, ['model'])].filter(Boolean).join(' ');
  return mm || String(pick(v, ['rego', 'plate'], 'My car'));
}

export function plate(v: any): string {
  const r = pick(v, ['rego', 'plate', 'registration']);
  const s = pick(v, ['state']);
  return [String(r).toUpperCase(), s].filter(Boolean).join(' · ');
}

export function truthy(v: any): boolean {
  return v === true || v === 1 || v === '1' || v === 'yes' || v === 'true';
}

/** A workshop logbook entry the owner still has to accept or decline. */
export function logNeedsReview(l: any): boolean {
  const s = String(pick(l, ['review_status', 'status', 'owner_status'], '')).toLowerCase();
  return s === 'pending' || s === 'awaiting' || s === 'awaiting_owner' || truthy(l?.needs_review);
}

/** The same types of work as the website's logbook form. */
export const LOG_TYPES = ['Logbook service', 'Oil & filter', 'Tyres', 'Tyre rotation', 'Wheel alignment', 'Brakes', 'Battery', 'Rego renewal', 'Safety certificate (RWC)', 'Insurance', 'Air-con', 'Repair', 'Detailing', 'Other'].map((t) => ({ value: t, label: t }));

/** Directory categories from app/config ({ key: label }). */
export function directoryCategories(config: any) {
  return toOptions(config?.directory?.categories);
}

/** Today's date as DD-MM-YYYY on this phone (how dates are shown and typed in the app). */
export function today(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

/**
 * A date typed as DD-MM-YYYY (or DD/MM/YYYY, D-M-YYYY) turned into YYYY-MM-DD for the website.
 * Anything after the date (e.g. a time "21:00") is kept. Already-ISO or blank values pass through.
 */
export function toIsoDate(v: string): string {
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(.*)$/);
  if (!m) return s;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4]}`;
}

/** YYYY-MM-DD (from the website) shown as DD-MM-YYYY. */
export function fromIsoDate(v: string): string {
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}${m[4]}` : s;
}

/** Month and year: "MM-YYYY" <-> "YYYY-MM". */
export function toIsoMonth(v: string): string {
  const m = String(v ?? '').trim().match(/^(\d{1,2})[-/.](\d{4})$/);
  return m ? `${m[2]}-${m[1].padStart(2, '0')}` : String(v ?? '').trim();
}
export function fromIsoMonth(v: string): string {
  const m = String(v ?? '').trim().match(/^(\d{4})-(\d{2})$/);
  return m ? `${m[2]}-${m[1]}` : String(v ?? '').trim();
}

/** "2 hours ago" style times for message lists. */
export function ago(v: any): string {
  if (!v) return '';
  const t = new Date(String(v)).getTime();
  if (isNaN(t)) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return niceDate(v);
}

export const STATES_FALLBACK = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'NT', 'ACT'];
