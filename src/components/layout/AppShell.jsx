import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  LayoutGrid,
  Download,
  Building2,
  Globe,
  ReceiptText,
  CreditCard,
  MessageSquare,
  Menu,
  X,
  Bell,
  CheckCheck,
  ArrowLeftRight,
} from "lucide-react";
import BottomNav from "./BottomNav";
import { supabase } from "../../lib/supabase";
import { useAuthStore } from "../../store/useAuthStore";
import { useBankStore } from "../../store/useBankStore";

const PATH_TO_TAB = {
  "/dashboard": "home",
  "/transfers": "transfers",
  "/transfers/international": "transfers",
  "/deposit": "home",
  "/cards": "cards",
  "/history": "history",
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

function formatShortTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState([]);

  const hydratedUserRef = useRef(null);
  const notifPanelRef = useRef(null);

  const activeTab = PATH_TO_TAB[location.pathname] || "home";
  const storageKey = user?.id ? `mexus_read_notifs_${user.id}` : null;

  useEffect(() => {
    if (!storageKey) {
      setReadIds([]);
      setNotifications([]);
      hydratedUserRef.current = null;
      return;
    }

    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setReadIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  const persistReadIds = useCallback(
    (nextIds) => {
      const unique = Array.from(new Set(nextIds)).slice(-200);
      setReadIds(unique);
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(unique));
        } catch {
          // Ignore storage quota errors
        }
      }
    },
    [storageKey]
  );

  const pushNotification = useCallback(
    (item, { showToast = false } = {}) => {
      if (!item?.id) return;

      setNotifications((prev) => {
        if (prev.some((n) => n.id === item.id)) {
          return prev.map((n) => (n.id === item.id ? { ...n, ...item } : n));
        }
        return [item, ...prev].slice(0, 40);
      });

      if (showToast && !readIds.includes(item.id)) {
        toast.info(`${item.title}: ${item.body}`);
      }
    },
    [readIds]
  );

  const loadInitialNotifications = useCallback(async (userId) => {
    if (!userId) return;

    const [msgsRes, txRes, cardsRes] = await Promise.all([
      supabase
        .from("support_messages")
        .select("*")
        .eq("user_id", userId)
        .in("sender_role", ["manager", "system"])
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("transactions")
        .select("*")
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("card_applications")
        .select("*")
        .eq("user_id", userId)
        .in("status", ["approved", "rejected"])
        .order("reviewed_at", { ascending: false })
        .limit(10),
    ]);

    const items = [];

    (msgsRes.data || []).forEach((m) => {
      items.push({
        id: `msg-${m.id}`,
        kind: "message",
        title: m.sender_role === "system" ? "System Notice" : "Support Reply",
        body: m.body,
        createdAt: m.created_at,
        to: "/support",
      });
    });

    (txRes.data || []).forEach((tx) => {
      const amt = Number(tx.amount || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const isCredit = tx.type === "deposit" || tx.receiver_id === userId;
      items.push({
        id: `tx-${tx.id}-${tx.status || "updated"}`,
        kind: "transaction",
        title: `${tx.type === "deposit" ? "Deposit" : "Transfer"} (${
          tx.status || "updated"
        })`,
        body: `${isCredit ? "+" : "-"}$${amt} • ${
          tx.description || tx.reference || "Account activity"
        }`,
        createdAt: tx.created_at,
        to: "/history",
      });
    });

    (cardsRes.data || []).forEach((app) => {
      items.push({
        id: `card-${app.id}-${app.status}`,
        kind: "card",
        title:
          app.status === "approved"
            ? "Card Approved & Issued"
            : "Card Application Declined",
        body:
          app.status === "approved"
            ? `${app.label || app.card_type} is ready in Manage Cards.`
            : app.rejection_reason ||
              `${app.label || app.card_type} was not approved.`,
        createdAt: app.reviewed_at || app.created_at,
        to: "/cards",
      });
    });

    items.sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );

    setNotifications(items.slice(0, 40));
    hydratedUserRef.current = userId;
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    if (typeof fetchTransactions === "function") {
      fetchTransactions(user.id);
    }
    loadInitialNotifications(user.id);
  }, [user?.id, fetchTransactions, loadInitialNotifications]);

  // Realtime subscriptions for user notifications
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload?.new;
          if (!row || row.sender_role === "user") return;
          const isReady = hydratedUserRef.current === user.id;
          pushNotification(
            {
              id: `msg-${row.id}`,
              kind: "message",
              title:
                row.sender_role === "system"
                  ? "System Notice"
                  : "Support Reply",
              body: row.body,
              createdAt: row.created_at || new Date().toISOString(),
              to: "/support",
            },
            { showToast: isReady && location.pathname !== "/support" }
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transactions",
        },
        (payload) => {
          const row = payload?.new;
          if (!row) return;
          if (row.sender_id !== user.id && row.receiver_id !== user.id) return;

          if (typeof fetchTransactions === "function") {
            fetchTransactions(user.id);
          }

          const amt = Number(row.amount || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
          const isCredit =
            row.type === "deposit" || row.receiver_id === user.id;
          const isReady = hydratedUserRef.current === user.id;

          pushNotification(
            {
              id: `tx-${row.id}-${row.status || "updated"}-${
                payload.eventType
              }`,
              kind: "transaction",
              title: `${row.type === "deposit" ? "Deposit" : "Transfer"} (${
                row.status || "updated"
              })`,
              body: `${isCredit ? "+" : "-"}$${amt} • ${
                row.description || row.reference || "Account activity"
              }`,
              createdAt: row.created_at || new Date().toISOString(),
              to: "/history",
            },
            { showToast: isReady }
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "card_applications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const row = payload?.new;
          if (!row || !["approved", "rejected"].includes(row.status)) return;
          const isReady = hydratedUserRef.current === user.id;

          pushNotification(
            {
              id: `card-${row.id}-${row.status}`,
              kind: "card",
              title:
                row.status === "approved"
                  ? "Card Approved & Issued"
                  : "Card Application Declined",
              body:
                row.status === "approved"
                  ? `${row.label || row.card_type} is ready in Manage Cards.`
                  : row.rejection_reason ||
                    `${row.label || row.card_type} was not approved.`,
              createdAt:
                row.reviewed_at || row.created_at || new Date().toISOString(),
              to: "/cards",
            },
            { showToast: isReady }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, location.pathname, fetchTransactions, pushNotification]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const markAllRead = () => {
    persistReadIds([...readIds, ...notifications.map((n) => n.id)]);
  };

  const handleOpenNotification = (item) => {
    persistReadIds([...readIds, item.id]);
    setNotifOpen(false);
    if (item.to) {
      navigate(item.to);
    }
  };

  useEffect(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e) => {
      if (notifPanelRef.current && !notifPanelRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [notifOpen]);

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
    <div className="min-h-screen overflow-x-hidden bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md sm:max-w-xl lg:max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6">
        {/* Compact Responsive Menu & Notification Trigger Bar */}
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

          <div className="relative" ref={notifPanelRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-navy dark:text-white hover:border-mexus-blue transition cursor-pointer"
            >
              <Bell className="w-4 h-4 text-mexus-blue" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-mexus-danger text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed sm:absolute left-3.5 right-3.5 sm:left-auto sm:right-0 mt-2 sm:w-80 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-mexus-border dark:border-mexus-darkBorder flex items-center justify-between">
                  <span className="text-xs font-bold text-mexus-navy dark:text-white">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-mexus-blue hover:underline cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-mexus-border dark:divide-mexus-darkBorder">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-mexus-muted dark:text-mexus-darkMuted">
                      No notifications yet for messages, transactions, or cards.
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const isUnread = !readIds.includes(item.id);
                      const ItemIcon =
                        item.kind === "message"
                          ? MessageSquare
                          : item.kind === "card"
                          ? CreditCard
                          : ArrowLeftRight;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleOpenNotification(item)}
                          className={`w-full text-left p-3.5 flex items-start gap-3 transition cursor-pointer ${
                            isUnread
                              ? "bg-mexus-light/50 dark:bg-mexus-blue/15"
                              : "hover:bg-mexus-background dark:hover:bg-mexus-darkBg/60"
                          }`}
                        >
                          <span className="w-8 h-8 rounded-xl bg-mexus-blue/10 text-mexus-blue flex items-center justify-center shrink-0 mt-0.5">
                            <ItemIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-mexus-navy dark:text-white truncate">
                                {item.title}
                              </p>
                              <span className="text-[10px] text-mexus-muted shrink-0">
                                {formatShortTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted line-clamp-2 mt-0.5">
                              {item.body}
                            </p>
                          </div>
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-mexus-blue shrink-0 mt-1.5" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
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
