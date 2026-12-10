import type { MapLine, MapMarker } from '../components/Map';
import { ago } from './helpers';

const has = (lat: any, lng: any) => lat !== null && lat !== undefined && lng !== null && lng !== undefined && lat !== '' && lng !== '';

/**
 * Pins and trail for one stolen car: the Reggie eye where it was last seen
 * (or the last known location if nobody has seen it yet), small black dots for
 * earlier sightings, and a dashed line joining them oldest to newest.
 * `sightings` comes newest first, as the website sends them.
 */
export function trackOf(v: any, key: string, title?: string): { markers: MapMarker[]; lines: MapLine[] } {
  const markers: MapMarker[] = [];
  const desc = [v.year, v.colour, v.make, v.model].filter(Boolean).join(' ');
  const label = title ?? [v.rego, v.state].filter(Boolean).join(' · ');
  const seen: any[] = (v.sightings ?? []).filter((x: any) => has(x.lat, x.lng));
  const known = has(v.lat, v.lng);
  if (seen[0]) {
    const s = seen[0];
    markers.push({ id: key, lat: Number(s.lat), lng: Number(s.lng), title: label, sub: [desc, `Last seen ${ago(s.seen_at)}`, s.note].filter(Boolean).join('\n'), kind: 'last' });
  } else if (known) {
    markers.push({ id: key, lat: Number(v.lat), lng: Number(v.lng), title: label, sub: [desc, 'Last known location'].filter(Boolean).join('\n'), kind: 'last' });
  }
  seen.slice(1).forEach((s: any) =>
    markers.push({ id: `${key}-${s.id}`, lat: Number(s.lat), lng: Number(s.lng), title: label, sub: [`Seen ${ago(s.seen_at)}`, s.note].filter(Boolean).join('\n'), kind: 'sighting' }),
  );
  if (seen.length && known) {
    markers.push({ id: `${key}-start`, lat: Number(v.lat), lng: Number(v.lng), title: label, sub: 'Where it was taken from', kind: 'sighting' });
  }
  const points: [number, number][] = seen.map((s: any) => [Number(s.lat), Number(s.lng)] as [number, number]).reverse();
  if (seen.length && known) points.unshift([Number(v.lat), Number(v.lng)]);
  return { markers, lines: points.length > 1 ? [{ points }] : [] };
}

/** True if a car has anything to show on a map. */
export function hasTrack(v: any) {
  return has(v?.lat, v?.lng) || (v?.sightings ?? []).some((s: any) => has(s.lat, s.lng));
}
