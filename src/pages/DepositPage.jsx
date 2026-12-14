import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Plus,
  Clock,
  ArrowUpRight,
  Wallet,
  Copy,
  Check,
  Coins,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";
import { useBankStore } from "../store/useBankStore";

export default function DepositPage({ onNavigateTab }) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const addMoney = useBankStore((s) => s.addMoney);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);
  const actionLoading = useBankStore((s) => s.actionLoading);
  const error = useBankStore((s) => s.error);
  const clearBankError = useBankStore((s) => s.clearBankError);

  const [fundingOptions, setFundingOptions] = useState([]);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [description, setDescription] = useState("");
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [localError, setLocalError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  const loadFundingMethods = useCallback(async () => {
    setLoadingMethods(true);
    try {
      const { data, error: dbError } = await supabase
        .from("funding_methods")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (dbError) throw dbError;

      const list = Array.isArray(data) ? data : [];
      setFundingOptions(list);
      if (list.length > 0) {
        setSelectedOptionId((prev) =>
          list.some((item) => item.id === prev) ? prev : list[0].id
        );
      }
    } catch {
      setLocalError("Could not load deposit addresses from database.");
    } finally {
      setLoadingMethods(false);
    }
  }, []);

  useEffect(() => {
    loadFundingMethods();
  }, [loadFundingMethods]);

  const selectedOption =
    fundingOptions.find((opt) => opt.id === selectedOptionId) ||
    fundingOptions[0] ||
    null;

  const kycStatus = profile?.kyc_status || "unverified";
  const isUnlimited =
    kycStatus === "verified" && account?.max_balance_limit === null;

  const numericBalance = Number(account?.balance ?? 0);
  const maxBalanceCap =
    account?.max_balance_limit !== null &&
    account?.max_balance_limit !== undefined
      ? Number(account.max_balance_limit)
      : isUnlimited
      ? null
      : 100000.0;

  const maxLimitLabel =
    maxBalanceCap === null
      ? "Unlimited"
      : `$${maxBalanceCap.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;

  const handleCopyAddress = async () => {
    if (!selectedOption?.address) return;
    try {
      await navigator.clipboard.writeText(selectedOption.address);
      setCopiedAddress(true);
      toast.info(`${selectedOption.short_label} address copied.`);
      setTimeout(() => setCopiedAddress(false), 1800);
    } catch {
      setCopiedAddress(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    setLastReceipt(null);
    clearBankError?.();

    if (!selectedOption) {
      setLocalError("No active funding method is available right now.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 5000) {
      setLocalError("Enter a valid deposit amount greater than $5,000.00.");
      return;
    }

    if (
      maxBalanceCap !== null &&
      numericBalance + parsedAmount > maxBalanceCap
    ) {
      setLocalError(
        `Depositing $${parsedAmount.toLocaleString()} would exceed your ${maxLimitLabel} balance cap.`
      );
      return;
    }

    if (typeof addMoney !== "function") {
      setLocalError("Deposit action is not configured in useBankStore.");
      return;
    }

    const methodLabel = selectedOption.short_label;
    const shortDesc =
      description.trim().slice(0, 60) || `Deposit (${methodLabel})`;

    const res = await addMoney({
      amount: parsedAmount,
      method: methodLabel,
      asset: selectedOption.asset || "USD",
      network: selectedOption.network || null,
      walletAddress: selectedOption.address || null,
      txHash: txHash.trim() || null,
      description: shortDesc,
    });

    if (res && res.success === false) {
      setLocalError(res.error || "Unable to submit deposit.");
      return;
    }

    if (user?.id) {
      await Promise.all([
        fetchUserData?.(user.id),
        fetchTransactions?.(user.id),
      ]);
    }

    setLastReceipt({
      amount: parsedAmount,
      method: methodLabel,
      ref:
        res?.data?.reference ||
        `DEP-${Date.now().toString().slice(-6)}`,
    });
    setAmount("");
    setTxHash("");
    setDescription("");
    toast.info("Deposit submitted and pending admin approval.");
  };

  const activeError = localError || error;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
          Deposit Funds
        </h1>
      
      </div>

      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              Available Balance
            </p>
            <p className="text-lg font-bold text-mexus-navy dark:text-white">
              $
              {numericBalance.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>

        <div className="text-right text-xs">
          <p className="text-mexus-muted dark:text-mexus-darkMuted">
            Max Balance Cap
          </p>
          <p className="font-semibold text-mexus-navy dark:text-white">
            {maxLimitLabel}
          </p>
        </div>
      </div>

      {activeError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium"
        >
          {activeError}
        </div>
      )}

      {lastReceipt && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-mexus-warning/10 border border-mexus-warning/35 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-mexus-warning font-bold text-xs">
              <Clock className="w-4 h-4" />
              <span>Deposit Pending</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab?.("history")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
            >
              <span>View History</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Funding
          </label>
          <select
            value={selectedOptionId}
            disabled={loadingMethods || fundingOptions.length === 0}
            onChange={(e) => {
              setLocalError("");
              setSelectedOptionId(e.target.value);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
          >
            {loadingMethods ? (
              <option value="">Loading deposit methods...</option>
            ) : fundingOptions.length === 0 ? (
              <option value="">No active funding methods</option>
            ) : (
              fundingOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))
            )}
          </select>

          {fundingOptions.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2.5">
              {fundingOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setLocalError("");
                    setSelectedOptionId(opt.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                    selectedOption?.id === opt.id
                      ? "bg-mexus-blue text-white border-mexus-blue"
                      : "bg-mexus-background dark:bg-mexus-darkBg border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-white hover:border-mexus-blue"
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>{opt.short_label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedOption?.is_crypto && (
          <div className="rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-mexus-navy dark:text-white">
                {selectedOption.network} Deposit Address
              </span>
              <span className="text-[11px] font-semibold text-mexus-blue">
                {selectedOption.asset}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder px-3 py-2">
              <span className="font-mono text-xs break-all text-mexus-text dark:text-white">
                {selectedOption.address}
              </span>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-[11px] font-semibold cursor-pointer"
              >
                {copiedAddress ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-mexus-success" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {selectedOption.hint && (
              <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                {selectedOption.hint}
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">
                Tx Hash (Optional)
              </label>
              <input
                type="text"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder="Paste blockchain TxID"
                className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs font-mono focus:outline-none focus:border-mexus-blue"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Amount (USD) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => {
              setLocalError("");
              setAmount(e.target.value);
            }}
            placeholder="0.00"
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-semibold focus:outline-none focus:border-mexus-blue"
          />
          <div className="flex flex-wrap gap-2 mt-2">
            {[100, 500, 1000, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setLocalError("");
                  setAmount(String(preset));
                }}
                className="px-2.5 py-1 rounded-lg bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[11px] font-semibold hover:border-mexus-blue transition cursor-pointer"
              >
                +${preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            Short Note (Optional)
          </label>
          <input
            type="text"
            maxLength={60}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Deposit (USDT TRC-20)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
          />
        </div>

        <button
          type="submit"
          disabled={actionLoading || loadingMethods || !selectedOption}
          className="w-full flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{actionLoading ? "Depositing..." : "Deposit"}</span>
        </button>
      </form>
    </div>
  );
}