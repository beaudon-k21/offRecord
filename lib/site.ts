/** Address of the site, for links in emails and invites. */
export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

/** Only allows paths on this site, so a crafted link can't send people elsewhere. */
export function safeNext(next: unknown) {
  return typeof next === "string" && /^\/(?![/\\])[\w\-/]*$/.test(next) ? next : "/groups";
}
