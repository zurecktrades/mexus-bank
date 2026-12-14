import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  Search,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";

export default function HistoryPage() {
  const user = useAuthStore((s) => s.user);
  const account = useAuthStore((s) => s.account);

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all' | 'credit' | 'debit'

  const loadTransactions = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      let query = supabase
        .from("transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (account?.id) {
        query = query.eq("account_id", account.id);
      } else {
        query = query.eq("user_id", user.id);
      }

      const { data, error } = await query;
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
  }, [user?.id, account?.id]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const direction =
        tx.direction ||
        (Number(tx.amount) >= 0 && tx.type === "credit" ? "credit" : "debit");

      if (filterType !== "all" && direction !== filterType) {
        return false;
      }

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const haystack = [
        tx.title,
        tx.description,
        tx.counterparty,
        tx.reference,
        tx.type,
        String(tx.amount),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [transactions, filterType, search]);

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      toast.info("No transactions to export for the current filter.");
      return;
    }

    const headers = ["Date", "Type", "Description", "Reference", "Amount"];
    const rows = filteredTransactions.map((tx) => {
      const dateStr = tx.created_at
        ? new Date(tx.created_at).toISOString()
        : "";
      const label = (
        tx.title ||
        tx.description ||
        tx.counterparty ||
        "Mexus Transaction"
      ).replaceAll('"', '""');
      const ref = (tx.reference || tx.id || "").toString().replaceAll('"', '""');
      const amt = Number(tx.amount ?? 0).toFixed(2);
      return [
        `"${dateStr}"`,
        `"${tx.type || "transfer"}"`,
        `"${label}"`,
        `"${ref}"`,
        `"${amt}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mexus-statement-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Account statement exported as CSV.");
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mexus-blue">
            LEDGER &amp; STATEMENTS
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Transaction History
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadTransactions}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs font-semibold hover:border-mexus-blue transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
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
            placeholder="Search by description, reference, or amount..."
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
      <div className="rounded-3xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder divide-y divide-mexus-border dark:divide-mexus-darkBorder overflow-hidden">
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
            const isCredit =
              tx.direction === "credit" || tx.type === "deposit" || tx.type === "credit";
            const amt = Math.abs(Number(tx.amount ?? 0));

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-4 p-4 hover:bg-mexus-background/60 dark:hover:bg-mexus-darkBg/50 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isCredit
                        ? "bg-mexus-success/12 text-mexus-success"
                        : "bg-mexus-blue/12 text-mexus-blue"
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-mexus-navy dark:text-white truncate">
                      {tx.title ||
                        tx.description ||
                        tx.counterparty ||
                        "Mexus Transfer"}
                    </p>
                    <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                      {tx.created_at
                        ? new Date(tx.created_at).toLocaleString()
                        : "Recent"}{" "}
                      {tx.reference ? `• Ref: ${tx.reference}` : ""}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`text-sm font-bold ${
                      isCredit
                        ? "text-mexus-success"
                        : "text-mexus-navy dark:text-white"
                    }`}
                  >
                    {isCredit ? "+" : "-"}$
                    {amt.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-mexus-muted dark:text-mexus-darkMuted">
                    {tx.status || "completed"}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}