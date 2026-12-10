import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { colors } from '../lib/theme';

/**
 * Two-line chart: the current period in red and the previous period in grey.
 * Gaps (no data) are skipped; the line joins the points either side of them.
 */
export function LineChart({
  labels,
  now,
  before,
  nowLabel,
  beforeLabel,
  format,
  height = 200,
}: {
  labels: string[];
  now: (number | null)[];
  before: (number | null)[];
  nowLabel: string;
  beforeLabel: string;
  format: (v: number) => string;
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const GREY = '#9E9E9E';
  const left = 44;
  const right = 10;
  const top = 10;
  const bottom = 24;
  const vals = [...now, ...before].filter((v): v is number => v !== null && isFinite(v));
  const has = vals.length > 0;
  let lo = has ? Math.min(...vals) : 0;
  let hi = has ? Math.max(...vals) : 1;
  if (hi - lo < 1e-9) {
    lo = lo * 0.9;
    hi = hi * 1.1 || 1;
  }
  const pad = (hi - lo) * 0.15;
  lo = Math.max(0, lo - pad);
  hi = hi + pad;
  const w = Math.max(0, width - left - right);
  const h = height - top - bottom;
  const x = (i: number) => left + (labels.length > 1 ? (i / (labels.length - 1)) * w : w / 2);
  const y = (v: number) => top + h - ((v - lo) / (hi - lo)) * h;
  const path = (arr: (number | null)[]) =>
    arr
      .map((v, i) => (v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
      .filter(Boolean)
      .map((p, i) => (i ? 'L' : 'M') + p)
      .join(' ');
  // Show at most ~8 x labels so they don't overlap.
  const step = Math.max(1, Math.ceil(labels.length / 8));
  const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);

  return (
    <View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityLabel={`Chart. ${nowLabel} in red, ${beforeLabel} in grey.`}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {ticks.map((t, k) => (
              <G key={k}>
                <Line x1={left} x2={left + w} y1={y(t)} y2={y(t)} stroke={colors.line} strokeWidth={1} />
                <SvgText x={left - 6} y={y(t) + 4} fontSize={10} fill={colors.muted} textAnchor="end">
                  {format(t)}
                </SvgText>
              </G>
            ))}
            {labels.map((l, i) =>
              i % step === 0 || i === labels.length - 1 ? (
                <SvgText key={i} x={x(i)} y={height - 6} fontSize={10} fill={colors.muted} textAnchor="middle">
                  {l}
                </SvgText>
              ) : null,
            )}
            <Path d={path(before)} stroke={GREY} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {before.map((v, i) => (v === null ? null : <Circle key={`b${i}`} cx={x(i)} cy={y(v)} r={3} fill={GREY} />))}
            <Path d={path(now)} stroke={colors.magenta} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {now.map((v, i) => (v === null ? null : <Circle key={`n${i}`} cx={x(i)} cy={y(v)} r={3.5} fill={colors.magenta} />))}
          </Svg>
        ) : null}
        {!has ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.muted }}>No fill-ups in this period yet.</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 6, justifyContent: 'center' }}>
        <Legend color={colors.magenta} label={nowLabel} />
        <Legend color={GREY} label={beforeLabel} />
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 18, height: 3, backgroundColor: color }} />
      <Text style={{ fontSize: 12, color: colors.text }}>{label}</Text>
    </View>
  );
}
