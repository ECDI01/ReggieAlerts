import { api } from './api';

export type Kind = 'cars' | 'biz' | 'sales' | 'enquiries' | 'team';

export type MsgItem = {
  kind: Kind;
  id: number;
  title: string;
  preview: string;
  at: string;
  unread: boolean;
  tag?: string;
  photo?: string;
  logo?: string;
};

export type Counts = { cars: number; sales: number; enquiries: number; team: number; total: number; has_biz: boolean; has_team: boolean };

type BizThread = { id: number; business: string; logo: string; tag: string; preview: string; unread: number; last_at: string; service: string; vehicle: string };

/** Everything in one list: car messages, business chats, car sales, enquiries and the Reggie team. */
export async function loadAll() {
  const [all, biz] = await Promise.all([
    api.get<{ counts: Counts; items: MsgItem[] }>('messages'),
    api.get<{ threads: BizThread[] }>('me/biz/threads').catch(() => ({ threads: [] as BizThread[] })),
  ]);
  const bizItems: MsgItem[] = biz.threads.map((t) => ({
    kind: 'biz',
    id: t.id,
    title: t.business + (t.service ? ` · ${t.service}` : ''),
    preview: t.preview,
    // last_at is the site's local time; good enough to sort among the others.
    at: t.last_at ? t.last_at.replace(' ', 'T') : '',
    unread: t.unread > 0,
    tag: t.tag,
    logo: t.logo,
  }));
  const items = [...all.items, ...bizItems].sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  const bizUnread = biz.threads.reduce((n, t) => n + (t.unread > 0 ? 1 : 0), 0);
  return { counts: all.counts, items, biz: bizUnread, hasBizChats: biz.threads.length > 0 };
}

export function openPath(m: MsgItem) {
  switch (m.kind) {
    case 'cars':
      return { pathname: '/messages/car/[id]', params: { id: String(m.id) } } as const;
    case 'sales':
      return { pathname: '/messages/sale/[id]', params: { id: String(m.id) } } as const;
    case 'biz':
      return { pathname: '/messages/biz/[id]', params: { id: String(m.id) } } as const;
    case 'enquiries':
      return { pathname: '/messages/enquiries' } as const;
    default:
      return { pathname: '/messages/team' } as const;
  }
}
