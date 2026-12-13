import { Link } from "react-router-dom";

export const TABS = [
  { to: "/", label: "Projekte", icon: "M4 6h16M4 12h16M4 18h16" },
  { to: "/zaehler", label: "Zähler", icon: "M12 5v14M5 12h14" },
];

export default function BottomNav({ path }: { path: string }) {
  // Alle Seiten außer dem Zähler gehören zum Reiter Projekte.
  const active = path.startsWith("/zaehler") ? "/zaehler" : "/";
  return (
    <nav className="flex shrink-0 border-t border-tinte/10 bg-creme pb-[env(safe-area-inset-bottom)]">
      {TABS.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          aria-current={tab.to === active ? "page" : undefined}
          className={`flex h-14 flex-1 flex-col items-center justify-center text-xs font-medium ${
            tab.to === active ? "text-tanne" : "text-tinte/60"
          }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d={tab.icon} />
          </svg>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
