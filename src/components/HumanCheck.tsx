import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { C, F, S } from '../lib/theme';
import { Icon } from './ui';

/**
 * The website's "are you human" check (Cloudflare Turnstile), only for people
 * who aren't signed in. The page posts back a token, or "error".
 */
export function HumanCheck({ url, open, onToken, onClose }: { url: string; open: boolean; onToken: (t: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.white, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: S.lg, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <Text style={{ fontSize: F.large, fontWeight: '900', color: C.text }}>Quick check</Text>
          <Pressable accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
            <Icon name="x" size={24} />
          </Pressable>
        </View>
        <Text style={{ padding: S.lg, fontSize: F.small, color: C.sub }}>This stops robots sending messages. It only takes a second.</Text>
        <WebView
          source={{ uri: url }}
          style={{ flex: 1 }}
          onMessage={(e) => {
            const t = String(e.nativeEvent.data || '');
            if (t && t !== 'error') onToken(t);
            else onClose();
          }}
        />
      </View>
    </Modal>
  );
}
