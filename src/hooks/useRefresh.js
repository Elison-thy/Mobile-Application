import { useState, useCallback } from "react";
export default function useRefresh(fetcher) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await fetcher(); } finally { setRefreshing(false); }
  }, [fetcher]);
  return { refreshing, onRefresh };
}
