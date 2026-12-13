import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate, type NavigationType } from "react-router-dom";

const base =
  "flex min-h-14 w-full items-center justify-center rounded-2xl px-5 text-center text-lg font-semibold disabled:opacity-40";
export const primary = `${base} bg-tanne text-creme`;
export const secondary = `${base} border-2 border-tanne/30 text-tanne`;
export const card = "rounded-2xl bg-white p-4 shadow-sm";

export function ProgressBar({ percent }: { percent: number }) {
  return (
    <div
      className="mt-1 h-3 overflow-hidden rounded-full bg-tanne/15"
      role="progressbar"
      aria-label="Fortschritt"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full bg-tanne transition-[width] duration-200" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Merkt, dass der Knopf (nicht die Wischgeste) zurückgeht. Nur dann animiert die App selbst. */
export const backByButton = { current: false };

/** Der einzige Zurück-Knopf. Der Verlauf folgt der Seitenstruktur, also genügt „eins zurück“. */
function BackButton() {
  const navigate = useNavigate();
  return (
    <button className="-ml-2 flex h-14 items-center gap-1 px-2 text-lg text-tanne" onClick={() => {
      backByButton.current = true;
      navigate(-1);
    }}>
      <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M10 2 2 10l8 8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Zurück
    </button>
  );
}

/** Die Leiste oben. Links Zurück, in der Mitte optional ein Titel, rechts optional ein Knopf. */
export function TopBar({ back, title, right }: { back?: boolean; title?: string; right?: ReactNode }) {
  return (
    <header className="shrink-0 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
      <div className="mx-auto grid h-14 max-w-md grid-cols-[6rem_1fr_6rem] items-center px-4">
        <div>{back && <BackButton />}</div>
        {title ? <h1 className="truncate text-center font-semibold">{title}</h1> : <span />}
        <div className="flex justify-end">{right}</div>
      </div>
    </header>
  );
}

/** Vorwärts oder zurück? Kommt aus App, denn innerhalb von <Routes location> ist es immer "POP". */
export const NavigationKind = createContext("PUSH" as `${NavigationType}`);

/** Wo jede Seite zuletzt stand, damit sie beim Zurückgehen wieder dort steht. */
const scrolled = new Map<string, number>();

export function Screen({
  title,
  back,
  footer,
  children,
}: {
  title: string;
  back?: boolean;
  /** Bleibt unten stehen, während der Inhalt scrollt. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  const type = useContext(NavigationKind);
  const content = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    content.current!.scrollTop = type === "POP" ? (scrolled.get(pathname) ?? 0) : 0;
  }, [pathname]);

  return (
    <div className="flex h-full flex-col">
      <TopBar back={back} />
      <main
        ref={content}
        key={pathname}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        onScroll={(event) => scrolled.set(pathname, event.currentTarget.scrollTop)}
      >
        <div className="mx-auto max-w-md space-y-4 px-4 pt-2 pb-8">
          <h1 className="font-[ui-rounded,system-ui] text-3xl font-bold">{title}</h1>
          {children}
        </div>
      </main>
      {footer && <div className="mx-auto w-full max-w-md shrink-0 px-4 py-3">{footer}</div>}
    </div>
  );
}

export const sheetRow = "flex min-h-14 w-full items-center justify-center px-4 text-center text-lg";

/** Menü oder Rückfrage als Blatt von unten, wie auf dem iPhone. Rows gehören in Gruppen (SheetGroup). */
export function Sheet({
  label,
  cancel = "Abbrechen",
  onClose,
  children,
}: {
  label: string;
  cancel?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-end bg-tinte/40" onClick={onClose}>
      <div
        className="sheet mx-auto flex max-h-[85%] w-full max-w-md flex-col gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain">{children}</div>
        <button className={`${sheetRow} shrink-0 rounded-2xl bg-white font-semibold text-tanne`} onClick={onClose}>
          {cancel}
        </button>
      </div>
    </div>
  );
}

export function SheetGroup({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-tinte/10 overflow-hidden rounded-2xl bg-white">{children}</div>;
}

/** Rückfrage vor dem Löschen. */
export function ConfirmDelete({
  action,
  onConfirm,
  onCancel,
  children,
}: {
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <Sheet label={action} onClose={onCancel}>
      <SheetGroup>
        <div className="space-y-2 p-4 text-center text-lg">
          <p className="font-semibold">Achtung</p>
          {children}
        </div>
        <button className={`${sheetRow} text-red-700`} onClick={onConfirm}>
          {action}
        </button>
      </SheetGroup>
    </Sheet>
  );
}

export function NotFound() {
  return (
    <Screen title="Nicht gefunden" back>
      <p className="text-lg">Diese Seite gibt es nicht mehr.</p>
      <Link className={primary} to="/">
        Zu den Projekten
      </Link>
    </Screen>
  );
}
