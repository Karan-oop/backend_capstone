import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';

/**
 * GET a URL and track { data, loading, error }. Re-runs when the URL changes.
 * Pass null to skip. `reload()` refetches.
 */
export function useApi(url) {
  const [state, setState] = useState({ data: null, loading: !!url, error: '' });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api
      .get(url)
      .then(({ data }) => !cancelled && setState({ data, loading: false, error: '' }))
      .catch((e) => !cancelled && setState({ data: null, loading: false, error: errMsg(e), status: e.response?.status }));
    return () => { cancelled = true; };
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
}
