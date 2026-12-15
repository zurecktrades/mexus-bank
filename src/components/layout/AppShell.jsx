import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Download,
  Building2,
  Globe,
  Repeat,
  ReceiptText,
  CreditCard,
  MessageSquare,
  Menu,
  X,
} from "lucide-react";
import BottomNav from "./BottomNav";
import { useAuthStore } from "../../store/useAuthStore";
import { useBankStore } from "../../store/useBankStore";

const PATH_TO_TAB = {
  "/dashboard": "home",
  "/transfers": "transfers",
  "/transfers/international": "transfers",
  "/deposit": "home",
  "/cards": "cards",
  "/history": "history",
  "/profile": "profile",
  "/kyc": "profile",
  "/support": "support",
};

const TAB_TO_PATH = {
  home: "/dashboard",
  transfers: "/transfers",
  international: "/transfers/international",
  wire: "/transfers/international",
  deposit: "/deposit",
  cards: "/cards",
  history: "/history",
  profile: "/profile",
  kyc: "/kyc",
  support: "/support",
};

const MENU_ITEMS = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutGrid,
    to: "/dashboard",
  },
  {
    key: "deposits",
    label: "Deposits",
    icon: Download,
    to: "/deposit",
  },
  {
    key: "local-transfer",
    label: "Local Transfer",
    icon: Building2,
    to: "/transfers",
    state: { mode: "local" },
  },
  {
    key: "international-transfer",
    label: "International Transfer",
    icon: Globe,
    to: "/transfers/international",
  },
  {
    key: "internal-transfer",
    label: "Internal Transfer",
    icon: Repeat,
    to: "/transfers",
    state: { mode: "internal" },
  },
  {
    key: "transactions",
    label: "Transactions",
    icon: ReceiptText,
    to: "/history",
  },
  {
    key: "cards",
    label: "Cards",
    icon: CreditCard,
    to: "/cards",
  },
  {
    key: "chat",
    label: "Chat",
    icon: MessageSquare,
    to: "/support",
  },
];

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const [menuOpen, setMenuOpen] = useState(false);

  const activeTab = PATH_TO_TAB[location.pathname] || "home";

  useEffect(() => {
    if (user?.id && typeof fetchTransactions === "function") {
      fetchTransactions(user.id);
    }
  }, [user?.id, fetchTransactions]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleNavigate = (targetKey, navState) => {
    const targetPath =
      TAB_TO_PATH[targetKey] || (targetKey.startsWith("/") ? targetKey : null);
    if (targetPath) {
      navigate(targetPath, navState ? { state: navState } : undefined);
      setMenuOpen(false);
    }
  };

  const handleMenuSelect = (item) => {
    if (typeof item.onSelect === "function") {
      item.onSelect();
      setMenuOpen(false);
      return;
    }
    navigate(item.to, item.state ? { state: item.state } : undefined);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md sm:max-w-xl lg:max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6">
        {/* Compact Responsive Menu Trigger Bar */}
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-xs font-semibold text-mexus-navy dark:text-white hover:border-mexus-blue transition cursor-pointer"
          >
            <Menu className="w-4 h-4 text-mexus-blue shrink-0" />
            <span>Menu</span>
          </button>
        </div>

        {/* Main Page Content */}
        <div className="min-w-0">
          {React.isValidElement(children)
            ? React.cloneElement(children, {
                onOpenKyc: () => navigate("/kyc"),
                onOpenDeposit: () => navigate("/deposit"),
                onOpenTransfer: () => navigate("/transfers"),
                onOpenChat: () => navigate("/support"),
                onOpenMenu: () => setMenuOpen(true),
                onNavigateTab: handleNavigate,
              })
            : children}
        </div>
      </div>

      {/* Backdrop + Left Slide-In Drawer */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${
          menuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        />

        <aside
          aria-label="Menu"
          className={`fixed top-0 left-0 bottom-0 z-50 w-72 sm:w-80 max-w-[85vw] bg-mexus-white dark:bg-mexus-darkCard border-r border-mexus-border dark:border-mexus-darkBorder p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-mexus-border/70 dark:border-mexus-darkBorder">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mexus-muted dark:text-mexus-darkMuted">
              MENU
            </p>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="p-1.5 rounded-lg text-mexus-muted hover:bg-mexus-background dark:hover:bg-mexus-darkBg hover:text-mexus-navy dark:hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1 flex-1 overflow-y-auto overscroll-contain pr-0.5">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.to &&
                (!item.state?.mode ||
                  location.state?.mode === item.state?.mode);

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleMenuSelect(item)}
                  className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isActive
                      ? "bg-mexus-light/80 dark:bg-mexus-blue/20 text-mexus-navy dark:text-white font-semibold"
                      : "text-mexus-text dark:text-mexus-darkText hover:bg-mexus-background dark:hover:bg-mexus-darkBg"
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-mexus-darkBg border border-mexus-border/60 dark:border-mexus-darkBorder flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200">
                    <Icon className="w-4 h-4" strokeWidth={1.8} />
                  </span>
                  <span className="text-sm font-medium truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>
      </div>

      <BottomNav activeTab={activeTab} setActiveTab={handleNavigate} />
    </div>
  );
}