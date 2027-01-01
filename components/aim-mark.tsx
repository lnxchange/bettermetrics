import { AimWordmark } from '@/lib/aim-wordmark'

/**
 * Wordmark: A appetites, I intrinsic motivation, M mimetic desire.
 * The lamp variables are the inks on light pages and the brighter lamp
 * colours in dark mode (app/globals.css).
 */
export function AimMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={AimWordmark.viewBox}
      className={className}
      role="img"
      aria-label="AIM"
    >
      <path className="fill-appetites-lamp" d={AimWordmark.letters.appetites} />
      <path className="fill-intrinsic-lamp" d={AimWordmark.letters.intrinsic} />
      <path className="fill-mimetic-lamp" d={AimWordmark.letters.mimetic} />
    </svg>
  )
}
