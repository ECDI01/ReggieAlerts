import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { space } from '../lib/theme';
import { Button, Card, Empty, IconName } from './ui';

export function SignInPrompt({ icon = 'lock-closed-outline', title, text }: { icon?: IconName; title: string; text: string }) {
  return (
    <View style={{ padding: space.lg }}>
      <Card>
        <Empty icon={icon} title={title} text={text} />
        <Button title="Sign in" onPress={() => router.push('/sign-in')} />
        <Button title="Create a free account" kind="outline" onPress={() => router.push('/register')} />
      </Card>
    </View>
  );
}
