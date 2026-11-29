"use client";

import { useScrabbleGameStore } from "@/stores/scrabble-game.store";
import { useCopyRoomLink } from "@/hooks/use-copy-room-link";
import { composeClasses } from "@/utils/compose-classes";
import { copiedLabel } from "@/utils/share-link";

/**
 * "Sala K7QF" with a button that copies the room's invite link. `className` goes on
 * a wrapper, so callers can hide it (e.g. `hidden sm:block`) without fighting the
 * button's own display class.
 */
export function RoomCodeBadge({ className }: { className?: string }) {
  const code = useScrabbleGameStore((s) => s.gameId);
  const { copied, copy } = useCopyRoomLink(code);

  if (!code) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={copy}
        data-testid="room-code"
        data-code={code}
        title="Copiar link de invitación"
        className="inline-flex items-center gap-1.5 rounded-full border border-edge px-3 py-1 text-xs text-ink-muted transition-colors hover:border-accent/60 hover:text-ink"
      >
        Sala <span className="font-mono font-semibold tracking-wider text-ink">{code}</span>
        <span aria-live="polite" className={composeClasses(copied && "text-success")}>
          {copied ? copiedLabel(copied, "· ¡Link copiado!") : "· Copiar link"}
        </span>
      </button>
    </div>
  );
}
