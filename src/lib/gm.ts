/** Group management (owners, admins, moderators, event helpers). */
export type GmOverview = {
  role: string;
  role_label: string;
  perms: string[];
  roles: Record<string, { label: string; about: string; perms: string[] }>;
  group: { id: number; slug: string; name: string; type: string; town: string; state: string; members: number; url: string; plan: string; plus_until: string; status: string; hidden_reason: string; is_owner: boolean; feat: { payments: boolean; sponsors: boolean; raffles: boolean };
 invite_link: string };
  counts?: Record<string, number>;
  dash?: string;
};
