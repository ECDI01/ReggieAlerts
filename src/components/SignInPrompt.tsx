import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { C, F, S } from '../lib/theme';
import { Btn, Icon } from './ui';

export function SignInPrompt({ icon = 'truck', title, body, next }: { icon?: any; title: string; body: string; next?: string }) {
  return (
    <View style={{ backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line, padding: S.xl, gap: S.md, alignItems: 'center' }}>
      <View style={{ width: 60, height: 60, backgroundColor: C.black, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={28} color={C.white} />
      </View>
      <Text style={{ fontSize: F.title, fontWeight: '900', color: C.text, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontSize: F.body, color: C.sub, textAlign: 'center', lineHeight: 22 }}>{body}</Text>
      <View style={{ alignSelf: 'stretch', gap: S.sm }}>
        <Btn label="Create a free account" onPress={() => router.push('/register')} />
        <Btn kind="line" label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: next ? { next } : {} })} />
      </View>
    </View>
  );
}
