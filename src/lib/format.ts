const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-02-12" -> "12 Feb 2027" */
export function day(d?: string | null) {
  if (!d) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  if (!m) return d;
  return `${parseInt(m[3], 10)} ${MONTHS[parseInt(m[2], 10) - 1]} ${m[1]}`;
}

/** ISO date-time -> "12 Feb 2027, 3:05 pm" in the phone's time */
export function when(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  let h = d.getHours();
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`;
}

export function monthShort(ym: string) {
  const m = /^(\d{4})-(\d{2})/.exec(ym);
  return m ? MONTHS[parseInt(m[2], 10) - 1] : ym;
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function money(n?: number | null, cents = true) {
  if (n === null || n === undefined || isNaN(n)) return '';
  const v = cents ? n.toFixed(2) : Math.round(n).toString();
  const [a, b] = v.split('.');
  return '$' + a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : '');
}

export function km(n?: number | null) {
  if (n === null || n === undefined) return '';
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' km';
}

/** Days from today to a YYYY-MM-DD date (negative = overdue). */
export function daysUntil(d?: string | null) {
  if (!d) return null;
  const t = new Date(d + 'T00:00:00');
  const n = new Date();
  n.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - n.getTime()) / 86400000);
}

export function carName(v: { year?: number | null; make?: string; model?: string }) {
  return [v.year, v.make, v.model].filter(Boolean).join(' ');
}

/** Plate as the person types it: uppercase letters and numbers, spaces allowed. */
export function cleanPlate(s: string) {
  return s.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 10);
}
