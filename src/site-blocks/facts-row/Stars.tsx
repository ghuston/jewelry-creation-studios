const STAR = "M10 1.6l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 15l-5.3 2.9 1.1-5.9L1.4 7.9l6-.8z";

/** Five stars filled in gold up to `share` (0 to 1). Decorative: the value is written beside them. */
export function Stars({ share, id }: { share: number; id: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 108 20" className="inline-block h-5 w-27">
      <defs>
        <linearGradient id={id} x1="0" x2="108" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset={share} stopColor="var(--hl-green-edge)" />
          <stop offset={share} stopColor="var(--hl-line)" />
        </linearGradient>
      </defs>
      {[0, 22, 44, 66, 88].map((x) => (
        <path key={x} d={STAR} transform={`translate(${x} 0)`} fill={`url(#${id})`} />
      ))}
    </svg>
  );
}
