/**
 * Fuel economy (km per litre) and fuel price (dollars per litre) worked out from
 * the fill-ups an owner records, grouped by day / week / month / year so the
 * current period can be drawn against the previous one.
 *
 * Economy needs two "filled the tank" fill-ups: kilometres between them divided by
 * the litres put in after the first (including any part fills in between).
 * Price is simply cost ÷ litres for every fill-up that has both.
 */

export type Fill = { date: string; odometer: number; litres: number; cost: number; full: boolean };
export type Point = { date: Date; value: number };
export type Period = 'day' | 'week' | 'month' | 'year';

export const PERIODS: { value: Period; label: string; now: string; before: string }[] = [
  { value: 'day', label: 'Day', now: 'Last 7 days', before: '7 days before' },
  { value: 'week', label: 'Week', now: 'This week', before: 'Last week' },
  { value: 'month', label: 'Month', now: 'This month', before: 'Last month' },
  { value: 'year', label: 'Year', now: 'This year', before: 'Last year' },
];

function parse(d: string): Date {
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(NaN);
}

export function economyPoints(fills: Fill[]): Point[] {
  const list = fills
    .map((f) => ({ ...f, d: parse(f.date), odometer: Number(f.odometer), litres: Number(f.litres) }))
    .filter((f) => !isNaN(f.d.getTime()) && f.odometer > 0)
    .sort((a, b) => a.odometer - b.odometer || a.d.getTime() - b.d.getTime());
  const out: Point[] = [];
  let lastFull: number | null = null;
  let litres = 0;
  for (const f of list) {
    if (lastFull === null) {
      if (f.full) {
        lastFull = f.odometer;
        litres = 0;
      }
      continue;
    }
    litres += f.litres > 0 ? f.litres : 0;
    if (f.full) {
      const km = f.odometer - lastFull;
      if (km > 0 && litres > 0) out.push({ date: f.d, value: km / litres });
      lastFull = f.odometer;
      litres = 0;
    }
  }
  return out;
}

export function pricePoints(fills: Fill[]): Point[] {
  return fills
    .map((f) => ({ d: parse(f.date), litres: Number(f.litres), cost: Number(f.cost) }))
    .filter((f) => !isNaN(f.d.getTime()) && f.litres > 0 && f.cost > 0)
    .map((f) => ({ date: f.d, value: f.cost / f.litres }));
}

const DAY = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Average value per slot for the current and previous period.
 * day:   the last 7 days, one slot per day (fill-ups are recorded by date, not time)
 * week:  Monday to Sunday
 * month: day 1 to 31
 * year:  January to December (monthly averages)
 */
export function series(points: Point[], period: Period, now = new Date()) {
  const today = startOfDay(now);
  let labels: string[] = [];
  let slotOf: (d: Date) => { which: 'now' | 'before' | null; i: number };

  if (period === 'day') {
    const first = new Date(today.getTime() - 6 * DAY);
    labels = Array.from({ length: 7 }, (_, i) => WEEKDAYS[(new Date(first.getTime() + i * DAY).getDay() + 6) % 7]);
    slotOf = (d) => {
      const diff = Math.round((startOfDay(d).getTime() - first.getTime()) / DAY);
      if (diff >= 0 && diff < 7) return { which: 'now', i: diff };
      if (diff >= -7 && diff < 0) return { which: 'before', i: diff + 7 };
      return { which: null, i: 0 };
    };
  } else if (period === 'week') {
    const monday = new Date(today.getTime() - ((today.getDay() + 6) % 7) * DAY);
    labels = WEEKDAYS;
    slotOf = (d) => {
      const diff = Math.round((startOfDay(d).getTime() - monday.getTime()) / DAY);
      if (diff >= 0 && diff < 7) return { which: 'now', i: diff };
      if (diff >= -7 && diff < 0) return { which: 'before', i: diff + 7 };
      return { which: null, i: 0 };
    };
  } else if (period === 'month') {
    labels = Array.from({ length: 31 }, (_, i) => String(i + 1));
    const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    slotOf = (d) => {
      if (d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth()) return { which: 'now', i: d.getDate() - 1 };
      if (d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth()) return { which: 'before', i: d.getDate() - 1 };
      return { which: null, i: 0 };
    };
  } else {
    labels = MONTHS;
    slotOf = (d) => {
      if (d.getFullYear() === today.getFullYear()) return { which: 'now', i: d.getMonth() };
      if (d.getFullYear() === today.getFullYear() - 1) return { which: 'before', i: d.getMonth() };
      return { which: null, i: 0 };
    };
  }

  const sum = { now: labels.map(() => 0), before: labels.map(() => 0) };
  const count = { now: labels.map(() => 0), before: labels.map(() => 0) };
  for (const p of points) {
    const s = slotOf(p.date);
    if (!s.which) continue;
    sum[s.which][s.i] += p.value;
    count[s.which][s.i] += 1;
  }
  const avg = (w: 'now' | 'before') => sum[w].map((v, i) => (count[w][i] ? v / count[w][i] : null));
  const overall = (w: 'now' | 'before') => {
    const n = count[w].reduce((a, b) => a + b, 0);
    return n ? sum[w].reduce((a, b) => a + b, 0) / n : null;
  };
  return { labels, now: avg('now'), before: avg('before'), nowAvg: overall('now'), beforeAvg: overall('before') };
}
