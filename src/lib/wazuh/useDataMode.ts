'use client';

import { useState, useEffect, useCallback } from 'react';

export type DataMode = 'live' | 'mock';

const STORAGE_KEY = 'wazuh_data_mode';

export function useDataMode() {
  const [dataMode, setDataModeState] = useState<DataMode>('live');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'mock' || stored === 'live') {
        setDataModeState(stored);
      }
    } catch {
      // localStorage unavailable in some contexts
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const setDataMode = useCallback((mode: DataMode) => {
    setDataModeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  const toggleDataMode = useCallback(() => {
    setDataModeState((prev) => {
      const next = prev === 'live' ? 'mock' : 'live';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return {
    dataMode,
    setDataMode,
    toggleDataMode,
    isLoaded,
    isMock: dataMode === 'mock',
  };
}
