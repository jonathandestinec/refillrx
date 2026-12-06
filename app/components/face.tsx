/** Hand-drawn faces used on the chat bubbles: 1 is the patient, 2 is Mani. */
export default function Face({ variant, size = 84 }: { variant: 1 | 2; size?: number }) {
  return variant === 1 ? (
    <svg width={size} height={size} viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="44" r="38" fill="#f3efe6" /><path d="M10 30c8-16 40-22 60-8" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /><circle cx="36" cy="44" r="2.6" fill="#111" /><circle cx="52" cy="42" r="2.6" fill="#111" /><path d="M40 56c4 3 9 2 12-2" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /></svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="46" r="36" fill="#f3efe6" /><path d="M14 40c-6-26 30-40 50-22 10 10 14 22 4 30" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /><circle cx="34" cy="44" r="2.6" fill="#111" /><circle cx="50" cy="44" r="2.6" fill="#111" /><path d="M36 56c5 4 11 4 15-1" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" /></svg>
  );
}
