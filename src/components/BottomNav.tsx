import { NavLink } from "react-router-dom";

export const TABS = [
  { to: "/", label: "Projekte" },
  { to: "/zaehler", label: "Zähler" },
];

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 flex border-t border-tanne/20 bg-creme pb-[env(safe-area-inset-bottom)]">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end
          className={({ isActive }) =>
            `flex flex-1 h-14 items-center justify-center text-base font-medium ${
              isActive ? "text-tanne" : "text-tinte/60"
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
