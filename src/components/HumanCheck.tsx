import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, space } from '../lib/theme';

/**
 * Cloudflare Turnstile bot check. The website page posts the token back with
 * window.ReactNativeWebView.postMessage(token), or "error" if it failed.
 */
export function HumanCheck({
  url,
  visible,
  onToken,
  onClose,
}: {
  url: string;
  visible: boolean;
  onToken: (token: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
        <View style={{ height: 420, backgroundColor: colors.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: space.lg, borderBottomWidth: 1, borderColor: colors.line }}>
            <Text style={{ fontWeight: '700', fontSize: 16 }}>Quick check you're human</Text>
            <Pressable onPress={onClose}>
              <Text style={{ color: colors.magenta, fontWeight: '700' }}>Cancel</Text>
            </Pressable>
          </View>
          {visible ? (
            <WebView
              source={{ uri: url }}
              originWhitelist={['*']}
              javaScriptEnabled
              onMessage={(e) => {
                const t = e.nativeEvent.data;
                if (t && t !== 'error') onToken(t);
                else onClose();
              }}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
