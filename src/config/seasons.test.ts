import {
  SEASONS,
  SEASON_LIST,
  getAdoptionPlaylist,
  isAdoptionBroadcast,
  isSeasonId,
} from './seasons';

describe('season configuration', () => {
  test('maps each season to its own schedules collection and full playlist label', () => {
    expect(SEASON_LIST).toHaveLength(3);
    expect(SEASONS.natal.schedulesCollection).toBe('schedules_natal');
    expect(SEASONS.carnaval.schedulesCollection).toBe('schedules_carnaval');
    expect(SEASONS['sao-joao'].schedulesCollection).toBe('schedules_sao_joao');
    expect(SEASONS.natal.fullPlaylist).toBe('100% Natal');
    expect(SEASONS.carnaval.fullPlaylist).toBe('100% Carnaval');
    expect(SEASONS['sao-joao'].fullPlaylist).toBe('100% São João');
  });

  test('validates season identifiers and falls back safely', () => {
    expect(isSeasonId('natal')).toBe(true);
    expect(isSeasonId('carnaval')).toBe(true);
    expect(isSeasonId('sao-joao')).toBe(true);
    expect(isSeasonId('pascoa')).toBe(false);
    expect(isSeasonId(null)).toBe(false);
  });

  test('recognizes adoption playlists only for the selected season', () => {
    const carnaval = SEASONS.carnaval;

    expect(isAdoptionBroadcast('Mesclada', carnaval)).toBe(true);
    expect(isAdoptionBroadcast('100% Carnaval', carnaval)).toBe(true);
    expect(isAdoptionBroadcast('100% Natal', carnaval)).toBe(false);
    expect(isAdoptionBroadcast('Instrumental', carnaval)).toBe(false);
    expect(isAdoptionBroadcast('  Mesclada  ', carnaval)).toBe(true);

    expect(getAdoptionPlaylist('Mesclada', carnaval)).toBe('Mesclada');
    expect(getAdoptionPlaylist('100% Carnaval', carnaval)).toBe('100% Carnaval');
    expect(getAdoptionPlaylist('100% Natal', carnaval)).toBeNull();
  });

  test('defines distinct seasonal login themes', () => {
    expect(SEASONS.natal.loginTheme.panelClass).toContain('from-emerald-800');
    expect(SEASONS.carnaval.loginTheme.panelClass).toContain('from-purple-800');
    expect(SEASONS['sao-joao'].loginTheme.panelClass).toContain('from-red-900');

    const panelClasses = new Set(SEASON_LIST.map(season => season.loginTheme.panelClass));
    expect(panelClasses.size).toBe(3);

    const buttonClasses = new Set(SEASON_LIST.map(season => season.loginTheme.buttonClass));
    expect(buttonClasses.size).toBe(3);

    const inputClasses = new Set(SEASON_LIST.map(season => season.loginTheme.inputClass));
    expect(inputClasses.size).toBe(3);
    expect(SEASONS.carnaval.loginTheme.inputClass).toContain('bg-fuchsia-200');
    expect(SEASONS['sao-joao'].loginTheme.inputClass).toContain('bg-orange-200');
  });
});
