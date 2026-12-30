/** One for every part, in this order, and from the beginning after eight. */
const PART_COLOURS = ['text-part-1', 'text-part-2', 'text-part-3', 'text-part-4', 'text-part-5', 'text-part-6', 'text-part-7', 'text-part-8'];

export const colourOf = (part: number) => PART_COLOURS[part % PART_COLOURS.length]!;
