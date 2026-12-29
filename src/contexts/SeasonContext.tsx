import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  DEFAULT_SEASON_ID,
  SEASONS,
  SEASON_STORAGE_KEY,
  isSeasonId,
  type SeasonConfig,
  type SeasonId,
} from '@/config/seasons';

interface SeasonContextType {
  seasonId: SeasonId;
  season: SeasonConfig;
  setSeasonId: (seasonId: SeasonId) => void;
}

const SeasonContext = createContext<SeasonContextType | undefined>(undefined);

const getStoredSeasonId = (): SeasonId => {
  try {
    const stored = window.localStorage.getItem(SEASON_STORAGE_KEY);
    return isSeasonId(stored) ? stored : DEFAULT_SEASON_ID;
  } catch {
    return DEFAULT_SEASON_ID;
  }
};

export const useSeason = () => {
  const context = useContext(SeasonContext);
  if (context === undefined) {
    throw new Error('useSeason must be used within a SeasonProvider');
  }
  return context;
};

export const SeasonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [seasonId, setSeasonIdState] = useState<SeasonId>(getStoredSeasonId);

  const setSeasonId = useCallback((nextSeasonId: SeasonId) => {
    if (!isSeasonId(nextSeasonId)) return;
    setSeasonIdState(nextSeasonId);
    try {
      window.localStorage.setItem(SEASON_STORAGE_KEY, nextSeasonId);
    } catch {
      // A seleção continua válida durante a sessão mesmo sem acesso ao localStorage.
    }
  }, []);

  const season = SEASONS[seasonId];

  const value = useMemo(
    () => ({ seasonId, season, setSeasonId }),
    [seasonId, season, setSeasonId],
  );

  return (
    <SeasonContext.Provider value={value}>
      {children}
    </SeasonContext.Provider>
  );
};
