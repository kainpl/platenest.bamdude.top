// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import type { Outline } from 'platenest';
import { expect, test } from 'vitest';
import { PlateView } from '../src/ui/PlateView.tsx';

const SQUARE: Outline = [{ outer: [[0, 0], [30, 0], [30, 30], [0, 30]], holes: [[[10, 10], [20, 10], [20, 20], [10, 20]]] }];
const BED = { width: 256, depth: 200 };

test('a copy is drawn where it lies, the front of the bed at the bottom', () => {
  render(<PlateView bed={BED} outlines={[SQUARE]} placements={[{ item: 0, x: 100, y: 20, angle: 90 }]} label="Plate 1: 1 copy" />);
  const image = screen.getByRole('img', { name: 'Plate 1: 1 copy' });
  const copy = image.querySelector('use')!;
  expect(copy).toHaveAttribute('transform', 'translate(100 20) rotate(90)');
  expect(copy.closest('g[transform]')).toHaveAttribute('transform', 'translate(0 200) scale(1 -1)');
  expect(image.querySelector(copy.getAttribute('href')!.replace('#', '[id="') + '"]')).not.toBeNull();
});

test('holes are holes', () => {
  render(<PlateView bed={BED} outlines={[SQUARE]} placements={[]} label="Plate" />);
  const path = screen.getByRole('img').querySelector('defs path[fill-rule]')!;
  expect(path).toHaveAttribute('fill-rule', 'evenodd');
  expect(path.getAttribute('d')).toBe('M0 0L30 0L30 30L0 30ZM10 10L20 10L20 20L10 20Z');
});

test('what stays free and what the nozzle does not reach are drawn as such', () => {
  const corner: [number, number][] = [[0, 0], [18, 0], [18, 28], [0, 28]];
  const reach: [number, number][] = [[0, 0], [231, 0], [231, 200], [0, 200]];
  const { rerender } = render(<PlateView bed={{ ...BED, excluded: [corner], allowed: [reach] }} outlines={[]} placements={[]} label="Plate" />);
  const blocked = () => [...screen.getByRole('img').querySelectorAll('[data-blocked]')].map((path) => path.getAttribute('d'));
  expect(blocked()).toEqual(['M0 0L256 0L256 200L0 200ZM0 0L231 0L231 200L0 200Z', 'M0 0L18 0L18 28L0 28Z']);
  rerender(<PlateView bed={BED} outlines={[]} placements={[]} label="Plate" />);
  expect(blocked()).toEqual([]);
});

test('every part has its colour, and one drawing', () => {
  const placements = [0, 1, 0, 8].map((item, x) => ({ item, x, y: 0, angle: 0 }));
  render(<PlateView bed={BED} outlines={Array.from({ length: 9 }, () => SQUARE)} placements={placements} label="Plate" />);
  const colours = [...screen.getByRole('img').querySelectorAll('use')].map((copy) => copy.getAttribute('class'));
  expect(colours[0]).toBe(colours[2]);
  expect(colours[0]).not.toBe(colours[1]);
  expect(colours[3]).toBe(colours[0]); // the ninth begins again
  expect(screen.getByRole('img').querySelectorAll('defs path[fill-rule]')).toHaveLength(9);
});
