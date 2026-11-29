/**
 * What the room's copy-link button puts on the clipboard.
 *
 * When the site sits behind a login that can hand out invite links, set
 * `NEXT_PUBLIC_INVITE_ENDPOINT` at build time to the URL that makes them. The button then
 * POSTs `{"path": "/boggle?sala=K7QF"}` there (with the visitor's cookies) and copies the
 * `url` it answers, so friends get in without the password. `expiresAt` (ms), if given,
 * is shown on the button. Without the variable, or when the request fails for any reason
 * (a visitor who may not invite, the endpoint down), the plain room link is copied.
 */
export type ShareLink = { url: string; expiresAt: number | null };

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export async function shareLinkFor(
  link: string,
  endpoint: string | undefined = process.env.NEXT_PUBLIC_INVITE_ENDPOINT,
  fetchFn: Fetch = (input, init) => fetch(input, init),
): Promise<ShareLink> {
  const plain: ShareLink = { url: link, expiresAt: null };
  if (!endpoint) return plain;
  try {
    const target = new URL(link);
    const res = await fetchFn(endpoint, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: target.pathname + target.search }),
    });
    if (!res.ok) return plain;
    const body: unknown = await res.json();
    const { url, expiresAt } = (body ?? {}) as { url?: unknown; expiresAt?: unknown };
    // Only a link to this same site: never copy something that sends friends elsewhere
    if (typeof url !== "string" || new URL(url).origin !== target.origin) return plain;
    return { url, expiresAt: typeof expiresAt === "number" ? expiresAt : null };
  } catch {
    return plain;
  }
}

/**
 * Copies a share link that may still be on its way (`shareLinkFor` never rejects). Safari
 * only lets a page write to the clipboard right after a click, not after waiting for a
 * request, so the clipboard gets the pending text at once (`ClipboardItem` with a promise)
 * where the browser supports it.
 */
export async function copyShareLink(pending: Promise<ShareLink>): Promise<ShareLink> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      const blob = pending.then((s) => new Blob([s.url], { type: "text/plain" }));
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return pending;
    } catch {
      // Older browsers reject a promise in ClipboardItem: write the text instead
    }
  }
  const share = await pending;
  await navigator.clipboard.writeText(share.url);
  return share;
}

/** "· ¡Copiado! Vale 6 h" for an invite, the plain message for a plain link. */
export function copiedLabel(share: ShareLink, plain: string, now = Date.now()): string {
  if (share.expiresAt === null) return plain;
  const hours = Math.max(1, Math.round((share.expiresAt - now) / 3_600_000));
  return `· ¡Invitación copiada! Vale ${hours} h`;
}
