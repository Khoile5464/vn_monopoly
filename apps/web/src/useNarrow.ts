import { useEffect, useState } from 'react';

/** Màn hình hẹp (điện thoại dọc): bảng hành động chuyển ra dưới bàn cờ. Khớp @media trong styles.css. */
export const NARROW_QUERY = '(max-width: 760px)';

export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}
