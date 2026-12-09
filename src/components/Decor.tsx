import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useAuth } from '../lib/auth';

/**
 * Seasonal decorations from the website's theme (app/config colours.decor):
 * plate = holly / eggs / party popper on the plate corner,
 * scene = Christmas tree / Easter bunny, sky = New Year fireworks.
 */
export function Decor({ spot, width, height, style }: { spot: 'plate' | 'scene' | 'sky'; width: number | string; height: number | string; style?: StyleProp<ViewStyle> }) {
  const { config } = useAuth();
  const xml: string | undefined = config?.colours?.decor?.[spot];
  if (!xml) return null;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: width as any, height: height as any }, style]}>
      <SvgXml xml={xml} width="100%" height="100%" preserveAspectRatio={spot === 'sky' ? 'xMidYMid slice' : 'xMidYMid meet'} />
    </View>
  );
}
