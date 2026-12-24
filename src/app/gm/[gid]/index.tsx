import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback } from 'react';
import { Text, View } from 'react-native';
import { ErrorBox, Item, Loading, Note, Screen, Section, Tag } from '../../../components/ui';
import { api } from '../../../lib/api';
import { openWeb } from '../../../lib/checkout';
import { C, F, S } from '../../../lib/theme';
import type { GmOverview } from '../../../lib/gm';
import { useLoad } from '../../../lib/useLoad';

export default function GroupManage() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<GmOverview>(() => api.get(`groups/manage/${gid}`), [gid]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  if (loading && !data) return <Screen back title="Manage group"><Loading /></Screen>;
  if (error || !data) return <Screen back title="Manage group"><ErrorBox message={error || 'You can\'t manage this group.'} onRetry={reload} /></Screen>;

  const g = data.group;
  const can = (p: string) => data.perms.includes(p);
  const go = (path: string) => () => router.push({ pathname: path as any, params: { gid } });
  const web = g.url ? `${g.url.split('/groups/')[0]}/group-dashboard/?g=${g.id}` : '';

  return (
    <Screen back title="Manage group" refreshing={refreshing} onRefresh={pull}>
      <View style={{ backgroundColor: C.black, padding: S.lg, gap: 6 }}>
        <Text style={{ color: C.white, fontWeight: '900', fontSize: F.title }}>{g.name}</Text>
        <Text style={{ color: '#BBBBBB', fontSize: F.small }}>
          {g.type} · {g.town} {g.state} · {g.members} member{g.members === 1 ? '' : 's'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Tag label={`YOU: ${data.role_label.toUpperCase()}`} kind="red" />
          <Tag label={g.plan === 'plus' ? `EVENTS PLUS${g.plus_until ? ' TO ' + g.plus_until.toUpperCase() : ''}` : 'FREE PLAN'} />
        </View>
      </View>
      {g.status !== 'active' ? <Note title="Your group is hidden">{g.hidden_reason || 'Contact us to find out why.'}</Note> : null}

      <Section title="Run your group">
        <View>
          {can('events') ? <Item icon="calendar" title="Events" sub="Add and edit events, see who's going" onPress={go('/gm/[gid]/events')} /> : null}
          {can('checkin') ? <Item icon="check-square" title="Check in tickets" sub="Type the code from a ticket at the gate" onPress={go('/gm/[gid]/checkin')} /> : null}
          {can('members') ? <Item icon="users" title="Members" sub="Roles, payments, invites and removing members" onPress={go('/gm/[gid]/members')} /> : null}
          {can('messages') ? <Item icon="message-square" title="Messages from members" sub="Private messages to the group" onPress={go('/gm/[gid]/messages')} /> : null}
          {can('raffles') && g.feat.raffles ? <Item icon="gift" title="Raffles" sub="Open or close sales, confirm payments, run the draw" onPress={go('/gm/[gid]/raffles')} /> : null}
          {can('money') && g.feat.sponsors ? <Item icon="briefcase" title="Sponsor offers" sub="Local businesses asking to advertise in your group" onPress={go('/gm/[gid]/sponsors')} /> : null}
        </View>
      </Section>
      <Section title="Group page and money">
        <View>
          {can('page') ? <Item icon="sliders" title="Group settings" sub="Name, logo, about, rules, joining and membership" onPress={go('/gm/[gid]/settings')} /> : null}
          {can('blog') ? <Item icon="book-open" title="Blog" sub="Write and edit blog posts" onPress={go('/gm/[gid]/blog')} /> : null}
          {g.is_owner ? <Item icon="dollar-sign" title="Ads & recommended products" sub="AdSense and affiliate links on your group's website pages" onPress={go('/gm/[gid]/ads')} /> : null}
          {can('money') ? <Item icon="credit-card" title="Payouts & money" sub="Bank payouts and ticket sales" onPress={go('/gm/[gid]/money')} /> : null}
        </View>
      </Section>
      <Section title="On the website">
        <View>
          <Item icon="external-link" title="Group dashboard on the website" sub="Plan and billing, and everything else" onPress={() => web && openWeb(web)} />
          <Item icon="eye" title="View the group page" onPress={() => router.push({ pathname: '/group/[slug]', params: { slug: g.slug } })} />
        </View>
      </Section>
    </Screen>
  );
}
