import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { File } from 'expo-file-system';
import { Button, Loading, Notice } from '../components/ui';
import { downloadToCache, saveFile } from '../lib/download';
import { colors, space } from '../lib/theme';

// The web view's type file doesn't match this React version's types yet; the component itself works.
const WV = WebView as unknown as React.ComponentType<any>;

/**
 * Shows a PDF (logbook PDFs) inside the app, page by page, with a Download button.
 * Params: path (website path or full URL), name (file name), title (screen title).
 */
export default function PdfViewer() {
  const { path, name, title } = useLocalSearchParams<{ path: string; name?: string; title?: string }>();
  const fileName = String(name || 'logbook.pdf');
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [viewError, setViewError] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const f = await downloadToCache(String(path), fileName);
        const b64 = await f.base64();
        if (!live) return;
        setFile(f);
        setData(b64);
      } catch (e: any) {
        if (live) setError(e?.message ?? 'Could not load the PDF.');
      }
    })();
    return () => {
      live = false;
    };
  }, [path, fileName]);

  // pdf.js draws each page onto the screen (Android's web view can't show PDFs by itself).
  const html = useMemo(() => {
    if (!data) return '';
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=4">
<style>html,body{margin:0;background:#e8e8e8;font-family:-apple-system,Roboto,sans-serif}#p{display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px}
canvas{background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.25);width:100%;height:auto}.m{padding:30px;text-align:center;color:#444}</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script></head><body><div id="p"><p class="m">Loading…</p></div><script>
(function(){
var send=function(m){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(m);};
if(!window.pdfjsLib){send('error');return;}
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
var raw=atob(${JSON.stringify(data)}),bytes=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
var box=document.getElementById('p');
pdfjsLib.getDocument({data:bytes}).promise.then(function(doc){
  box.innerHTML='';var chain=Promise.resolve();
  for(var n=1;n<=doc.numPages;n++){(function(n){chain=chain.then(function(){return doc.getPage(n);}).then(function(pg){
    var w=box.clientWidth-20,base=pg.getViewport({scale:1}),r=Math.min(window.devicePixelRatio||1,3);
    var vp=pg.getViewport({scale:(w/base.width)*r});var c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;box.appendChild(c);
    return pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;});})(n);}
  return chain;}).then(function(){send('ok');}).catch(function(){send('error');});
})();
</script></body></html>`;
  }, [data]);

  const download = async () => {
    if (!file) return;
    setSaving(true);
    setSaved(null);
    try {
      const direct = await saveFile(file, fileName);
      if (direct) setSaved(`Saved ${fileName}.`);
    } catch (e: any) {
      setError(e?.message ?? 'Could not save the PDF.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#E8E8E8' }}>
      <Stack.Screen options={{ title: String(title || 'Logbook PDF') }} />
      {error ? (
        <View style={{ padding: space.lg }}>
          <Notice text={error} />
        </View>
      ) : !data ? (
        <Loading text="Getting your PDF…" />
      ) : viewError ? (
        <View style={{ padding: space.lg }}>
          <Notice kind="info" text="The PDF couldn't be shown here, but you can still download it." />
        </View>
      ) : (
        <WV
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://reggiealerts.com.au/' }}
          javaScriptEnabled
          setSupportMultipleWindows={false}
          onMessage={(e: any) => setViewError(e?.nativeEvent?.data === 'error')}
          style={{ flex: 1, backgroundColor: '#E8E8E8' }}
        />
      )}
      <View style={{ padding: space.md, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line }}>
        {saved ? <Notice kind="ok" text={saved} /> : null}
        <Button title="Download" icon="download-outline" busy={saving} disabled={!file} onPress={download} style={{ marginBottom: 0 }} />
      </View>
    </View>
  );
}
