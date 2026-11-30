import { afterEach, describe, expect, it, vi } from "vitest";
import { copiedLabel, copyShareLink, shareLinkFor } from "../share-link";

const LINK = "https://juegos.example/boggle?sala=K7QF";
const ENDPOINT = "/invites";

const answer = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

describe("shareLinkFor", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is the plain link when the site makes no invites", async () => {
    // A build for a site with invites sets the variable, and tests may run in that build
    vi.stubEnv("NEXT_PUBLIC_INVITE_ENDPOINT", "");
    const fetchFn = answer(200, {});
    expect(await shareLinkFor(LINK, undefined, fetchFn)).toEqual({ url: LINK, expiresAt: null });
    expect(await shareLinkFor(LINK, "", fetchFn)).toEqual({ url: LINK, expiresAt: null });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("asks the endpoint the build was made with when none is passed", async () => {
    vi.stubEnv("NEXT_PUBLIC_INVITE_ENDPOINT", ENDPOINT);
    const fetchFn = answer(403, {});
    await shareLinkFor(LINK, undefined, fetchFn);
    expect(fetchFn).toHaveBeenCalledWith(ENDPOINT, expect.anything());
  });

  it("asks the endpoint for an invite to the room's path, with the visitor's cookies", async () => {
    const invite = { url: "https://juegos.example/invite?t=abc", expiresAt: 1_700_000_000_000 };
    const fetchFn = answer(200, invite);

    expect(await shareLinkFor(LINK, ENDPOINT, fetchFn)).toEqual(invite);
    expect(fetchFn).toHaveBeenCalledWith(ENDPOINT, expect.objectContaining({ method: "POST", credentials: "same-origin" }));
    const init = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init[1].body))).toEqual({ path: "/boggle?sala=K7QF" });
  });

  it("falls back to the plain link when the visitor may not invite or the endpoint fails", async () => {
    const plain = { url: LINK, expiresAt: null };
    expect(await shareLinkFor(LINK, ENDPOINT, answer(403, { error: "no" }))).toEqual(plain);
    expect(await shareLinkFor(LINK, ENDPOINT, answer(200, { nope: true }))).toEqual(plain);
    expect(await shareLinkFor(LINK, ENDPOINT, vi.fn(async () => new Response("<html>")))).toEqual(plain);
    expect(await shareLinkFor(LINK, ENDPOINT, vi.fn(async () => Promise.reject(new Error("offline"))))).toEqual(plain);
  });

  it("never copies a link to another site", async () => {
    const fetchFn = answer(200, { url: "https://evil.example/x", expiresAt: 1 });
    expect(await shareLinkFor(LINK, ENDPOINT, fetchFn)).toEqual({ url: LINK, expiresAt: null });
  });

  it("keeps an invite without an expiry, showing none", async () => {
    const fetchFn = answer(200, { url: "https://juegos.example/invite?t=abc" });
    expect(await shareLinkFor(LINK, ENDPOINT, fetchFn)).toEqual({ url: "https://juegos.example/invite?t=abc", expiresAt: null });
  });
});

describe("copyShareLink", () => {
  const share = { url: "https://juegos.example/invite?t=abc", expiresAt: 5 };
  const original = { ClipboardItem: globalThis.ClipboardItem, clipboard: navigator.clipboard };

  afterEach(() => {
    vi.stubGlobal("ClipboardItem", original.ClipboardItem);
    Object.defineProperty(navigator, "clipboard", { value: original.clipboard, configurable: true });
  });

  const stubClipboard = (clipboard: Partial<Clipboard>) =>
    Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });

  it("hands the clipboard the pending text right away where the browser allows it", async () => {
    const items: Record<string, Promise<Blob>>[] = [];
    vi.stubGlobal("ClipboardItem", function (this: unknown, data: Record<string, Promise<Blob>>) {
      items.push(data);
    });
    const write = vi.fn(async () => {});
    const writeText = vi.fn(async () => {});
    stubClipboard({ write, writeText });

    expect(await copyShareLink(Promise.resolve(share))).toEqual(share);
    expect(write).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
    expect(await (await items[0]["text/plain"]).text()).toBe(share.url);
  });

  it("writes the text once it is ready where the browser has no ClipboardItem", async () => {
    vi.stubGlobal("ClipboardItem", undefined);
    const writeText = vi.fn(async () => {});
    stubClipboard({ writeText });

    expect(await copyShareLink(Promise.resolve(share))).toEqual(share);
    expect(writeText).toHaveBeenCalledWith(share.url);
  });

  it("writes the text when the browser refuses a pending item", async () => {
    vi.stubGlobal("ClipboardItem", function () {});
    const writeText = vi.fn(async () => {});
    stubClipboard({ write: vi.fn(async () => Promise.reject(new Error("no promises"))), writeText });

    await copyShareLink(Promise.resolve(share));
    expect(writeText).toHaveBeenCalledWith(share.url);
  });

  it("fails when the clipboard is blocked, so the button shows nothing copied", async () => {
    vi.stubGlobal("ClipboardItem", undefined);
    stubClipboard({ writeText: vi.fn(async () => Promise.reject(new Error("blocked"))) });

    await expect(copyShareLink(Promise.resolve(share))).rejects.toThrow("blocked");
  });
});

describe("copiedLabel", () => {
  it("says how long an invite lasts, and the plain message for a plain link", () => {
    const now = 1_000_000;
    expect(copiedLabel({ url: LINK, expiresAt: now + 6 * 3_600_000 }, "· ¡Copiado!", now)).toBe(
      "· ¡Invitación copiada! Vale 6 h",
    );
    expect(copiedLabel({ url: LINK, expiresAt: now + 60_000 }, "· ¡Copiado!", now)).toBe("· ¡Invitación copiada! Vale 1 h");
    expect(copiedLabel({ url: LINK, expiresAt: null }, "· ¡Copiado!", now)).toBe("· ¡Copiado!");
  });
});
