/** The visualizer's looks, in the order the popup shows them. */
export const LOOKS = [
  { id: 'ink', name: 'Ink', blurb: 'The cover as dye in moving fluid. Kicks shoot in jets of colour.' },
  { id: 'pool', name: 'Pool', blurb: 'The cover under water. Every kick drops a ring that bends it.' },
  { id: 'dust', name: 'Dust', blurb: 'Grains that hold the picture and let go when the music gets loud.' },
  { id: 'silk', name: 'Silk', blurb: 'Cloth dyed in the cover’s colours. A kick flicks across it.' },
  { id: 'reeded', name: 'Reeded', blurb: 'The cover behind ribbed glass. Each rib follows its own slice of the sound.' },
  { id: 'drift', name: 'Drift', blurb: 'Soft fields of colour that swell and slide. The calmest one.' },
] as const;

export type LookId = (typeof LOOKS)[number]['id'];
/** What fills one place: a look, or nothing. */
export type VisualChoice = LookId | 'off';

export const VISUAL_CHOICES: readonly VisualChoice[] = ['off', ...LOOKS.map((l) => l.id)];
