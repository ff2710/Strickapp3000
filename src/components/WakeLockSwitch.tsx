// „Bildschirm anlassen“: hält das Handy wach, solange die Seite offen ist.
import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const useSetting = create<{ awake: boolean }>()(
  persist((): { awake: boolean } => ({ awake: false }), { name: "strickapp3000-bildschirm" }),
);

// Fehlt zum Beispiel beim Testen über http im WLAN. Dann gibt es den Schalter nicht.
const supported = () => "wakeLock" in navigator;

/** Hält den Bildschirm an, wenn der Schalter an ist. Gehört auf die Seite, nicht ins Menü. */
export function useWakeLock() {
  const awake = useSetting((s) => s.awake);

  useEffect(() => {
    if (!awake || !supported()) return;
    let lock: WakeLockSentinel | undefined;
    let left = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (left) return void next.release();
        void lock?.release();
        lock = next;
      } catch {
        // Zum Beispiel im Stromsparmodus. Beim nächsten Zurückkommen neu versuchen.
      }
    };
    void request();
    // Das Handy löst die Sperre, sobald die App in den Hintergrund geht.
    document.addEventListener("visibilitychange", request);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [awake]);
}

export default function WakeLockSwitch() {
  const awake = useSetting((s) => s.awake);
  if (!supported()) return null;
  return (
    <button
      role="switch"
      aria-checked={awake}
      className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-lg"
      onClick={() => useSetting.setState({ awake: !awake })}
    >
      Bildschirm anlassen
      <span className={`flex h-8 w-13 shrink-0 rounded-full p-0.5 ${awake ? "justify-end bg-tanne" : "bg-tinte/20"}`}>
        <span className="size-7 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}
