// Community-recommended Matchmaker duos (hand-maintained, not generated).
// No source publishes a ranked list, so duos are ranked by how many
// independent sources recommend them (re-checked 2026-12-09):
//   dexerto   — https://www.dexerto.com/wikis/ball-x-pit/best-ball-x-pit-character-combinations/ (2026-11-12, incl. Risen Ballbylon)
//   screenrant — https://screenrant.com/ball-x-pit-best-character-combinations-matchmaker/ (2025-10-22)
//   steam     — https://steamcommunity.com/app/2062430/discussions/0/624436409753066508/ (2025-10, one mention per poster)
// Pairs the Matchmaker forbids (Character.cannotPair, game data) are left
// out even when a source recommends them: Dexerto's The Sentinel x The Shade.
// src/character-duos.test.ts enforces that.
import { getLocale } from './i18n';

export type DuoSource = 'dexerto' | 'screenrant' | 'steam';

export const DUO_SOURCE_LABEL: Record<DuoSource, string> = {
  dexerto: 'Dexerto',
  screenrant: 'ScreenRant',
  steam: 'Steam',
};

export interface Duo {
  pair: readonly [string, string];
  sources: readonly DuoSource[];
  note: { en: string; fr: string };
}

export const DUOS: readonly Duo[] = [
  { pair: ['the-cohabitants', 'the-flagellant'], sources: ['dexerto', 'screenrant', 'steam'],
    note: { en: 'Floods the screen with balls; great with on-hit effects.', fr: 'Inonde l’écran de boules ; excellent avec les effets au contact.' } },
  { pair: ['the-makeshift-sisyphus', 'the-embedded'], sources: ['dexerto', 'screenrant'],
    note: { en: 'Area and status build; Earthquake + Poison evolve into Swamp.', fr: 'Build zone et altérations ; Séisme + Poison donnent Marécage.' } },
  { pair: ['the-shade', 'the-physicist'], sources: ['dexerto', 'steam'],
    note: { en: 'Gravity pulls balls behind enemies: chained critical backstabs.', fr: 'La gravité ramène les boules derrière les ennemis : coups dans le dos critiques en série.' } },
  { pair: ['the-itchy-finger', 'the-shieldbearer'], sources: ['dexerto', 'steam'],
    note: { en: 'The fire rate feeds the shield bounces.', fr: 'La cadence de tir alimente les rebonds sur le bouclier.' } },
  { pair: ['the-makeshift-sisyphus', 'the-empty-nester'], sources: ['screenrant'],
    note: { en: 'Multiple copies of special balls, each with ×4 area damage.', fr: 'Plusieurs copies des boules spéciales, chacune avec dégâts de zone ×4.' } },
  { pair: ['the-potager', 'the-makeshift-sisyphus'], sources: ['dexerto'],
    note: { en: 'One fused shot of every special ball, multiplied by Sisyphus.', fr: 'Un tir qui fusionne toutes les boules spéciales, multiplié par le Sisyphe.' } },
  { pair: ['the-tunneller', 'the-makeshift-sisyphus'], sources: ['dexerto'],
    note: { en: 'Wrapping keeps area balls bouncing to stack statuses.', fr: 'Le passage d’un bord à l’autre garde les boules de zone en jeu pour cumuler les altérations.' } },
  { pair: ['the-juggler', 'the-makeshift-sisyphus'], sources: ['steam'],
    note: { en: 'Lobbed area balls land in the back line.', fr: 'Les boules de zone lobées tombent sur l’arrière-garde.' } },
  { pair: ['the-itchy-finger', 'the-repentant'], sources: ['screenrant'],
    note: { en: 'Both strong alone; Burn + Freeze evolve into Frozen Flame.', fr: 'Forts tous les deux seuls ; Brûlure + Gel donnent Flamme gelée.' } },
  { pair: ['the-shieldbearer', 'the-spendthrift'], sources: ['screenrant'],
    note: { en: 'Close range: the whole volley bounces off the shield.', fr: 'Au contact : toute la salve rebondit sur le bouclier.' } },
  { pair: ['the-repentant', 'the-physicist'], sources: ['dexerto'],
    note: { en: 'Rebound build; gravity adds bounces.', fr: 'Build rebonds ; la gravité ajoute des rebonds.' } },
  { pair: ['the-carouser', 'the-repentant'], sources: ['dexerto'],
    note: { en: 'Orbiting balls keep on-hit and charm effects running.', fr: 'Les boules en orbite entretiennent les effets au contact et le charme.' } },
  { pair: ['the-right-hand-man', 'the-repentant'], sources: ['dexerto'],
    note: { en: 'Rebounds pay twice: right-wall double damage plus per-bounce damage.', fr: 'Les rebonds paient deux fois : dégâts doublés au mur droit plus bonus par rebond.' } },
  { pair: ['the-hoary-hoarder', 'the-empty-nester'], sources: ['dexerto'],
    note: { en: 'Two balls fired as many copies; the passives carry the build.', fr: 'Deux boules tirées en de nombreuses copies ; les passifs portent le build.' } },
  { pair: ['the-empty-nester', 'the-cohabitants'], sources: ['steam'],
    note: { en: 'Copies offset the Cohabitants’ half damage.', fr: 'Les copies compensent les dégâts réduits de moitié des Cohabitants.' } },
];

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const byKey = new Map(DUOS.map((d) => [key(d.pair[0], d.pair[1]), d]));

/** The recommended duo for two characters, if any. */
export function duoOf(a: string, b: string): Duo | null {
  return byKey.get(key(a, b)) ?? null;
}

export interface Partner { id: string; duo: Duo }

/** A character's recommended partners, most-cited first (list order breaks ties). */
export function partnersFor(id: string): Partner[] {
  return DUOS.map((duo, i) => ({ duo, i }))
    .filter(({ duo }) => duo.pair.includes(id))
    .sort((x, y) => y.duo.sources.length - x.duo.sources.length || x.i - y.i)
    .map(({ duo }) => ({ id: duo.pair[0] === id ? duo.pair[1] : duo.pair[0], duo }));
}

/** The duo's note in the interface language, with its sources. */
export function duoTitle(duo: Duo): string {
  const fr = getLocale() === 'fr';
  const src = duo.sources.map((s) => DUO_SOURCE_LABEL[s]).join(', ');
  return `${fr ? duo.note.fr : duo.note.en}\nSources${fr ? ' : ' : ': '}${src}`;
}
