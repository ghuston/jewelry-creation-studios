const STAR = "M10 1.6l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 15l-5.3 2.9 1.1-5.9L1.4 7.9l6-.8z";
const WIDTH = 108;

/** Five stars, gold up to `share` (0 to 1) across the row. Decorative: the value is written beside them. */
export function Stars({ share, id }: { share: number; id: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} 20`} className="inline-block h-5 w-27">
      <clipPath id={id}>
        {[0, 22, 44, 66, 88].map((x) => (
          <path key={x} d={STAR} transform={`translate(${x} 0)`} />
        ))}
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width={WIDTH} height="20" fill="var(--hl-line)" />
        <rect width={WIDTH * share} height="20" fill="var(--hl-green-edge)" />
      </g>
    </svg>
  );
}
