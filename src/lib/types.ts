export type User = {
  username: string;
  email: string;
  email_confirmed: boolean;
  is_staff: boolean;
  is_admin?: boolean;
  staff_sections?: string[];
  is_mech: boolean;
};

export type Vehicle = {
  id: number;
  rego: string;
  state: string;
  make: string;
  model: string;
  colour: string;
  year: number | null;
  features: string[];
  stolen: boolean;
  photo: string;
  status: string; // active | disputed | rejected | pending
  verified: boolean;
  proof_required: boolean;
  unread: number;
  verification: string | null; // pending | approved | rejected
  review_note: string;
  pending_logs: number;
  mech_requests: number;
};

export type Membership = {
  tier_label: string;
  allowance: number;
  used: number;
  free: number;
  extra: number;
  next_price: number | string;
  upgrade_url: string;
  store_extra?: number;
  iap?: import('./store').CarsInfo | null;
};

export type Me = {
  user: User;
  vehicles: Vehicle[];
  membership: Membership;
  messages?: { total?: number };
};

export type Config = {
  brand: string;
  admob?: { on: boolean; android: string; ios: string };
  pages: Record<string, string>;
  contact: { email: string; url: string };
  stolen: { map: boolean; police_tel: string; police_phone: string; police_label: string };
  human_check: string;
  states: string[];
  message_types: Record<string, string>;
  message_starters: Record<string, string>;
  sales: {
    body: string[];
    transmission: string[];
    fuel: string[];
    drive: string[];
    price_type: Record<string, string>;
  };
  membership: { free_vehicles: number; extra_price: string };
  min_app_version?: string;
};

export type Log = {
  id: number;
  date: string;
  type: string;
  types: string[];
  status: 'approved' | 'pending' | 'declined';
  odometer: number | null;
  cost: number;
  provider: string;
  notes: string;
  by_mechanic: boolean;
  author: string;
  files: { name: string; url: string }[];
};

export type Fuel = { id: number; date: string; odometer: number; litres: number; cost: number; full: boolean };

export type Reminder = { id: number; title: string; due_date: string | null; due_odometer: number | null; repeat_months: number };

export type Stats = {
  total_spend: number;
  service_spend: number;
  fuel_spend: number;
  km_tracked: number;
  cost_per_km: number | null;
  service_count: number;
  avg_service_days: number | null;
  l_per_100km: number | null;
  latest_odometer: number | null;
  monthly: { month: string; spend: number }[];
  upcoming: { title: string; due_date: string | null; due_odometer: number | null }[];
};

export type Match = Partial<Vehicle> & { rego: string; state: string; report_id?: number; police_ref?: string; demo?: boolean };

export type Biz = {
  id: number;
  name: string;
  about?: string;
  category: string;
  cat_label: string;
  services: string[];
  suburb: string;
  postcode: string;
  state: string;
  address: string;
  areas: string[];
  phone: string;
  email: string;
  website: string;
  hours: string[];
  quotes: boolean;
  contactable: boolean;
  featured: boolean;
  demo: boolean;
  logo: string;
  rating: number;
  rating_count: number;
  claimed: boolean;
  saved: boolean;
  url: string;
  reviews?: { id: number; name: string; rating: number; body: string; date: string; edited: boolean; mine: boolean }[];
  my_review?: { rating: number; body: string; hidden: boolean } | null;
  claimable?: boolean;
  can_review?: boolean;
  owner?: boolean;
};

export type Sale = {
  id: number;
  title: string;
  status: string;
  price: number | null;
  price_text: string;
  make: string;
  model: string;
  variant: string;
  year: number | null;
  colour: string;
  odometer: number | null;
  body: string;
  transmission: string;
  fuel: string;
  suburb: string;
  state: string;
  photos: { id: number; url: string }[];
  verified: boolean;
  demo: boolean;
  service_records: number;
  safety_cert: boolean;
  published: string | null;
  url: string;
  drive?: string;
  seats?: number | null;
  rego_expiry?: string;
  plate?: string;
  description?: string;
  features?: string[];
  postcode?: string;
  seller?: string;
  share_logbook?: boolean;
  logbook?: { entries: number; last: string | null; last_odo: number | null; workshops: number | null } | null;
  mine?: boolean;
};

export type EventCard = {
  id: number;
  title: string;
  type: string;
  tags: string[];
  dow: string;
  day: string;
  mon: string;
  date: string;
  time: string;
  place: string;
  town: string;
  state: string;
  entry: 'free' | 'ticketed' | string;
  price: string;
  image: string;
  going: number;
  me: '' | 'going' | 'maybe';
  status: string;
  group: { name: string; slug: string; url: string };
  url: string;
};

export type EventFull = EventCard & {
  about: string;
  bring: string[];
  rules: string[];
  schedule: { time: string; title: string; detail: string }[];
  address: string;
  address_hidden: boolean;
  maps: string;
  maybe: number;
  remind: string;
  orders: { id: number; code: string; items: string; amount: string; checked: boolean }[];
  admin: boolean;
  image_full: string;
  tickets: { id: number; name: string; note: string; price: string; cents: number; left: number }[];
  can_buy?: boolean;
};

export type GroupCard = {
  id: number;
  slug: string;
  name: string;
  type: string;
  town: string;
  state: string;
  logo: string;
  access: string;
  membership: string;
  price: string;
  members: number;
  url: string;
  admin?: boolean;
};

export type Comment = { id: number; parent: number; user: string; avatar: string; body: string; removed: boolean; when: string; likes: number; liked: boolean; mine: boolean; can_del: boolean; replies?: Comment[] };

export type Post = {
  id: number;
  user: string;
  avatar: string;
  cat: string;
  catname: string;
  title: string;
  body: string;
  when: string;
  likes: number;
  liked: boolean;
  react?: Reaction | '';
  reacts?: Partial<Record<Reaction, number>>;
  comments: number;
  pinned: boolean;
  locked: boolean;
  mine: boolean;
  can_del: boolean;
  preview: Comment[];
};

export type Reaction = 'love' | 'like' | 'hope' | 'celebrate';
