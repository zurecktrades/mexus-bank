import React, { useEffect, useState } from "react";
import {
  Send,
  Plus,
  CreditCard,
  History,
  AlertTriangle,
  Clock,
  BadgeCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  Home,
  MessageSquare,
  User,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

const NAV_ITEMS = [
  { id: "dashboard", label: "Home", icon: Home },
  { id: "transfers", label: "Transfers", icon: Send },
  { id: "cards", label: "Cards", icon: CreditCard },
  { id: "support", label: "Support", icon: MessageSquare },
  { id: "profile", label: "Profile", icon: User },
];

export default function Dashboard({
  activeTab = "dashboard",
  onOpenKyc,
  onOpenTransfer,
  onNavigateTab,
}) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const transactions = useBankStore((s) => s.transactions);
  const loadingTx = useBankStore((s) => s.loadingTx);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const [hideBalance, setHideBalance] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const accountNumber =
    profile?.account_number || user?.user_metadata?.account_number || "";

  useEffect(() => {
    if (user?.id && !profile?.account_number && typeof fetchUserData === "function") {
      fetchUserData(user.id);
    }
  }, [user?.id, profile?.account_number, fetchUserData]);

  const kycStatus = profile?.kyc_status || "unverified";
  const isUnlimited =
    kycStatus === "verified" && account?.max_balance_limit === null;

  const numericBalance = Number(account?.balance ?? 0);
  const formattedBalance = numericBalance.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const maxBalanceCap =
    account?.max_balance_limit !== null &&
    account?.max_balance_limit !== undefined
      ? Number(account.max_balance_limit)
      : isUnlimited
      ? null
      : 2500;

  const transferCap =
    account?.single_transfer_limit !== null &&
    account?.single_transfer_limit !== undefined
      ? Number(account.single_transfer_limit)
      : isUnlimited
      ? null
      : 500;

  const maxLimitLabel =
    maxBalanceCap === null
      ? "Unlimited"
      : `$${maxBalanceCap.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;

  const transferLimitLabel =
    transferCap === null
      ? "Unlimited"
      : `$${transferCap.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;

  const initials = (profile?.full_name || user?.email || "MB")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleCopyAccount = async () => {
    if (!accountNumber) return;
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 1800);
    } catch {
      setCopiedAcc(false);
    }
  };

  const handleRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await Promise.all([
      typeof fetchUserData === "function" ? fetchUserData(user.id) : Promise.resolve(),
      typeof fetchTransactions === "function"
        ? fetchTransactions(user.id)
        : Promise.resolve(),
    ]);
    setRefreshing(false);
  };

  const recentTransactions = transactions.slice(0, 4);

  return (
    <div className="space-y-5 pb-20">
      {/* Top App Bar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo className="h-8 w-auto object-contain" alt="Mexus Bank" />
          <div className="border-l border-mexus-border dark:border-mexus-darkBorder pl-2.5">
            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted leading-none">
              Welcome back,
            </p>
            <h1 className="font-bold text-sm text-mexus-navy dark:text-white mt-0.5 leading-tight">
              {profile?.full_name || "Mexus Customer"}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab?.("support")}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs font-semibold text-mexus-blue hover:border-mexus-blue transition cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat &amp; Call</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loadingTx}
            aria-label="Refresh account data"
            className="p-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-mexus-text dark:text-mexus-darkText hover:border-mexus-blue transition cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                refreshing || loadingTx ? "animate-spin text-mexus-blue" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.("profile")}
            aria-label="Open profile"
            className="w-9 h-9 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue font-bold text-xs flex items-center justify-center cursor-pointer"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* KYC Status Banner */}
      {kycStatus !== "verified" && (
        <div
          className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
            kycStatus === "pending"
              ? "bg-mexus-light/80 dark:bg-mexus-blue/10 border-mexus-blue/30"
              : "bg-mexus-warning/10 border-mexus-warning/40"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {kycStatus === "pending" ? (
              <Clock className="w-5 h-5 text-mexus-blue shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-mexus-warning shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-mexus-navy dark:text-white">
                {kycStatus === "pending"
                  ? "Verification Under Review"
                  : kycStatus === "rejected"
                  ? "Verification Rejected — Action Required"
                  : "Complete Verification"}
              </p>
              <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5 leading-snug">
                {kycStatus === "pending"
                  ? `Submitted. Current cap: ${maxLimitLabel} balance, ${transferLimitLabel} transfer.`
                  : `Unverified cap: ${maxLimitLabel} balance, ${transferLimitLabel} transfer. Verify for unlimited.`}
              </p>
            </div>
          </div>

          {kycStatus !== "pending" && (
            <button
              type="button"
              onClick={onOpenKyc}
              className="shrink-0 bg-mexus-warning hover:opacity-90 text-white font-semibold text-xs px-3 py-2 rounded-xl transition cursor-pointer"
            >
              Verify Now
            </button>
          )}
        </div>
      )}

      {/* Main Balance Hero Card */}
      <section className="rounded-3xl bg-gradient-to-br from-mexus-navy via-[#0A2563] to-mexus-blue p-5 text-white shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-blue-200">
            Available Balance • {account?.currency || "USD"}
          </span>

          <button
            type="button"
            onClick={() => setHideBalance((prev) => !prev)}
            aria-label={hideBalance ? "Show balance" : "Hide balance"}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            {hideBalance ? (
              <Eye className="w-4 h-4" />
            ) : (
              <EyeOff className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <p className="text-3xl font-bold tracking-tight">
            {hideBalance ? "••••••••" : `$${formattedBalance}`}
          </p>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs font-mono text-blue-100">
            Acct: {accountNumber || "Loading..."}
          </span>
          {accountNumber && (
            <button
              type="button"
              onClick={handleCopyAccount}
              aria-label="Copy account number"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-white transition cursor-pointer"
            >
              {copiedAcc ? (
                <>
                  <Check className="w-3 h-3 text-emerald-300" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 font-medium">
            {isUnlimited ? (
              <>
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Verified • Unlimited</span>
              </>
            ) : (
              <span>
                Max: {maxLimitLabel} • Tx: {transferLimitLabel}
              </span>
            )}
          </span>

          <span className="uppercase tracking-wider font-semibold text-blue-200">
            {kycStatus}
          </span>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick Actions" className="grid grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() =>
            onOpenTransfer ? onOpenTransfer("send") : onNavigateTab?.("transfers")
          }
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Send</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenTransfer ? onOpenTransfer("add") : onNavigateTab?.("transfers")
          }
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <Plus className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Add Money</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("cards")}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Cards</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("history")}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">History</span>
        </button>
      </section>

      {/* Recent Activity */}
      <section className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-sm text-mexus-navy dark:text-white">
            Recent Activity
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab?.("history")}
            className="text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
          >
            See all
          </button>
        </div>

        {loadingTx && recentTransactions.length === 0 ? (
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted py-6 text-center">
            Loading recent activity...
          </p>
        ) : recentTransactions.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-xs font-medium text-mexus-text dark:text-mexus-darkText">
              No transactions yet
            </p>
            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted mt-1">
              Transfers and deposits will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-mexus-border dark:divide-mexus-darkBorder">
            {recentTransactions.map((tx) => {
              const isIncoming =
                tx.receiver_id === user?.id && tx.sender_id !== user?.id;
              const formattedAmt = Number(tx.amount || 0).toLocaleString(
                "en-US",
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              );
              const dateStr = tx.created_at
                ? new Date(tx.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "";

              return (
                <div
                  key={tx.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncoming
                          ? "bg-mexus-success/10 text-mexus-success"
                          : "bg-mexus-danger/10 text-mexus-danger"
                      }`}
                    >
                      {isIncoming ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-mexus-text dark:text-mexus-darkText truncate">
                        {tx.description ||
                          (isIncoming
                            ? "Incoming Transfer"
                            : "Outgoing Transfer")}
                      </p>
                      <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                        {dateStr} • {tx.reference}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold shrink-0 ${
                      isIncoming
                        ? "text-mexus-success"
                        : "text-mexus-text dark:text-mexus-darkText"
                    }`}
                  >
                    {isIncoming ? `+$${formattedAmt}` : `-$${formattedAmt}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Primary Navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-mexus-border dark:border-mexus-darkBorder bg-mexus-white/95 dark:bg-mexus-darkCard/95 backdrop-blur"
      >
        <div className="max-w-xl mx-auto grid grid-cols-5 px-2 py-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigateTab?.(id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  isActive
                    ? "text-mexus-blue bg-mexus-light/70 dark:bg-mexus-blue/15"
                    : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
