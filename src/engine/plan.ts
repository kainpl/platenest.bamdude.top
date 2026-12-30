import { areaOf, type Bed, type Clock, DEFAULTS, faults, type Item, type Outline, type Placement, type Refusal, refusal, search, spread } from 'platenest';
import { hullOf, standsAround, withWalls } from './corners.ts';
import { within } from './skirt.ts';

export const MAX_COPIES = 1000;
export const MAX_PARTS = 50;

export interface Job {
  /** `fill`: as many whole sets as one plate holds. `count`: all copies on as few plates as possible. */
  mode: 'fill' | 'count';
  /** `count` is for a set in `fill` and for everything in `count`. */
  parts: readonly { outline: Outline; height: number; count: number }[];
  bed: Bed;
  /** The strip along the edge of the bed that stays free, for the skirt of the profile. */
  edge: number;
  spacing: number;
  /** By which steps a copy may be turned; 0 for not at all. */
  turn: 0 | 90 | 180;
  /** Starts from the turn that gives a part its smallest rectangle. Only with quarter turns. */
  straighten: boolean;
}

/** A job on the bed without that strip. */
type Inner = Omit<Job, 'edge'>;

/** `item` of a placement counts the parts of the job. */
export interface Found {
  plates: Placement[][];
  copies: number;
}

/** A layout that does not keep the distances. It would be a mistake of the search, and must not become a file. */
export class UnsafeLayout extends Error {}

const TURNS = { 0: [0], 90: [0, 90, 180, 270], 180: [0, 180] };
const optionsOf = ({ spacing, turn, straighten }: Inner) => ({ ...DEFAULTS, spacing, rotations: TURNS[turn], compact: straighten && turn === 90 });

/**
 * The plate would hold the part, but not with what stays free along its edge: `no_edge` when less spacing helps,
 * `no_strip` when the strip for a skirt is too much by itself.
 */
export type Reason = Refusal | 'no_edge' | 'no_strip';

/** Why a part cannot be laid out, for each part; null when it can. */
export function refusals(job: Job): (Reason | null)[] {
  const options = optionsOf(job);
  const bed = within(job.bed, job.edge);
  return job.parts.map(({ outline, height }) => {
    const shape = bed.excluded?.length ? hullOf(outline) : outline;
    const reason = refusal(shape, height, bed, options);
    if (reason !== 'too_large') return reason;
    const fitsWithoutSpacing = (whole: Bed) => refusal(shape, height, whole, { ...options, spacing: 0 }) === null;
    if (fitsWithoutSpacing(bed)) return 'no_edge';
    return fitsWithoutSpacing(job.bed) ? 'no_strip' : reason;
  });
}

/** Ever better layouts of a job. null gives the caller a moment between two steps. */
export function* layouts(
  { edge, ...whole }: Job,
  refused: readonly (Reason | null)[],
  module: WebAssembly.Module | null,
  clock: Clock,
): Generator<Found | null, void> {
  const job = { ...whole, bed: within(whole.bed, edge) };
  const numbers = job.parts.flatMap((_, i) => (refused[i] === null ? [i] : []));
  if (numbers.length === 0) return;
  const items = numbers.map((i): Item => ({ outline: job.parts[i]!.outline, count: job.parts[i]!.count }));
  const steps = job.mode === 'count' && items.length > 1 ? several(job, items) : dense(job, items, module, clock);
  for (const plates of steps) {
    if (plates) for (const plate of new Set(plates)) if (faults(items, job.bed, job.spacing, plate).length > 0) throw new UnsafeLayout();
    yield plates && {
      plates: plates.map((plate) => plate.map(({ item, x, y, angle }) => ({ item: numbers[item]!, x: x + edge, y: y + edge, angle }))),
      copies: plates.reduce((sum, plate) => sum + plate.length, 0),
    };
  }
}

/** The densest plate: for `fill` that plate, for a number of one part as many of it as that takes. */
function* dense(job: Inner, items: readonly Item[], module: WebAssembly.Module | null, clock: Clock): Generator<Placement[][] | null, void> {
  const wanted = job.mode === 'count' ? items[0]!.count : null;
  const set = wanted === null ? items : [{ ...items[0]!, count: 1 }];
  const inSet = set.reduce((sum, { count }) => sum + count, 0);
  const hulls = items.map(({ outline }) => hullOf(outline));
  const to = wanted ?? Math.floor(MAX_COPIES / inSet);
  // no plate holds more than its area does
  const most = (job.bed.width * job.bed.depth) / areaOf(items[0]!.outline);
  const enough = (copies: number) => wanted !== null && Math.ceil(wanted / copies) <= Math.ceil(wanted / Math.max(1, Math.floor(most)));

  let best = 0;
  for (const bed of [job.bed, withWalls(job.bed)]) {
    let lost = false;
    for (const layout of search(module, set, bed, { ...optionsOf(job), sets: { from: best + 1, to } }, clock)) {
      if (!layout) {
        yield null;
        continue;
      }
      const { sets, placements } = wholeSets(set, layout.placements.filter((placement) => !standsAround(hulls, job.bed, placement)));
      lost = sets < layout.sets;
      if (sets <= best) continue;
      best = sets;
      yield wanted === null ? [placements] : repeated(placements, wanted);
      if (enough(sets)) return;
    }
    // the walls only help where copies had to go
    if (!lost) return;
  }
}

/** As many whole sets as these copies make. */
function wholeSets(set: readonly Item[], placements: readonly Placement[]) {
  const copies = set.map((_, item) => placements.filter((placement) => placement.item === item));
  const sets = Math.min(...set.map(({ count }, item) => Math.floor(copies[item]!.length / count)));
  return { sets, placements: set.flatMap(({ count }, item) => copies[item]!.slice(0, sets * count)) };
}

/** Full plates, and the rest at the front of the last one. */
function repeated(plate: Placement[], wanted: number): Placement[][] {
  const full = Array.from({ length: Math.floor(wanted / plate.length) }, () => plate);
  const rest = wanted % plate.length;
  return rest === 0 ? full : [...full, plate.toSorted((a, b) => a.y - b.y || a.x - b.x).slice(0, rest)];
}

function* several(job: Inner, items: readonly Item[]): Generator<Placement[][], void> {
  const all = optionsOf(job);
  const hulls = items.map(({ outline }) => hullOf(outline));
  const tries = [
    // with fifty different parts all turns take a minute, and none a few seconds
    ...(job.turn === 0 ? [] : [{ bed: job.bed, options: { ...all, rotations: [0], compact: false }, isFirst: true }]),
    { bed: job.bed, options: all, isFirst: false },
    { bed: withWalls(job.bed), options: all, isFirst: false },
  ];
  let best: { plates: Placement[][]; isFirst: boolean } | null = null;
  for (const { bed, options, isFirst } of tries) {
    const plates = spread(items, bed, options);
    if (!plates) continue;
    const kept = plates.map((plate) => plate.filter((placement) => !standsAround(hulls, job.bed, placement)));
    const isWhole = kept.every((plate, i) => plate.length === plates[i]!.length);
    // copies that lost their place get one as if they had no hollows
    const left = items.map((_, item) => plates.flat().filter((p) => p.item === item).length - kept.flat().filter((p) => p.item === item).length);
    const again = left.flatMap((count, item) => (count > 0 ? [{ outline: hulls[item]!, count, item }] : []));
    const more = again.length > 0 ? spread(again, job.bed, options) : [];
    if (!more) continue;
    const found = [...kept.filter((plate) => plate.length > 0), ...more.map((plate) => plate.map((p) => ({ ...p, item: again[p.item]!.item })))];
    // without turns the plates are looser, so of as many the others are better
    if (!best || found.length < best.plates.length + (best.isFirst ? 1 : 0)) {
      best = { plates: found, isFirst };
      yield found;
    }
    if (isWhole && !isFirst) return;
  }
}
