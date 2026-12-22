import { useCallback, useState } from 'react';

/** Runs a screen's requests, keeping the loading state and a message if one fails. */
export function useRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (action: () => Promise<void>, failure: string): Promise<boolean> => {
    setLoading(true);
    setError('');
    try {
      await action();
      return true;
    } catch {
      setError(failure);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, run };
}
