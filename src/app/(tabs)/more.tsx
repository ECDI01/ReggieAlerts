import { router } from 'expo-router';
import React from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { Btn, Item, Note, Screen, Section } from '../../components/ui';
import { APP_VERSION } from '../../lib/api';
import { useSession } from '../../lib/session';
import { C, F } from '../../lib/theme';

export default function More() {
  const { user, signOut, config } = useSession();
  const page = (k: string) => () => config?.pages?.[k] && Linking.openURL(config.pages[k]);
  const email = config?.contact?.email || 'ecdi@mail.com';

  return (
    <Screen title="More">
      {user ? (
        <Section title="Your account">
          <View>
            <Item icon="user" title={user.username} sub={user.email} onPress={() => router.push('/account')} />
            <Item
              icon="log-out"
              title="Sign out"
              onPress={() =>
                Alert.alert('Sign out?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign out', onPress: () => signOut() },
                ])
              }
            />
          </View>
        </Section>
      ) : (
        <View style={{ gap: 8 }}>
          <Btn label="Sign in" onPress={() => router.push('/sign-in')} />
          <Btn kind="line" label="Create a free account" onPress={() => router.push('/register')} />
        </View>
      )}

      <Section title="Explore">
        <View>
          <Item icon="tag" title="Cars for sale" onPress={() => router.push('/sales')} />
          <Item icon="calendar" title="Events & groups" onPress={() => router.navigate('/events')} />
        </View>
      </Section>

      <Section title="For businesses">
        <View>
          <Item icon="briefcase" title="Business dashboard" sub="Quotes, bookings, reviews and group sponsorships" onPress={() => router.push('/biz')} />
          <Item icon="plus-square" title="List your business" sub="Mechanics, detailers, tyres, towing and more" onPress={() => router.push('/biz/list')} />
        </View>
      </Section>

      {user ? (
        <Section title="Settings">
          <View>
            <Item icon="calendar" title="My bookings" sub="Bookings with businesses and reminders" onPress={() => router.push('/bookings')} />
            <Item icon="truck" title="Extra cars" sub="Add more cars to your garage" onPress={() => router.push('/extra-cars')} />
            <Item icon="user" title="Account settings" sub="Username, profile car and message settings" onPress={() => router.push('/account')} />
            <Item icon="bell" title="Notifications" sub="Turn phone notifications on or off, and send a test" onPress={() => router.push('/notifications')} />
          </View>
        </Section>
      ) : null}

      {user?.is_staff ? (
        <Section title="Reggie team">
          <View>
            {user.is_admin ? <Item icon="bar-chart-2" title="Owner dashboard" sub="Your admin dashboard, as on the website" onPress={() => router.push({ pathname: '/staff', params: { to: 'admin' } })} /> : null}
            {user.is_admin || (user.staff_sections ?? []).some((x) => x === 'books' || x === 'hours') ? <Item icon="briefcase" title="Company tools" sub="Books, timesheet, home office, roadmap and company details" onPress={() => router.push('/owner')} /> : null}
            <Item icon="shield" title="Staff dashboard" sub="Listings, reports, messages and the rest of the staff pages" onPress={() => router.push('/staff')} />
          </View>
        </Section>
      ) : null}

      <Section title="Help and legal">
        <View>
          <Item icon="send" title="Contact us" sub="Send the Reggie team a message" onPress={() => router.push('/contact')} />
          <Item icon="mail" title="Email us" sub={email} onPress={() => Linking.openURL(`mailto:${email}`)} />
          {config?.pages?.faq ? <Item icon="help-circle" title="Questions and answers" onPress={page('faq')} /> : null}
          {config?.pages?.guidelines ? <Item icon="shield" title="Community guidelines" onPress={page('guidelines')} /> : null}
          {config?.pages?.terms ? <Item icon="file-text" title="Terms of Service" onPress={page('terms')} /> : null}
          {config?.pages?.privacy ? <Item icon="lock" title="Privacy Policy" onPress={page('privacy')} /> : null}
        </View>
      </Section>

      {user ? (
        <Section title="Danger zone">
          <View>
            <Item icon="trash-2" title="Delete my account" danger onPress={() => router.push('/delete-account')} />
          </View>
        </Section>
      ) : null}

      <Text style={{ fontSize: F.small, color: C.faint, textAlign: 'center' }}>Reggie Alerts {APP_VERSION}</Text>
    </Screen>
  );
}
