import Constants from 'expo-constants';
import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

// The web view's type file doesn't match this React version's types yet; the component itself works.
const WV = WebView as unknown as React.ComponentType<any>;
import { colors, radius } from '../lib/theme';

/**
 * A map (OpenStreetMap, drawn with Leaflet, the same as the website).
 * No map account or key needed.
 *
 * - markers: "last" (or "stolen") is the Reggie eye: red ring, white ring, black centre,
 *            like the dot in the logo. "sighting" is a small black dot.
 * - lines:   dashed routes, e.g. a stolen car's sightings in order.
 * - pick:    a pin the person can move. Tapping the map or dragging the pin calls onPick.
 */
export type MapMarker = { id: string; lat: number; lng: number; title?: string; sub?: string; kind?: 'last' | 'stolen' | 'sighting' };
export type MapLine = { points: [number, number][] };
export type MapHandle = { setPick: (lat: number, lng: number) => void };

type Props = {
  center?: { lat: number; lng: number; zoom?: number } | null;
  markers?: MapMarker[];
  lines?: MapLine[];
  pick?: { lat: number; lng: number } | null;
  onPick?: (p: { lat: number; lng: number }) => void;
  onMarkerPress?: (id: string) => void;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

const siteOrigin = (() => {
  const base = String((Constants.expoConfig?.extra as any)?.apiBase ?? 'https://reggiealerts.com.au/');
  const m = base.match(/^https?:\/\/[^/]+/);
  return m ? m[0] + '/' : 'https://reggiealerts.com.au/';
})();

const valid = (lat: any, lng: any) => Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && !(Number(lat) === 0 && Number(lng) === 0);

export const Map = forwardRef<MapHandle, Props>(function Map(
  { center, markers = [], lines = [], pick, onPick, onMarkerPress, height = 260, style },
  ref,
) {
  const web = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    setPick: (lat: number, lng: number) => web.current?.injectJavaScript(`window.setPick(${Number(lat)},${Number(lng)},true);true;`),
  }));

  // The page is rebuilt only when the pins or lines change, not when the movable pin moves.
  const html = useMemo(() => {
    const data = {
      center: center && valid(center.lat, center.lng) ? center : { lat: -16.92, lng: 145.77, zoom: 12 },
      markers: markers.filter((m) => valid(m.lat, m.lng)),
      lines: lines.map((l) => l.points.filter((p) => valid(p[0], p[1]))).filter((p) => p.length > 1),
      pick: pick && valid(pick.lat, pick.lng) ? pick : null,
      picking: !!onPick,
      red: colors.magenta,
    };
    return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<style>html,body,#m{margin:0;height:100%;background:#e8e8e8;font-family:-apple-system,Roboto,sans-serif}
.eye{box-sizing:border-box;border-radius:50%;background:#0b0b0b;box-shadow:inset 0 0 0 3px #fff,0 1px 5px rgba(0,0,0,.45)}.dot{box-sizing:border-box;border-radius:50%;background:#0b0b0b;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.leaflet-popup-content{margin:10px 12px;font-size:14px;line-height:1.35}.leaflet-popup-content b{font-size:15px}</style>
</head><body><div id="m"></div><script>
var D=${JSON.stringify(data).replace(/</g, '\\u003c')};
function send(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function eye(s){return L.divIcon({className:'',html:'<div class="eye" style="width:'+s+'px;height:'+s+'px;border:'+Math.round(s/6)+'px solid '+D.red+'"></div>',iconSize:[s,s],iconAnchor:[s/2,s/2],popupAnchor:[0,-s/2]});}
function dot(){return L.divIcon({className:'',html:'<div class="dot" style="width:14px;height:14px"></div>',iconSize:[14,14],iconAnchor:[7,7],popupAnchor:[0,-7]});}
var map=L.map('m',{zoomControl:true,attributionControl:true}).setView([D.center.lat,D.center.lng],D.center.zoom||12);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
var bounds=[];
D.lines.forEach(function(p){L.polyline(p,{color:'#0b0b0b',weight:3,opacity:.75,dashArray:'8 7'}).addTo(map);p.forEach(function(x){bounds.push(x);});});
D.markers.forEach(function(m){
  var mk=L.marker([m.lat,m.lng],{icon:m.kind==='sighting'?dot():eye(30),zIndexOffset:m.kind==='sighting'?0:500}).addTo(map);
  if(m.title||m.sub)mk.bindPopup('<b>'+esc(m.title)+'</b>'+(m.sub?'<br>'+esc(m.sub):''));
  mk.on('click',function(){send({type:'marker',id:m.id});});
  bounds.push([m.lat,m.lng]);
});
var pin=null;
window.setPick=function(lat,lng,pan){
  if(!pin){pin=L.marker([lat,lng],{draggable:true,icon:eye(34),zIndexOffset:1000}).addTo(map);
    pin.on('dragend',function(){var p=pin.getLatLng();send({type:'pick',lat:p.lat,lng:p.lng});});}
  else pin.setLatLng([lat,lng]);
  if(pan)map.setView([lat,lng],Math.max(map.getZoom(),16));
};
if(D.picking){map.on('click',function(e){window.setPick(e.latlng.lat,e.latlng.lng,false);send({type:'pick',lat:e.latlng.lat,lng:e.latlng.lng});});}
if(D.pick){window.setPick(D.pick.lat,D.pick.lng,false);map.setView([D.pick.lat,D.pick.lng],16);}
else if(bounds.length>1)map.fitBounds(bounds,{padding:[30,30],maxZoom:15});
else if(bounds.length===1)map.setView(bounds[0],15);
</script></body></html>`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers), JSON.stringify(lines), center?.lat, center?.lng, !!onPick]);

  return (
    <View style={[{ height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.line }, style]}>
      <WV
        ref={web}
        originWhitelist={['*']}
        source={{ html, baseUrl: siteOrigin }}
        nestedScrollEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        javaScriptEnabled
        onMessage={(e: any) => {
          try {
            const m = JSON.parse(e.nativeEvent.data);
            if (m.type === 'pick' && onPick) onPick({ lat: Number(m.lat), lng: Number(m.lng) });
            if (m.type === 'marker' && onMarkerPress) onMarkerPress(String(m.id));
          } catch {
            // Ignore anything else the page sends.
          }
        }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
    </View>
  );
});
