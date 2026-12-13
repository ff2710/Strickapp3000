import type { ReactNode } from "react";

/** War beim Aufsetzen des Fingers irgendeine Zeile offen? Dann schließt der Tipp nur. */
let wasOpen = false;

/** Alle offenen Zeilen wieder schließen, außer der gerade berührten. */
export function closeSwipes(except?: Element) {
  document.querySelectorAll("[data-swipe]").forEach((row) => {
    if (row !== except) row.scrollTo({ left: 0, behavior: "smooth" });
  });
}

/**
 * Nach links wischen zeigt „Löschen“. Das ist schlicht seitliches Scrollen mit Einrasten,
 * dadurch fühlt es sich auf dem iPhone von selbst richtig an.
 */
export default function SwipeToDelete({
  label,
  onDelete,
  children,
}: {
  /** Für VoiceOver: was „Löschen“ hier löscht. */
  label: string;
  onDelete: () => void;
  children: ReactNode;
}) {
  return (
    <div
      data-swipe
      className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain rounded-2xl"
      onPointerDown={(event) => {
        wasOpen = [...document.querySelectorAll("[data-swipe]")].some((row) => row.scrollLeft > 0);
        closeSwipes(event.currentTarget);
      }}
      onClickCapture={(event) => {
        const open = wasOpen;
        wasOpen = false;
        if (!open || (event.target as Element).closest("button")) return;
        event.preventDefault();
        event.stopPropagation();
        closeSwipes();
      }}
    >
      <div className="w-full shrink-0 snap-start">{children}</div>
      <button className="w-24 shrink-0 snap-end rounded-2xl bg-red-700 text-lg font-semibold text-white" aria-label={`${label} löschen`} onClick={onDelete}>
        Löschen
      </button>
    </div>
  );
}
