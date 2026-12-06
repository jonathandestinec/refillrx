import Link from "next/link";

type MarkProps = {
  size?: number;
  /** Colour of the four plain squares. */
  color?: string;
  /** Colour of the lit square (the next refill day). */
  accent?: string;
  /** Background tile colour; omit for the bare mark. */
  tile?: string;
  className?: string;
};

/**
 * Next square: a pharmacy cross built from five date squares. One square is
 * lit, with a dot, for the next refill day.
 */
export function Mark({ size = 26, color = "currentColor", accent = "var(--lime)", tile, className }: MarkProps) {
  const squares = (
    <>
      <rect x="36.5" y="7" width="27" height="27" rx="6" fill={color} />
      <rect x="7" y="36.5" width="27" height="27" rx="6" fill={color} />
      <rect x="36.5" y="36.5" width="27" height="27" rx="6" fill={color} />
      <rect x="36.5" y="66" width="27" height="27" rx="6" fill={color} />
      <rect x="66" y="36.5" width="27" height="27" rx="6" fill={accent} />
      <circle cx="79.5" cy="50" r="5.5" fill="var(--ink)" />
    </>
  );
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {tile ? (
        <>
          <rect width="100" height="100" rx="23" fill={tile} />
          <g transform="translate(15 15) scale(.7)">{squares}</g>
        </>
      ) : (
        squares
      )}
    </svg>
  );
}

type BrandMarkProps = {
  href?: string;
  /** Kept for older call sites; the wordmark always sits on a white pill. */
  tone?: "light" | "dark";
  /** Drop the pill when the wordmark sits inside another surface. */
  bare?: boolean;
  className?: string;
};

/** The RefillRx wordmark on a white pill, as on every canvas screen. */
export default function BrandMark({ href = "/", tone = "dark", bare = false, className = "" }: BrandMarkProps) {
  return (
    <Link className={`brand-mark brand-mark--${tone}${bare ? " brand-mark--bare" : ""} ${className}`.trim()} href={href} aria-label="RefillRx home">
      RefillRx
    </Link>
  );
}
