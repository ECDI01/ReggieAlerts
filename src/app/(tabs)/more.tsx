import { router } from 'expo-router';
import React from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, H2, P, Row, Screen } from '../../components/ui';
import { APP_VERSION } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { openPage, pageLink } from '../../lib/links';
import { colors, radius, space } from '../../lib/theme';

function Group({ children }: { children: React.ReactNode }) {
  return <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: space.lg }}>{children}</View>;
}

export default function More() {
  const { signedIn, user, me, config, signOut } = useAuth();
  const hasBiz = (me?.my_biz?.items ?? []).length > 0;

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will stop getting notifications on this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);

  const pages: [string, string][] = [
    ['faq', 'Help & FAQ'],
    ['guidelines', 'Community guidelines'],
    ['terms', 'Terms of use'],
    ['privacy', 'Privacy policy'],
  ];

  return (
    <Screen>
      <View style={{ backgroundColor: colors.charcoal, borderRadius: radius.lg, padding: space.lg, marginBottom: space.lg }}>
        {signedIn ? (
          <>
            <Text style={{ color: colors.white, fontSize: 20, fontWeight: '800' }}>{String(user?.username ?? user?.first_name ?? 'Your account')}</Text>
            <Text style={{ color: '#CCCCCC', marginTop: 2 }}>{String(user?.email ?? '')}</Text>
          </>
        ) : (
          <>
            <Text style={{ color: colors.white, fontSize: 20, fontWeight: '800', marginBottom: space.md }}>Get more from Reggie Alerts</Text>
            <Button title="Sign in" onPress={() => router.push('/sign-in')} />
            <Button title="Create a free account" kind="outline" style={{ borderColor: colors.white }} onPress={() => router.push('/register')} />
          </>
        )}
      </View>

      {user?.staff || user?.is_staff ? (
        <>
          <H2>Staff</H2>
          <Group>
            <Row icon="briefcase-outline" title="Staff dashboard" sub="Members, listings, stolen reports, messages and every staff page" onPress={() => router.push('/staff')} />
          </Group>
        </>
      ) : null}

      <Group>
        <Row icon="storefront-outline" title={hasBiz ? 'My business' : 'List your business'} sub={hasBiz ? 'Your listing, payment and enquiries' : 'Get found by local drivers'} onPress={() => router.push('/business')} />
        {me?.user?.is_mech ? <Row icon="document-text-outline" title="Customer logbooks" sub="Add services to your customers' logbooks" onPress={() => router.push('/business/logbooks')} /> : null}
        <Row icon="pricetags-outline" title="Cars for sale" onPress={() => router.push('/sales')} />
        <Row icon="warning-outline" title="Stolen vehicles" onPress={() => router.push('/stolen')} />
        <Row icon="gift-outline" title="Prize draws" onPress={() => router.push('/draws')} />
        <Row icon="shield-checkmark-outline" title="Check a logbook certificate" onPress={() => router.push('/verify')} />
      </Group>

      {signedIn ? (
        <>
          <H2>Account</H2>
          <Group>
            <Row icon="person-outline" title="Profile" onPress={() => router.push('/profile')} />
            <Row icon="notifications-outline" title="Notifications" onPress={() => router.push('/notifications')} />
            <Row icon="shield-outline" title="Message safety" onPress={() => router.push('/messages/safety')} />
            <Row icon="log-out-outline" title="Sign out" onPress={confirmSignOut} />
            <Row icon="trash-outline" title="Delete account" onPress={() => router.push('/delete-account')} />
          </Group>
        </>
      ) : null}

      <H2>Help</H2>
      <Group>
        <Row icon="mail-outline" title="Contact the Reggie Alerts team" onPress={() => router.push('/contact')} />
        {pages
          .filter(([k]) => pageLink(config, k))
          .map(([k, label]) => (
            <Row key={k} icon="document-outline" title={label} onPress={() => openPage(pageLink(config, k))} />
          ))}
      </Group>
      <P muted style={{ textAlign: 'center', fontSize: 12 }}>Reggie Alerts {APP_VERSION}</P>
    </Screen>
  );
}
