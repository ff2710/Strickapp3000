import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

const base =
  "flex min-h-14 w-full items-center justify-center rounded-2xl px-5 text-center text-lg font-semibold disabled:opacity-40";
export const primary = `${base} bg-tanne text-creme`;
export const secondary = `${base} border-2 border-tanne/30 text-tanne`;
export const card = "rounded-2xl bg-white p-4 shadow-sm";

/** back: true = eine Seite zurück, Pfad = immer dorthin. */
export function Screen({
  title,
  back,
  children,
}: {
  title: string;
  back?: boolean | string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-md space-y-4 p-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8">
      {back && (
        <button className="-ml-2 min-h-14 px-2 text-lg text-tanne" onClick={() => (typeof back === "string" ? navigate(back) : navigate(-1))}>
          ‹ Zurück
        </button>
      )}
      <h1 className="font-[ui-rounded,system-ui] text-3xl font-bold">{title}</h1>
      {children}
    </main>
  );
}

export function NotFound() {
  return (
    <Screen title="Nicht gefunden">
      <p className="text-lg">Diese Seite gibt es nicht mehr.</p>
      <Link className={primary} to="/">
        Zu den Projekten
      </Link>
    </Screen>
  );
}
