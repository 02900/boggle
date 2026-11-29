"use client";

import { useEffect, useState } from "react";
import { roomLink } from "@/utils/room-url";
import { copyShareLink, shareLinkFor, type ShareLink } from "@/utils/share-link";

/**
 * The room chips' copy button: copies the room's link (an invite when the site makes
 * them, see share-link.ts) and keeps what was copied for a few seconds, for the label.
 */
export function useCopyRoomLink(code: string | null, showForMs = 3000) {
  const [copied, setCopied] = useState<ShareLink | null>(null);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), showForMs);
    return () => clearTimeout(t);
  }, [copied, showForMs]);

  const copy = async () => {
    if (!code) return;
    try {
      setCopied(await copyShareLink(shareLinkFor(roomLink(code))));
    } catch {
      // Clipboard blocked (insecure origin, permissions): the code is still visible
    }
  };

  return { copied, copy };
}
