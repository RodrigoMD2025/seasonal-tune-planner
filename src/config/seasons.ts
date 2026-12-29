export const SEASON_STORAGE_KEY = 'seasonal-tune-planner:season';

export type SeasonId = 'natal' | 'carnaval' | 'sao-joao';
export type SeasonName = 'Natal' | 'Carnaval' | 'São João';
export type PlaylistFilter = 'Mesclada' | `100% ${SeasonName}`;

export interface SeasonConfig {
  id: SeasonId;
  name: SeasonName;
  emoji: string;
  schedulesCollection: string;
  fullPlaylist: `100% ${SeasonName}`;
  playlistContextLabel: string;
  playlistDescription: string;
  mixedPlaylistDescription: string;
  programLabel: string;
  programsLabel: string;
  systemTitle: string;
  loginHeadingLine: string;
}

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  natal: {
    id: 'natal',
    name: 'Natal',
    emoji: '🎄',
    schedulesCollection: 'schedules_natal',
    fullPlaylist: '100% Natal',
    playlistContextLabel: 'playlist natalina',
    playlistDescription: 'Músicas de Natal',
    mixedPlaylistDescription: 'Mesclada (Repertório base + Músicas de Natal)',
    programLabel: 'Programação Natalina',
    programsLabel: 'programações natalinas',
    systemTitle: '🎄 Sistema de Playlists Natalinas',
    loginHeadingLine: 'de playlists natalinas',
  },
  carnaval: {
    id: 'carnaval',
    name: 'Carnaval',
    emoji: '🎭',
    schedulesCollection: 'schedules_carnaval',
    fullPlaylist: '100% Carnaval',
    playlistContextLabel: 'playlist de Carnaval',
    playlistDescription: 'Músicas de Carnaval',
    mixedPlaylistDescription: 'Mesclada (Repertório base + Músicas de Carnaval)',
    programLabel: 'Programação de Carnaval',
    programsLabel: 'programações de Carnaval',
    systemTitle: '🎭 Sistema de Playlists de Carnaval',
    loginHeadingLine: 'de playlists de Carnaval',
  },
  'sao-joao': {
    id: 'sao-joao',
    name: 'São João',
    emoji: '🌽',
    schedulesCollection: 'schedules_sao_joao',
    fullPlaylist: '100% São João',
    playlistContextLabel: 'playlist de São João',
    playlistDescription: 'Músicas de São João',
    mixedPlaylistDescription: 'Mesclada (Repertório base + Músicas de São João)',
    programLabel: 'Programação de São João',
    programsLabel: 'programações de São João',
    systemTitle: '🌽 Sistema de Playlists de São João',
    loginHeadingLine: 'de playlists de São João',
  },
};

export const SEASON_IDS: SeasonId[] = ['natal', 'carnaval', 'sao-joao'];
export const SEASON_LIST: SeasonConfig[] = SEASON_IDS.map((seasonId) => SEASONS[seasonId]);
export const DEFAULT_SEASON_ID: SeasonId = 'natal';

export const isSeasonId = (value: unknown): value is SeasonId =>
  typeof value === 'string' && value in SEASONS;

export const isAdoptionBroadcast = (
  broadcast: string | undefined,
  season: SeasonConfig,
): boolean => {
  const normalized = broadcast?.trim();
  return normalized === 'Mesclada' || normalized === season.fullPlaylist;
};

export const getAdoptionPlaylist = (
  broadcast: string | undefined,
  season: SeasonConfig,
): PlaylistFilter | null => {
  const normalized = broadcast?.trim();
  if (normalized === 'Mesclada') return 'Mesclada';
  if (normalized === season.fullPlaylist) return season.fullPlaylist;
  return null;
};
