import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { C, F } from '../lib/theme';

/** Simple bar chart: one bar per point, value labels on the tallest bars. */
export function BarChart({ points, height = 170, format, accessibilityLabel }: { points: { label: string; value: number }[]; height?: number; format: (n: number) => string; accessibilityLabel: string }) {
  const [w, setW] = React.useState(0);
  const max = Math.max(0, ...points.map((p) => p.value));
  const top = 18;
  const bottom = 22;
  const chartH = height - top - bottom;
  const n = points.length || 1;
  const slot = w / n;
  const bw = Math.max(4, Math.min(28, slot * 0.6));
  if (!points.length) return null;
  return (
    <View accessible accessibilityLabel={accessibilityLabel} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={top + chartH} y2={top + chartH} stroke={C.line} strokeWidth={1.5} />
          {points.map((p, i) => {
            const h = max > 0 ? (p.value / max) * chartH : 0;
            const x = i * slot + (slot - bw) / 2;
            const y = top + chartH - h;
            return (
              <React.Fragment key={i}>
                <Rect x={x} y={y} width={bw} height={Math.max(h, p.value > 0 ? 2 : 0)} fill={p.value === max && max > 0 ? C.red : C.black} />
                {p.value === max && max > 0 ? (
                  <SvgText x={x + bw / 2} y={y - 5} fontSize={10} fontWeight="bold" fill={C.text} textAnchor="middle">
                    {format(p.value)}
                  </SvgText>
                ) : null}
                <SvgText x={x + bw / 2} y={height - 6} fontSize={10} fill={C.sub} textAnchor="middle">
                  {p.label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      ) : null}
      {max === 0 ? <Text style={{ position: 'absolute', top: height / 2 - 10, alignSelf: 'center', fontSize: F.small, color: C.sub }}>Nothing recorded yet</Text> : null}
    </View>
  );
}
