import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  Search,
  Download,
  Mail,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  X,
  Copy,
  Check,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";
import { getTransactionMeta } from "../utils/txDisplay";
import {
  generateBankStatementPdf,
  loadImageAsDataUrl,
} from "../utils/generateBankStatementPdf";
import approvedStamp from "../assets/approved-stamp.png";

function extractTransferDetails(tx) {
  const raw = tx?.metadata?.transfer_details || tx?.transfer_details || null;
  if (raw && typeof raw === "object") {
    return {
      recipient_name: raw.recipient_name || "",
      account_number: raw.account_number || "",
      bank_name: raw.bank_name || "",
      routing_number:
        raw.routing_number ||
        tx?.routing_number ||
        tx?.metadata?.routing_number ||
        "",
      swift_bic: raw.swift_bic || "",
      country: raw.country || "",
      note: raw.note || "",
    };
  }

  // Fallback for rows where details were encoded into description
  const desc = String(tx?.description || "");
  const routingFallback =
    tx?.routing_number || tx?.metadata?.routing_number || "";
  if (!desc && !routingFallback) return null;

  const toMatch = desc.match(/Transfer to\s+"([^"]+)"/i);
  const bankMatch = desc.match(/\(([^(),]+),\s*([^)]+)\)/);
  const swiftMatch = desc.match(/\b([A-Z]{6}[A-Z0-9]{2,5})\b/);

  if (!toMatch && !bankMatch && !swiftMatch && !routingFallback) return null;

  return {
    recipient_name: toMatch ? toMatch[1].trim() : "",
    account_number: "",
    bank_name: bankMatch ? bankMatch[1].trim() : "",
    routing_number: routingFallback,
    swift_bic: swiftMatch ? swiftMatch[1].trim() : "",
    country: bankMatch ? bankMatch[2].trim() : "",
    note: "",
  };
}

export default function HistoryPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [emailingStatement, setEmailingStatement] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all' | 'credit' | 'debit'
  const [selectedTx, setSelectedTx] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const loadTransactions = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      setTransactions(Array.isArray(data) ? data : []);
    } catch {
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [user?.id]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const meta = getTransactionMeta(tx, user?.id);
      const direction = meta.isIncoming ? "credit" : "debit";

      if (filterType !== "all" && direction !== filterType) {
        return false;
      }

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const details = extractTransferDetails(tx);
      const haystack = [
        tx.description,
        tx.reference,
        tx.type,
        tx.status,
        String(tx.amount),
        details?.recipient_name,
        details?.account_number,
        details?.bank_name,
        details?.routing_number,
        details?.swift_bic,
        details?.country,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [transactions, filterType, search, user?.id]);

  const handleCopyRef = async (ref) => {
    if (!ref) return;
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1600);
    } catch {
      setCopiedRef(false);
    }
  };

  const buildStatement = async () => {
  const sortedAsc = [...filteredTransactions].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  const startDate =
    sortedAsc[0]?.created_at || new Date().toISOString();
  const endDate =
    sortedAsc[sortedAsc.length - 1]?.created_at || new Date().toISOString();

  const totalDelta = sortedAsc.reduce((acc, tx) => {
    const meta = getTransactionMeta(tx, user?.id);
    const amt = Math.abs(Number(tx.amount || 0));
    return meta.isIncoming ? acc + amt : acc - amt;
  }, 0);

  const currentBalance = Number(account?.balance ?? 0);
  const openingBalance = currentBalance - totalDelta;

  const normalizedTxs = sortedAsc.map((tx) => {
    const meta = getTransactionMeta(tx, user?.id);
    return {
      ...tx,
      direction: meta.isIncoming ? "credit" : "debit",
    };
  });

  const statement = await generateBankStatementPdf({
    profile: {
      id: user?.id,
      full_name: profile?.full_name || user?.user_metadata?.full_name,
      account_number: profile?.account_number || account?.account_number,
      address: profile?.address || "",
      email: user?.email || "",
    },
    transactions: normalizedTxs,
    startDate,
    endDate,
    openingBalance,
  });

  return { statement, startDate, endDate };
};


  const handleDownloadPdf = async () => {
    if (filteredTransactions.length === 0) {
      toast.info("No transactions to include in the statement.");
      return;
    }

    const { statement } = await buildStatement();
    statement.download();
    toast.success("Account statement PDF downloaded.");
  };

  const handleEmailStatement = async () => {
    if (filteredTransactions.length === 0) {
      toast.info("No transactions to send in the statement.");
      return;
    }
    if (!user?.email) {
      toast.error("No email address found for your account.");
      return;
    }

    setEmailingStatement(true);
    try {
      const { statement, startDate, endDate } = await buildStatement();
      const periodLabel = `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;

      const { data, error } = await supabase.functions.invoke(
        "send-bank-statement",
        {
          body: {
            toEmail: user.email,
            fullName: profile?.full_name || "Valued Customer",
            periodLabel,
            fileName: statement.fileName,
            pdfBase64: statement.getBase64(),
          },
        }
      );

      if (error) throw error;
      if (data && data.success === false) {
        throw new Error(data.error || "Unable to send statement email.");
      }

      toast.success(`Statement sent to ${user.email}.`);
    } catch (err) {
      toast.error(err?.message || "Failed to email bank statement.");
    } finally {
      setEmailingStatement(false);
    }
  };

  const selectedMeta = selectedTx
    ? getTransactionMeta(selectedTx, user?.id)
    : null;
  const selectedDetails = selectedTx ? extractTransferDetails(selectedTx) : null;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Transaction History
          </h1>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={loadTransactions}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs font-semibold hover:border-mexus-blue transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={emailingStatement}
              onClick={handleEmailStatement}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard hover:border-mexus-blue disabled:opacity-60 text-xs font-semibold transition cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{emailingStatement ? "Sending..." : "Email PDF"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by description, recipient, bank, country, or reference..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-sm focus:outline-none focus:border-mexus-blue"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
          {[
            ["all", "All"],
            ["credit", "Incoming"],
            ["debit", "Outgoing"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filterType === key
                  ? "bg-mexus-blue text-white"
                  : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder divide-y divide-mexus-border dark:divide-mexus-darkBorder overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Loading transactions...
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-mexus-muted dark:text-mexus-darkMuted">
            No transactions match your current filter.
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const meta = getTransactionMeta(tx, user?.id);
            const details = extractTransferDetails(tx);
            const rowTitle =
              details?.recipient_name ||
              tx.description ||
              (meta.isIncoming ? "Deposit" : "Withdrawal");

            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => {
                  setCopiedRef(false);
                  setSelectedTx(tx);
                }}
                className="w-full flex items-center justify-between gap-4 p-4 text-left hover:bg-mexus-background/60 dark:hover:bg-mexus-darkBg/50 transition cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.tone.iconBg}`}
                  >
                    {meta.isIncoming ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-mexus-navy dark:text-white truncate">
                      {rowTitle}
                    </p>
                    <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                      {tx.created_at
                        ? new Date(tx.created_at).toLocaleString()
                        : "Recent"}{" "}
                      {details?.bank_name ? `• ${details.bank_name}` : ""}{" "}
                      {details?.country ? `(${details.country})` : ""}{" "}
                      {tx.reference ? `• Ref: ${tx.reference}` : ""}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className={`text-sm font-bold ${meta.tone.amountColor}`}>
                    {meta.formattedAmount}
                  </p>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${meta.tone.badgeColor}`}
                  >
                    {meta.statusLabel}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Transaction Details Modal */}
      {selectedTx && selectedMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Transaction Details"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-mexus-navy dark:text-white">
                Transaction Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg hover:bg-mexus-background dark:hover:bg-mexus-darkBg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3 px-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg text-center">
              <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                {selectedMeta.isIncoming ? "Deposit" : "Withdrawal"}
              </p>
              <p
                className={`text-2xl font-bold mt-1 ${selectedMeta.tone.amountColor}`}
              >
                {selectedMeta.formattedAmount}
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Status
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${selectedMeta.tone.badgeColor}`}
                >
                  {selectedMeta.statusLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Date
                </span>
                <span className="font-medium text-mexus-navy dark:text-white">
                  {selectedTx.created_at
                    ? new Date(selectedTx.created_at).toLocaleString()
                    : "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Description
                </span>
                <span className="font-medium text-mexus-navy dark:text-white text-right">
                  {selectedTx.description ||
                    (selectedMeta.isIncoming ? "Deposit" : "Withdrawal")}
                </span>
              </div>

              {selectedDetails &&
                (selectedDetails.recipient_name ||
                  selectedDetails.account_number ||
                  selectedDetails.bank_name ||
                  selectedDetails.routing_number ||
                  selectedDetails.swift_bic ||
                  selectedDetails.country) && (
                  <div className="pt-2.5 mt-1 border-t border-mexus-border dark:border-mexus-darkBorder space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-mexus-muted dark:text-mexus-darkMuted">
                      Recipient Details
                    </p>

                    {selectedDetails.recipient_name && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Name
                        </span>
                        <span className="font-semibold text-mexus-navy dark:text-white text-right">
                          {selectedDetails.recipient_name}
                        </span>
                      </div>
                    )}

                    {selectedDetails.account_number && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Account / IBAN
                        </span>
                        <span className="font-mono font-semibold text-mexus-navy dark:text-white text-right break-all">
                          {selectedDetails.account_number}
                        </span>
                      </div>
                    )}

                    {selectedDetails.bank_name && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Bank Name
                        </span>
                        <span className="font-semibold text-mexus-navy dark:text-white text-right">
                          {selectedDetails.bank_name}
                        </span>
                      </div>
                    )}

                    {selectedDetails.routing_number && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Routing Number
                        </span>
                        <span className="font-mono font-semibold text-mexus-navy dark:text-white text-right">
                          {selectedDetails.routing_number}
                        </span>
                      </div>
                    )}

                    {selectedDetails.swift_bic && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          SWIFT / BIC
                        </span>
                        <span className="font-mono font-semibold text-mexus-navy dark:text-white text-right">
                          {selectedDetails.swift_bic}
                        </span>
                      </div>
                    )}

                    {selectedDetails.country && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Country
                        </span>
                        <span className="font-semibold text-mexus-navy dark:text-white text-right">
                          {selectedDetails.country}
                        </span>
                      </div>
                    )}

                    {selectedDetails.note && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-mexus-muted dark:text-mexus-darkMuted">
                          Note
                        </span>
                        <span className="font-medium text-mexus-navy dark:text-white text-right">
                          {selectedDetails.note}
                        </span>
                      </div>
                    )}
                  </div>
                )}

              <div className="flex items-center justify-between gap-3 pt-1 border-t border-mexus-border dark:border-mexus-darkBorder">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Reference
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyRef(selectedTx.reference)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-mexus-blue hover:underline cursor-pointer"
                >
                  <span>{selectedTx.reference || selectedTx.id}</span>
                  {copiedRef ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="w-full py-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
