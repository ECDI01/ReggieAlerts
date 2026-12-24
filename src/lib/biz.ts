/** Types for the business dashboard (businesses listed on Reggie Alerts). */

export type BizSummary = {
  id: number;
  name: string;
  logo: string;
  suburb: string;
  state: string;
  status: string;
  url: string;
  founding: boolean;
  calendar: boolean;
  sponsor: boolean;
  sponsoring: boolean;
  unread: number;
  waiting: number;
  reviews: number;
};

export type BizBooking = {
  id: number;
  provider: number;
  thread: number;
  starts: string;
  ends: string;
  mins: number;
  when: string;
  service: string;
  vehicle: string;
  price: number;
  price_text: string;
  covers: string;
  status: 'requested' | 'confirmed' | 'declined' | 'cancelled' | string;
  customer?: string;
  address?: string;
};

export type BizThread = {
  id: number;
  provider: number;
  business: string;
  customer: string;
  service: string;
  vehicle: string;
  tag: string;
  preview: string;
  unread: number;
  when: string;
  booking: BizBooking | 0 | null;
};

export type BizSlot = { id: number; starts: string; mins: number; status: 'open' | 'held' | 'booked' | string; label: string; day: string; time: string; booking: BizBooking | number };

export type BizReview = { id: number; user: string; rating: number; body: string; when: string; reply: string; reply_at: string };

export type SpotPrice = { days: number; cents: number; price: string; per_day: string; group_gets: string; fee: string; save: string };
export type Spot = {
  state: 'available' | 'taken' | 'open' | 'booked' | string;
  words: string;
  free: number;
  seats: number;
  days_left: number;
  free_from: string;
  open_from: string;
  kind: 'std' | 'big';
  label: string;
  short: string;
  mine: boolean;
  can: boolean;
  prices: SpotPrice[];
};
export type SponsorGroup = { id: number; name: string; logo: string; type: string; town: string; state: string; url: string; members: number; active: number; why: string[]; near: boolean; spots: { std: Spot; big: Spot } };

export type Sponsorship = {
  id: number;
  kind: 'std' | 'big';
  kind_label: string;
  image: string;
  group: { id: number; name: string; url: string; logo: string; town: string; state: string } | null;
  headline: string;
  body: string;
  days: number;
  price: string;
  fee: string;
  group_gets: string;
  status: 'offered' | 'accepted' | 'paid' | 'declined' | 'expired' | 'withdrawn' | string;
  note: string;
  starts: string;
  ends: string;
  running: boolean;
  views: number;
  clicks: number;
  when: string;
  renewal: boolean;
  pay_by: string;
  renewable: boolean;
  no_renew?: boolean;
  can_norenew?: boolean;
  renewed?: boolean;
  renew_from?: string;
  renew_prices?: SpotPrice[];
};

export const BOOKING_STATUS: Record<string, string> = { requested: 'WAITING FOR YOU', confirmed: 'BOOKED', declined: 'DECLINED', cancelled: 'CANCELLED' };
