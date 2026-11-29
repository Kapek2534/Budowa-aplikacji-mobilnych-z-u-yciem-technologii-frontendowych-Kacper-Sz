import { useEffect } from 'react';

import { useFuelData } from '../state/FuelDataContext';
import { MessageBanner } from './MessageBanner';

const NOTICE_DURATION_MS = 3000;

export function NoticeBanner() {
  const { notice, clearNotice } = useFuelData();

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timeout = setTimeout(clearNotice, NOTICE_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [notice, clearNotice]);

  return notice ? <MessageBanner message={notice} type="success" /> : null;
}
