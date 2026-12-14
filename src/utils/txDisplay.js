export function getTransactionMeta(tx, currentUserId) {
  const isIncoming =
    tx?.type === "deposit" ||
    (currentUserId &&
      tx?.receiver_id === currentUserId &&
      tx?.sender_id !== currentUserId);

  const rawStatus = (tx?.status || "completed").toLowerCase();
  const isPending = rawStatus === "pending";
  const isFailed =
    rawStatus === "failed" ||
    rawStatus === "rejected" ||
    rawStatus === "cancelled";

  // Color palette: amber for pending, red for failed, green for completed/success
  let tone = {
    iconBg: isIncoming
      ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
      : "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    amountColor: isIncoming
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-rose-600 dark:text-rose-400",
    badgeColor:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  };

  if (isPending) {
    tone = {
      iconBg: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      amountColor: "text-amber-600 dark:text-amber-400",
      badgeColor: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
    };
  } else if (isFailed) {
    tone = {
      iconBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
      amountColor: "text-rose-600 dark:text-rose-400",
      badgeColor: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
    };
  }

  const sign = isIncoming ? "+" : "-";
  const formattedAbsAmount = Number(Math.abs(Number(tx?.amount ?? 0))).toLocaleString(
    "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );

  return {
    isIncoming,
    isPending,
    isFailed,
    statusLabel: rawStatus,
    sign,
    formattedAmount: `${sign}$${formattedAbsAmount}`,
    tone,
  };
}