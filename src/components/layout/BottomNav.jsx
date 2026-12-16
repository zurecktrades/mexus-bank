import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  CreditCard,
  History,
  User,
  Headset,
  Download,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "deposit", label: "Deposit", icon: Download },
  { id: "cards", label: "Cards", icon: CreditCard },
  { id: "history", label: "History", icon: History },
  { id: "support", label: "Support", icon: Headset },
  { id: "profile", label: "Profile", icon: User },
];

const PATH_TO_TAB = {
  "/dashboard": "home",
  "/deposit": "deposit",
  "/cards": "cards",
  "/history": "history",
  "/profile": "profile",
  "/kyc": "profile",
  "/chat": "support",
  "/support": "support",
};

const TAB_TO_PATH = {
  home: "/dashboard",
  deposit: "/deposit",
  cards: "/cards",
  history: "/history",
  profile: "/profile",
  kyc: "/kyc",
  support: "/support",
  chat: "/chat",
};

export default function BottomNav({ activeTab, setActiveTab }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const resolvedActiveTab =
    PATH_TO_TAB[normalizedPath] || activeTab || "home";

  const handleSelect = (id) => {
    setActiveTab?.(id);
    const targetPath = TAB_TO_PATH[id];
    if (targetPath && targetPath !== normalizedPath) {
      navigate(targetPath);
    }
  };

  return (
    <nav
      aria-label="Mexus Bank Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-mexus-white/95 dark:bg-mexus-darkCard/95 backdrop-blur-md border-t border-mexus-border dark:border-mexus-darkBorder shadow-[0_-4px_20px_rgba(7,27,73,0.05)] dark:shadow-none transition-colors duration-200"
    >
      <div className="w-full max-w-md sm:max-w-xl lg:max-w-4xl mx-auto grid grid-cols-6 px-2 sm:px-6 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = resolvedActiveTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={isActive ? "page" : undefined}
              className={`group flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? "text-mexus-blue font-semibold"
                  : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
              }`}
            >
              <span
                className={`flex items-center justify-center w-9 h-7 rounded-xl transition-colors ${
                  isActive
                    ? "bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue"
                    : "group-hover:bg-mexus-background dark:group-hover:bg-mexus-darkBg"
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] transition-transform ${
                    isActive ? "scale-105 stroke-[2.3]" : "stroke-[1.8]"
                  }`}
                />
              </span>

              <span className="text-[11px] leading-tight mt-0.5">{label}</span>

              <span
                className={`mt-1 w-1.5 h-1.5 rounded-full transition-opacity ${
                  isActive ? "bg-mexus-blue opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}