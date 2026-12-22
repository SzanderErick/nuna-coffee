'use client';

import { useEffect } from 'react';

export function useVisibilityRefetch(onVisible: () => void): void {
  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'visible') onVisible();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [onVisible]);
}
