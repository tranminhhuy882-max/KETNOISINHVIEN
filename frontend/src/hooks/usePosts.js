import { useCallback, useEffect, useState } from 'react';
import { postService } from '../services/api.js';

export function usePosts(initialType = 'ride') {
  const [type, setType] = useState(initialType);
  const [filters, setFilters] = useState({ from: '', to: '', date: '' });
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(
    async (nextType = type, nextFilters = filters) => {
      setLoading(true);
      setError('');
      try {
        const res = await postService.list({ type: nextType, ...nextFilters });
        setPosts(res.posts || []);
      } catch (e) {
        setError(e.message || 'Không tải được danh sách tin');
      } finally {
        setLoading(false);
      }
    },
    [type, filters],
  );

  useEffect(() => {
    load(type, filters);
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  const search = (e) => {
    e?.preventDefault();
    load(type, filters);
  };

  const reset = () => {
    const empty = { from: '', to: '', date: '' };
    setFilters(empty);
    load(type, empty);
  };

  return { type, setType, filters, setFilters, posts, loading, error, search, reset, reload: () => load(type, filters) };
}
