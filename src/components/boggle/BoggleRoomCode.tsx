"use client";

import { useBoggleGameMainStore } from "./BoggleGameMain/boogle-game-main.store";
import { useCopyRoomLink } from "@/hooks/use-copy-room-link";
import { copiedLabel } from "@/utils/share-link";

/** "Sala K7QF" chip that copies the room's invite link. */
export const BoggleRoomCode = ({ className = "" }: { className?: string }) => {
  const code = useBoggleGameMainStore((s) => s.roomCode);
  const { copied, copy } = useCopyRoomLink(code);

  if (!code) return null;

  return (
    <button
      type="button"
      onClick={copy}
      data-testid="room-code"
      data-code={code}
      title="Copiar link de invitación"
      className={`inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs text-blue-800 hover:bg-blue-100 transition-colors ${className}`}
    >
      Sala <span className="font-mono font-bold tracking-wider">{code}</span>
      <span aria-live="polite">{copied ? copiedLabel(copied, "· ¡Copiado!") : "· Copiar link"}</span>
    </button>
  );
};
