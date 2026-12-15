import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Download,
  Building2,
  Globe,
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
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";
import { getTransactionMeta } from "../utils/txDisplay";

export default function Dashboard({ onNavigateTab }) {
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const transactions = useBankStore((s) => s.transactions || []);
  const loadingTx = useBankStore((s) => s.loadingTx);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const [hideBalance, setHideBalance] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const accountNumber =
    profile?.account_number || user?.user_metadata?.account_number || "";

  useEffect(() => {
    if (
      user?.id &&
      !profile?.account_number &&
      typeof fetchUserData === "function"
    ) {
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
      : 100000;

  const transferCap =
    account?.single_transfer_limit !== null &&
    account?.single_transfer_limit !== undefined
      ? Number(account.single_transfer_limit)
      : isUnlimited
      ? null
      : 10000;

  const maxLimitLabel =
    maxBalanceCap === null
      ? "Unlimited"
      : `$${maxBalanceCap.toLocaleString("en-US", {
          minimumFractionDigits: 0,
        })}`;

  const transferLimitLabel =
    transferCap === null
      ? "Unlimited"
      : `$${transferCap.toLocaleString("en-US", {
          minimumFractionDigits: 0,
        })}`;

  const displayName = profile?.full_name || "Mexus Customer";

  const initials = (profile?.full_name || user?.email || "MB")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const goToRoute = (path, tabId, state) => {
    if (state) {
      navigate(path, { state });
      return;
    }
    if (typeof onNavigateTab === "function" && tabId) {
      onNavigateTab(tabId);
      return;
    }
    navigate(path);
  };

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
      typeof fetchUserData === "function"
        ? fetchUserData(user.id)
        : Promise.resolve(),
      typeof fetchTransactions === "function"
        ? fetchTransactions(user.id)
        : Promise.resolve(),
    ]);
    setRefreshing(false);
  };

  const recentTransactions = transactions.slice(0, 4);

  return (
    <div className="space-y-3.5 pb-4">
      {/* Top App Bar */}
      <header className="flex items-center justify-between">
        <span className="text-base font-bold tracking-tight text-mexus-navy dark:text-white">
          Dashboard
        </span>

        <button
          type="button"
          onClick={() => goToRoute("/profile", "profile")}
          aria-label="Open profile"
          className="w-9 h-9 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue font-bold text-xs flex items-center justify-center cursor-pointer"
        >
          {initials}
        </button>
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
          <div className="flex items-center gap-2.5">
            {kycStatus === "pending" ? (
              <Clock className="w-5 h-5 text-mexus-blue shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-mexus-warning shrink-0" />
            )}
            <div className="text-xs">
              <p className="font-bold text-mexus-navy dark:text-white">
                {kycStatus === "pending"
                  ? "Verification Under Review"
                  : kycStatus === "rejected"
                  ? "Verification Rejected — Action Required"
                  : "Complete Kyc Verification"}
              </p>
            </div>
          </div>

          {kycStatus !== "pending" && (
            <button
              type="button"
              onClick={() => navigate("/kyc")}
              className="shrink-0 bg-mexus-warning hover:opacity-90 text-white font-semibold text-xs px-3 py-2 rounded-xl transition cursor-pointer"
            >
              Verify Now
            </button>
          )}
        </div>
      )}

      {/* Main Balance Hero Card (with Logo & Name inside Hero) */}
      <section className="rounded-2xl bg-gradient-to-br from-mexus-navy via-[#0A2563] to-mexus-blue p-5 text-white shadow-md">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
          <div className="inline-flex items-center rounded-lg bg-white/95 px-2.5 py-1">
            <BrandLogo className="h-6 w-auto object-contain" alt="Mexus Bank" />
          </div>

          <div className="text-right min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-blue-200">
              Welcome back
            </p>
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              {displayName}
            </p>
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between">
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

        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-3xl font-bold tracking-tight">
            {hideBalance ? "••••••••" : `$${formattedBalance}`}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loadingTx}
            aria-label="Refresh account data"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${
                refreshing || loadingTx ? "animate-spin text-sky-300" : ""
              }`}
            />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono text-blue-100 truncate">
              Acct: {accountNumber || "Loading..."}
            </span>
            {accountNumber && (
              <button
                type="button"
                onClick={handleCopyAccount}
                aria-label="Copy account number"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-white transition cursor-pointer shrink-0"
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

          <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-200 shrink-0">
            {kycStatus}
          </span>
        </div>
      </section>

      {/* Standalone Limit Pill */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-[11px] font-bold shrink-0">
            {isUnlimited ? (
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span>Limit</span>
          </span>
          <span className="text-xs font-semibold text-mexus-navy dark:text-white truncate">
            {isUnlimited
              ? "Verified • Unlimited"
              : `Max: ${maxLimitLabel} • Tx: ${transferLimitLabel}`}
          </span>
        </div>

        {!isUnlimited && (
          <button
            type="button"
            onClick={() => navigate("/kyc")}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-mexus-blue hover:underline shrink-0 cursor-pointer"
          >
            <span>Upgrade</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Quick Actions: Deposit, Local Transfer, International Transfer, Cards, History */}
      <section
        aria-label="Quick Actions"
        className="grid grid-cols-3 sm:grid-cols-5 gap-2.5"
      >
        <button
          type="button"
          onClick={() => goToRoute("/deposit", "deposit")}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <Download className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-center leading-tight">
            Deposit
          </span>
        </button>

        <button
          type="button"
          onClick={() => goToRoute("/transfers", "transfers", { mode: "local" })}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-center leading-tight">
            Local Transfer
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/international-transfer")}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <Globe className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-center leading-tight">
            International Transfer
          </span>
        </button>

        <button
          type="button"
          onClick={() => goToRoute("/cards", "cards")}
          className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-center leading-tight">
            Cards
          </span>
        </button>

        <button
          type="button"
          onClick={() => goToRoute("/history", "history")}
          className="col-span-2 sm:col-span-1 flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-center leading-tight">
            History
          </span>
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
            onClick={() => goToRoute("/history", "history")}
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
              const meta = getTransactionMeta(tx, user?.id);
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
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${meta.tone.iconBg}`}
                    >
                      {meta.isIncoming ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-mexus-text dark:text-mexus-darkText truncate">
                          {tx.description ||
                            (meta.isIncoming ? "Deposit" : "Withdrawal")}
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold capitalize shrink-0 ${meta.tone.badgeColor}`}
                        >
                          {meta.statusLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                        {dateStr} • {tx.reference}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold shrink-0 ${meta.tone.amountColor}`}
                  >
                    {meta.formattedAmount}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}