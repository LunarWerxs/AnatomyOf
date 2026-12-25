/**
 * The date of the commit this build was made from (scripts/site-facts.ts, through vite.config.ts).
 * A constant of the commit, not the clock, so the prerendered HTML and the script that hydrates it
 * agree and the same commit always builds the same site.
 */
declare const __SITE_DATE__: string

export const SITE_DATE: string = __SITE_DATE__
