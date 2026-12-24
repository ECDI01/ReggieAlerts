import React from 'react';
import { Image, Text, View } from 'react-native';
import { C, F, S } from '../lib/theme';

/**
 * Shows a blog post's text. Blog posts only ever hold a few simple tags (the website cleans
 * them when saved): p, h2, h3, ul, ol, li, blockquote, img, br, strong/b, em/i.
 */

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

/** Inline text with bold, italics and line breaks. */
function Inline({ html, style }: { html: string; style?: any }) {
  const parts: React.ReactNode[] = [];
  let bold = false;
  let ital = false;
  html.split(/(<\/?(?:strong|b|em|i)>|<br\s*\/?>)/i).forEach((bit, i) => {
    const t = bit.toLowerCase();
    if (t === '<strong>' || t === '<b>') bold = true;
    else if (t === '</strong>' || t === '</b>') bold = false;
    else if (t === '<em>' || t === '<i>') ital = true;
    else if (t === '</em>' || t === '</i>') ital = false;
    else if (/^<br/.test(t)) parts.push('\n');
    else if (bit) {
      const txt = decode(bit.replace(/<[^>]+>/g, ''));
      if (txt) parts.push(<Text key={i} style={{ fontWeight: bold ? '800' : undefined, fontStyle: ital ? 'italic' : 'normal' }}>{txt}</Text>);
    }
  });
  return <Text style={[{ fontSize: F.body, lineHeight: 25, color: C.text }, style]}>{parts}</Text>;
}

export function BlogHtml({ html }: { html: string }) {
  const blocks: React.ReactNode[] = [];
  const re = /<(p|h2|h3|ul|ol|blockquote)[^>]*>([\s\S]*?)<\/\1>|<img[^>]*src="([^"]+)"[^>]*>/gi;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(html))) {
    const tag = (m[1] || 'img').toLowerCase();
    const inner = m[2] || '';
    if (tag === 'img') {
      const alt = /alt="([^"]*)"/i.exec(m[0])?.[1] ?? '';
      blocks.push(<Image key={k++} source={{ uri: m[3] }} accessibilityLabel={decode(alt)} style={{ width: '100%', aspectRatio: 16 / 10, backgroundColor: C.hover }} resizeMode="cover" />);
    } else if (tag === 'h2' || tag === 'h3') {
      blocks.push(<Inline key={k++} html={inner} style={{ fontSize: tag === 'h2' ? F.title : F.large, lineHeight: tag === 'h2' ? 30 : 26, fontWeight: '900', marginTop: S.sm }} />);
    } else if (tag === 'ul' || tag === 'ol') {
      const items = inner.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) ?? [];
      blocks.push(
        <View key={k++} style={{ gap: 6 }}>
          {items.map((li, j) => (
            <View key={j} style={{ flexDirection: 'row', gap: 10 }}>
              {tag === 'ul' ? <View style={{ width: 6, height: 6, backgroundColor: C.red, marginTop: 10 }} /> : <Text style={{ fontWeight: '900', color: C.red, fontSize: F.body, lineHeight: 25 }}>{j + 1}.</Text>}
              <Inline html={li.replace(/<\/?li[^>]*>/gi, '')} style={{ flex: 1 }} />
            </View>
          ))}
        </View>,
      );
    } else if (tag === 'blockquote') {
      blocks.push(
        <View key={k++} style={{ borderLeftWidth: 4, borderLeftColor: C.red, paddingLeft: S.md }}>
          <Inline html={inner.replace(/<\/?p[^>]*>/gi, ' ')} style={{ fontStyle: 'italic' }} />
        </View>,
      );
    } else {
      // A paragraph may hold an image too.
      const img = /<img[^>]*src="([^"]+)"[^>]*>/i.exec(inner);
      if (img) blocks.push(<Image key={k++} source={{ uri: img[1] }} style={{ width: '100%', aspectRatio: 16 / 10, backgroundColor: C.hover }} resizeMode="cover" />);
      const text = inner.replace(/<img[^>]*>/gi, '');
      if (text.replace(/<[^>]+>/g, '').trim()) blocks.push(<Inline key={k++} html={text} />);
    }
  }
  if (!blocks.length && html.trim()) blocks.push(<Inline key={0} html={html} />);
  return <View style={{ gap: S.md }}>{blocks}</View>;
}
