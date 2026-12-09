import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { errorText } from './api';

/**
 * Loads data when the screen is shown (and again each time you come back to it).
 * Gives you data, loading, error and reload for pull-to-refresh.
 */
export function useLoad<T = any>(loader: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(
    async (pull = false) => {
      if (pull) setRefreshing(true);
      else if (!loaded.current) setLoading(true);
      try {
        const d = await run();
        setData(d);
        setError(null);
        loaded.current = true;
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [run],
  );

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, setData, loading, refreshing, error, reload, refresh: () => reload(true) };
}
