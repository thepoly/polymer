/**
 * The small triangle beside a final score pointing at the winner. Drawn, not
 * typed: iOS shows the ◀ and ▶ characters as emoji (2026-12-02). Sized in em
 * and filled with the text colour, so the surrounding font-size classes size
 * it as they sized the character.
 */
export default function WinnerArrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className="inline-block h-[0.75em] w-[0.75em] align-[-0.05em]" fill="currentColor">
      <path d={dir === "left" ? "M9 1.2 1.4 5 9 8.8Z" : "M1 1.2 8.6 5 1 8.8Z"} />
    </svg>
  );
}
