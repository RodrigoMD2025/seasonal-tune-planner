export const SEASON_STORAGE_KEY = 'seasonal-tune-planner:season';

export type SeasonId = 'natal' | 'carnaval' | 'sao-joao';
export type SeasonName = 'Natal' | 'Carnaval' | 'São João';
export type PlaylistFilter = 'Mesclada' | `100% ${SeasonName}`;

export interface SeasonLoginTheme {
  panelClass: string;
  glowPrimaryClass: string;
  glowSecondaryClass: string;
  buttonClass: string;
  mobileIconWrapperClass: string;
  mobileIconClass: string;
  inputClass: string;
  inputIconClass: string;
  selectedOptionClass: string;
  focusRingClass: string;
}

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
  loginTheme: SeasonLoginTheme;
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
    loginTheme: {
      panelClass: 'bg-gradient-to-br from-emerald-800 via-emerald-900 to-green-950',
      glowPrimaryClass: 'bg-white/5',
      glowSecondaryClass: 'bg-amber-300/10',
      buttonClass: 'bg-gradient-christmas shadow-christmas focus-visible:ring-emerald-500',
      mobileIconWrapperClass: 'from-emerald-500/20 to-emerald-500/5 ring-emerald-500/20',
      mobileIconClass: 'text-emerald-700 dark:text-emerald-400',
      inputClass: 'border-emerald-600/40 bg-emerald-100 transition-colors focus-visible:border-emerald-600 focus-visible:ring-emerald-600 dark:border-emerald-500/40 dark:bg-emerald-900/40 dark:focus-visible:border-emerald-400 dark:focus-visible:ring-emerald-400',
      inputIconClass: 'text-emerald-700/80 dark:text-emerald-400/80',
      selectedOptionClass: 'border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600/30',
      focusRingClass: 'focus-within:ring-emerald-600',
    },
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
    loginTheme: {
      panelClass: 'bg-gradient-to-br from-purple-800 via-fuchsia-900 to-indigo-950',
      glowPrimaryClass: 'bg-amber-300/10',
      glowSecondaryClass: 'bg-fuchsia-400/10',
      buttonClass: 'bg-gradient-to-br from-purple-700 to-fuchsia-600 shadow-lg shadow-fuchsia-950/25 hover:brightness-110 focus-visible:ring-fuchsia-400',
      mobileIconWrapperClass: 'from-fuchsia-500/20 to-purple-500/5 ring-fuchsia-500/20',
      mobileIconClass: 'text-fuchsia-700 dark:text-fuchsia-400',
      inputClass: 'border-fuchsia-600/40 bg-fuchsia-200 transition-colors focus-visible:border-fuchsia-600 focus-visible:ring-fuchsia-600 dark:border-fuchsia-500/40 dark:bg-fuchsia-900/40 dark:focus-visible:border-fuchsia-400 dark:focus-visible:ring-fuchsia-400',
      inputIconClass: 'text-fuchsia-700/80 dark:text-fuchsia-400/80',
      selectedOptionClass: 'border-fuchsia-600 bg-fuchsia-500/10 ring-1 ring-fuchsia-600/30',
      focusRingClass: 'focus-within:ring-fuchsia-500',
    },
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
    loginTheme: {
      panelClass: 'bg-gradient-to-br from-red-900 via-orange-900 to-amber-950',
      glowPrimaryClass: 'bg-amber-300/15',
      glowSecondaryClass: 'bg-yellow-400/10',
      buttonClass: 'bg-gradient-to-br from-red-800 to-orange-700 shadow-lg shadow-orange-950/25 hover:brightness-110 focus-visible:ring-orange-400',
      mobileIconWrapperClass: 'from-orange-500/20 to-red-500/5 ring-orange-500/20',
      mobileIconClass: 'text-orange-700 dark:text-orange-400',
      inputClass: 'border-orange-600/40 bg-orange-200 transition-colors focus-visible:border-orange-600 focus-visible:ring-orange-600 dark:border-orange-500/40 dark:bg-orange-900/40 dark:focus-visible:border-orange-400 dark:focus-visible:ring-orange-400',
      inputIconClass: 'text-orange-700/80 dark:text-orange-400/80',
      selectedOptionClass: 'border-orange-600 bg-orange-500/10 ring-1 ring-orange-600/30',
      focusRingClass: 'focus-within:ring-orange-600',
    },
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
