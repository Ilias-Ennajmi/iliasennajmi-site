/**
 * Single source of truth for identity and hand-maintained dates.
 *
 * Social URLs are deliberately nullable: components render only the ones
 * that are set, so an unconfigured account shows nothing rather than
 * linking to a bare corporate homepage.
 */
export const SITE = {
  email: 'hello@ennajmi.space',
  social: {
    linkedin: 'https://www.linkedin.com/in/ilias-ennajmi/' as string | null,
    instagram: 'https://www.instagram.com/ilias.ennajmi/' as string | null,
    threads: 'https://www.threads.com/@ilias.ennajmi' as string | null,
    substack: 'https://substack.com/@iliasennajmi' as string | null,
    x: null as string | null,
  },
  // Shown on /card/ and written into the saved contact only when set.
  /** Job title, e.g. 'Brand strategist, Acme'. */
  role: null as string | null,
  /** International format, e.g. '+33612345678'. Public once set: it is on /card/ and in /card.vcf. */
  phone: null as string | null,
  /** Booking page URL (Calendly, Cal.com…). */
  booking: null as string | null,
  /** Last hand-review of the /about "Now" block and the Shelf. Bump when you actually update them. */
  nowUpdated: 'July 2026',
} as const;

/** Share intent URLs for a given essay. */
export function shareLinks(url: string, title: string) {
  return {
    x: `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };
}
