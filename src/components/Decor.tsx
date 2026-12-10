import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useAuth } from '../lib/auth';

/**
 * Seasonal decorations from the website's theme (app/config colours.decor):
 * plate = holly / eggs / party popper on the plate corner,
 * scene = Christmas tree / Easter bunny, sky = New Year fireworks.
 */
const SHOW_DECOR = false;

export function Decor({ spot, width, height, style }: { spot: 'plate' | 'scene' | 'sky'; width: number | string; height: number | string; style?: StyleProp<ViewStyle> }) {
  const { config } = useAuth();
  // Seasonal decorations are off: the app keeps to the plain Reggie look.
  const xml: string | undefined = SHOW_DECOR ? config?.colours?.decor?.[spot] : undefined;
  if (!xml) return null;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: width as any, height: height as any }, style]}>
      <SvgXml xml={xml} width="100%" height="100%" preserveAspectRatio={spot === 'sky' ? 'xMidYMid slice' : 'xMidYMid meet'} />
    </View>
  );
}
