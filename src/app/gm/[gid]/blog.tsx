import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback } from 'react';
import { Image, Text, View } from 'react-native';
import { Btn, Card, Empty, ErrorBox, Loading, Screen, Tag } from '../../../components/ui';
import { api } from '../../../lib/api';
import { C, F, S } from '../../../lib/theme';
import { useLoad } from '../../../lib/useLoad';

type Post = { id: number; title: string; cover: string; cat: string; date: string; status: string; author: string; views30: number; likes: number; comments: number; hidden: boolean };

export default function GmBlog() {
  const { gid } = useLocalSearchParams<{ gid: string }>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<{ items: Post[] }>(() => api.get(`groups/manage/${gid}/blog`), [gid]);
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  return (
    <Screen back title="Blog" refreshing={refreshing} onRefresh={pull} footer={<Btn icon="edit-3" label="Write a post" onPress={() => router.push({ pathname: '/gm/[gid]/post', params: { gid } })} />}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.items.length ? <Empty icon="book-open" title="No blog posts yet" body="Share build diaries, event write-ups and club news. Posts show on your group page and in the Reggie blog." /> : null}
      {data?.items.map((p) => (
        <Card key={p.id} onPress={() => router.push({ pathname: '/gm/[gid]/post', params: { gid, id: String(p.id) } })} accessibilityLabel={`Edit ${p.title}`}>
          <View style={{ flexDirection: 'row', gap: S.md }}>
            {p.cover ? <Image source={{ uri: p.cover }} style={{ width: 84, height: 60, backgroundColor: C.hover }} /> : null}
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {p.status !== 'publish' ? <Tag label="DRAFT" /> : null}
                {p.hidden ? <Tag label="HIDDEN BY REGGIE" kind="red" /> : null}
              </View>
              <Text style={{ fontWeight: '900', color: C.text, fontSize: F.body }} numberOfLines={2}>
                {p.title}
              </Text>
              <Text style={{ fontSize: 12, color: C.sub }}>
                {p.cat} · {p.date} · {p.author}
              </Text>
              <Text style={{ fontSize: 12, color: C.sub }}>
                {p.views30} views (30 days) · {p.likes} likes · {p.comments} comments
              </Text>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
