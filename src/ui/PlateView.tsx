import type { Bed, Outline, Placement, Point } from 'platenest';
import { useId, useMemo } from 'react';
import { colourOf } from './colours.ts';

interface PlateViewProps {
  bed: Bed;
  /** Of every part, by the `item` of a placement. */
  outlines: readonly Outline[];
  placements: readonly Placement[];
  label: string;
  className?: string;
}

const round = (number: number) => Math.round(number * 1000) / 1000;
const ring = (points: readonly Point[]) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`;
const pathOf = (outline: Outline) => outline.map(({ outer, holes }) => [outer, ...holes].map(ring).join('')).join('');

/** A plate in millimetres, seen from above, with its front edge at the bottom. */
export function PlateView({ bed, outlines, placements, label, className }: PlateViewProps) {
  const id = useId();
  const { width, depth, allowed = [], excluded = [] } = bed;
  const paths = useMemo(() => outlines.map(pathOf), [outlines]);
  const edge: Point[] = [[0, 0], [width, 0], [width, depth], [0, depth]];
  // with the edge as the outer ring, what is allowed is the hole in what is not
  const blocked = [...(allowed.length > 0 ? [ring(edge) + allowed.map(ring).join('')] : []), ...excluded.map(ring)];
  const lines = (step: number) => {
    const at = (length: number) => Array.from({ length: Math.ceil(length / step) - 1 }, (_, i) => (i + 1) * step);
    return at(width).map((x) => `M${x} 0V${depth}`).join('') + at(depth).map((y) => `M0 ${y}H${width}`).join('');
  };

  return (
    <svg viewBox={`-1 -1 ${width + 2} ${depth + 2}`} preserveAspectRatio="xMinYMid meet" role="img" aria-label={label} className={className}>
      <defs>
        <pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V5" className="stroke-edge" strokeWidth="1.6" />
        </pattern>
        {paths.map((path, item) => (
          <path key={item} id={`${id}-${item}`} d={path} fillRule="evenodd" />
        ))}
      </defs>
      <g transform={`translate(0 ${depth}) scale(1 -1)`}>
        <path d={ring(edge)} className="fill-raised stroke-edge" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d={lines(10)} className="fill-none stroke-line" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        <path d={lines(50)} className="fill-none stroke-line" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        {blocked.map((path, i) => (
          <path key={i} data-blocked="" d={path} fillRule="evenodd" fill={`url(#${id}-hatch)`} fillOpacity="0.5" />
        ))}
        {placements.map(({ item, x, y, angle }, i) => (
          <use key={i} href={`#${id}-${item}`} transform={`translate(${round(x)} ${round(y)}) rotate(${round(angle)})`} className={colourOf(item)} fill="currentColor" />
        ))}
      </g>
    </svg>
  );
}
