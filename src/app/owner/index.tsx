import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { Empty, ErrorBox, Item, Note, Screen, Section, Stat } from '../../components/ui';
import { api } from '../../lib/api';
import { canUse, money, type BooksSummary } from '../../lib/owner';
import { useSession } from '../../lib/session';
import { C, F, S } from '../../lib/theme';
import { useLoad } from '../../lib/useLoad';

export default function CompanyTools() {
  const { user } = useSession();
  const books = canUse(user, 'books');
  const hours = canUse(user, 'hours');
  const admin = canUse(user, 'admin');
  const sum = useLoad<BooksSummary | null>(() => (books ? api.get('biz/summary') : Promise.resolve(null)), [books]);

  if (!books && !hours) {
    return (
      <Screen back title="Company tools">
        <Empty icon="lock" title="Not available" body="Company tools are for Reggie administrators, or staff who have been given access." />
      </Screen>
    );
  }
  const s = sum.data;
  return (
    <Screen back title="Company tools" refreshing={sum.refreshing} onRefresh={sum.pull}>
      <Text style={{ fontSize: F.small, color: C.sub }}>East Coast Digital Industries Pty Ltd — your own records, kept on the website. Only you and staff you allow can see them.</Text>
      {books ? (
        sum.error ? (
          <ErrorBox message={sum.error} onRetry={sum.reload} />
        ) : s ? (
          <Section title={`This year · ${s.label}`}>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Stat label="Income" value={money(s.income)} />
              <Stat label="Expenses" value={money(s.expense)} />
            </View>
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <Stat label={s.net < 0 ? 'Loss' : 'Profit'} value={money(s.net)} />
              <Stat label="Company owes you" value={money(s.director_owed)} sub="Paid from your own money, less repayments" />
            </View>
            {s.missing_receipts ? (
              <Note kind="warn" title={`${s.missing_receipts} expense${s.missing_receipts === 1 ? '' : 's'} without a receipt`}>
                Add a photo of each receipt in Books so your accountant has everything.
              </Note>
            ) : null}
            <MonthBars months={s.months} />
          </Section>
        ) : null
      ) : null}
      <Section title="Tools">
        <View>
          {books ? <Item icon="book-open" title="Books" sub="Income, expenses, receipts and export for your accountant" onPress={() => router.push('/owner/books')} /> : null}
          {hours ? <Item icon="clock" title="Timesheet" sub="Clock in and out, and fix sessions" onPress={() => router.push('/owner/time')} /> : null}
          {admin ? <Item icon="home" title="Home office" sub="Claim home office costs from your timesheet or bills" onPress={() => router.push('/owner/homeoffice')} /> : null}
          {admin ? <Item icon="map" title="Launch roadmap" sub="Your step-by-step list for getting Reggie launched" onPress={() => router.push('/owner/roadmap')} /> : null}
          {admin ? <Item icon="file-text" title="Company details" sub="ACN, ABN, trade mark and other numbers in one place" onPress={() => router.push('/owner/details')} /> : null}
        </View>
      </Section>
    </Screen>
  );
}

/** A small income vs expenses bar for each month of the financial year. */
function MonthBars({ months }: { months: BooksSummary['months'] }) {
  const max = Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));
  const L = ['J', 'A', 'S', 'O', 'N', 'D', 'J', 'F', 'M', 'A', 'M', 'J'];
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel="Income and expenses by month">
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 4 }}>
        {months.map((m, i) => (
          <View key={m.month} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 1, height: '100%' }}>
            <View style={{ flex: 1, height: `${(m.income / max) * 100}%`, backgroundColor: C.text, minHeight: m.income ? 2 : 0 }} />
            <View style={{ flex: 1, height: `${(m.expense / max) * 100}%`, backgroundColor: C.red, minHeight: m.expense ? 2 : 0 }} />
            <Text style={{ position: 'absolute', bottom: -18, left: 0, right: 0, textAlign: 'center', fontSize: 10, color: C.sub }}>{L[i]}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: S.md, marginTop: 18 }}>
        <Legend color={C.text} label="Income" />
        <Legend color={C.red} label="Expenses" />
      </View>
    </View>
  );
}
const Legend = ({ color, label }: { color: string; label: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ width: 10, height: 10, backgroundColor: color }} />
    <Text style={{ fontSize: 12, color: C.sub }}>{label}</Text>
  </View>
);
