import type React from "react";

// Small stroke icons shared across the site.
type IconProps = { size?: number; className?: string };

export function ArrowUpRight({ size = 20, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M7 17L17 7M8 7h9v9" />
    </svg>
  );
}

export function ArrowRight({ size = 18, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Check({ size = 12 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function Menu({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 9h16M4 15h16" />
    </svg>
  );
}

function Stroke({ size = 20, className, width = 2, children }: IconProps & { width?: number; children: React.ReactNode }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** The capsule on the pink tab of every main call to action. */
export function Capsule({ size = 24, className }: IconProps) {
  return <Stroke size={size} className={className}><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M9.5 9.5l5 5" /></Stroke>;
}

export function ArrowLeft({ size = 16, className }: IconProps) {
  return <Stroke size={size} className={className} width={2.2}><path d="M19 12H5M11 6l-6 6 6 6" /></Stroke>;
}

export function Plus({ size = 22, className }: IconProps) {
  return <Stroke size={size} className={className} width={2.2}><path d="M12 5v14M5 12h14" /></Stroke>;
}

export function Bell({ size = 20, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" /></Stroke>;
}

export function Calendar({ size = 16, className }: IconProps) {
  return <Stroke size={size} className={className}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></Stroke>;
}

export function Pin({ size = 16, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Stroke>;
}

export function Repeat({ size = 18, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></Stroke>;
}

export function Send({ size = 18, className }: IconProps) {
  return <Stroke size={size} className={className} width={2.2}><path d="M12 19V5M6 11l6-6 6 6" /></Stroke>;
}

export function Eye({ size = 20, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Stroke>;
}

export function EyeOff({ size = 20, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M3 3l18 18M10.6 5.1A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.8 0 3.4-.6 4.8-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Stroke>;
}

export function Download({ size = 22, className }: IconProps) {
  return <Stroke size={size} className={className}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></Stroke>;
}

export function Close({ size = 18, className }: IconProps) {
  return <Stroke size={size} className={className} width={2.2}><path d="M6 6l12 12M18 6L6 18" /></Stroke>;
}

/** Four dots, the menu button on the homepage. */
export function Dots({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="4" r="1.7" /><circle cx="12" cy="4" r="1.7" /><circle cx="4" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" />
    </svg>
  );
}
