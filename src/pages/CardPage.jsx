import React, { useState } from "react";
import { toast } from "react-toastify";
import {
  CreditCard,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Wifi,
  Plus,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

const INITIAL_CARDS = [
  {
    id: "card-virtual-1",
    label: "Mexus Virtual Card",
    brand: "Virtual Visa",
    last4: "3294",
    fullNumber: "4532 8910 4412 3294",
    expiry: "09/29",
    cvv: "842",
    frozen: false,
    onlinePayments: true,
    monthlyLimit: 2500,
    spentThisMonth: 640,
  },
  {
    id: "card-spending-2",
    label: "Everyday Spend Pass",
    brand: "Mexus Debit",
    last4: "7819",
    fullNumber: "5337 6024 9183 7819",
    expiry: "04/28",
    cvv: "319",
    frozen: false,
    onlinePayments: true,
    monthlyLimit: 5000,
    spentThisMonth: 1280,
  },
];

export default function CardsPage() {
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);

  const [cards, setCards] = useState(INITIAL_CARDS);
  const [selectedCardId, setSelectedCardId] = useState(INITIAL_CARDS[0].id);
  const [revealedIds, setRevealedIds] = useState({});

  const activeCard =
    cards.find((c) => c.id === selectedCardId) || cards[0] || null;
  const holderName =
    profile?.full_name ||
    [profile?.legal_first_name, profile?.legal_last_name]
      .filter(Boolean)
      .join(" ") ||
    "Mexus Member";

  const balance = Number(account?.balance ?? 0);

  const toggleReveal = (cardId) => {
    setRevealedIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const toggleFreeze = (cardId) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const nextFrozen = !c.frozen;
        toast.info(
          nextFrozen ? `${c.label} frozen.` : `${c.label} unfrozen.`
        );
        return { ...c, frozen: nextFrozen };
      })
    );
  };

  const toggleOnline = (cardId) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const nextOnline = !c.onlinePayments;
        toast.success(
          `Online payments ${nextOnline ? "enabled" : "disabled"} for ${c.label}.`
        );
        return { ...c, onlinePayments: nextOnline };
      })
    );
  };

  const handleIssueCard = () => {
    if (cards.length >= 4) {
      toast.warning("Maximum of 4 active cards reached on this account.");
      return;
    }
    const randomLast4 = String(Math.floor(1000 + Math.random() * 9000));
    const newCard = {
      id: `card-custom-${Date.now()}`,
      label: `Mexus Virtual #${cards.length + 1}`,
      brand: "Virtual Visa",
      last4: randomLast4,
      fullNumber: `4532 9940 1208 ${randomLast4}`,
      expiry: "11/29",
      cvv: String(Math.floor(100 + Math.random() * 899)),
      frozen: false,
      onlinePayments: true,
      monthlyLimit: 1500,
      spentThisMonth: 0,
    };
    setCards((prev) => [...prev, newCard]);
    setSelectedCardId(newCard.id);
    toast.success(`Issued ${newCard.label} ending in ${randomLast4}.`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mexus-blue">
            CARDS &amp; SPEND CONTROLS
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Your Cards
          </h1>
        </div>

        <button
          type="button"
          onClick={handleIssueCard}
          className="inline-flex items-center gap-2 bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Virtual Card</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Linked Account Balance
          </p>
          <p className="text-xl font-extrabold text-mexus-navy dark:text-white mt-1">
            ${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Active Cards
          </p>
          <p className="text-xl font-extrabold text-mexus-navy dark:text-white mt-1">
            {cards.filter((c) => !c.frozen).length} / {cards.length}
          </p>
        </div>

        <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Account Number
          </p>
          <p className="text-sm font-mono font-bold text-mexus-blue mt-2">
            {profile?.account_number || "••••••••••"}
          </p>
        </div>
      </div>

      {activeCard && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Card Preview */}
          <div className="lg:col-span-6 space-y-4">
            <div
              className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 text-white shadow-xl transition ${
                activeCard.frozen
                  ? "bg-gradient-to-br from-slate-600 via-slate-700 to-slate-900 opacity-85"
                  : "bg-gradient-to-br from-mexus-navy via-[#0D3B91] to-mexus-blue"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15">
                  {activeCard.frozen ? "Frozen" : activeCard.brand}
                </span>
                <Wifi className="w-5 h-5 rotate-90 opacity-80" />
              </div>

              <div className="mt-8">
                <p className="text-[11px] uppercase tracking-wider text-blue-100/75">
                  {activeCard.label}
                </p>
                <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tracking-widest">
                  {revealedIds[activeCard.id]
                    ? activeCard.fullNumber
                    : `•••• •••• •••• ${activeCard.last4}`}
                </p>
              </div>

              <div className="mt-7 flex items-end justify-between text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-blue-100/65">
                    Cardholder
                  </p>
                  <p className="font-semibold mt-0.5">{holderName}</p>
                </div>

                <div className="flex items-center gap-5 text-right">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-blue-100/65">
                      Expires
                    </p>
                    <p className="font-mono font-semibold mt-0.5">
                      {activeCard.expiry}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-blue-100/65">
                      CVV
                    </p>
                    <p className="font-mono font-semibold mt-0.5">
                      {revealedIds[activeCard.id] ? activeCard.cvv : "•••"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Switcher Pills */}
            <div className="flex flex-wrap gap-2">
              {cards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCardId(card.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    card.id === activeCard.id
                      ? "bg-mexus-blue text-white border-mexus-blue"
                      : "bg-mexus-white dark:bg-mexus-darkCard border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-white"
                  }`}
                >
                  {card.label} (••{card.last4})
                </button>
              ))}
            </div>
          </div>

          {/* Card Controls */}
          <div className="lg:col-span-6 rounded-3xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-mexus-navy dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-mexus-blue" />
                <span>Card Controls</span>
              </h2>
              <button
                type="button"
                onClick={() => toggleReveal(activeCard.id)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
              >
                {revealedIds[activeCard.id] ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    <span>Hide Details</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    <span>Reveal Details</span>
                  </>
                )}
              </button>
            </div>

            {/* Monthly Spend Progress */}
            <div className="p-4 rounded-2xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-mexus-muted dark:text-mexus-darkMuted">
                  Monthly Card Spend
                </span>
                <span className="font-bold text-mexus-navy dark:text-white">
                  ${activeCard.spentThisMonth.toLocaleString()} / $
                  {activeCard.monthlyLimit.toLocaleString()}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-mexus-border dark:bg-mexus-darkBorder overflow-hidden">
                <div
                  className="h-full rounded-full bg-mexus-blue transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (activeCard.spentThisMonth / activeCard.monthlyLimit) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-mexus-border dark:border-mexus-darkBorder">
                <div className="flex items-center gap-3">
                  {activeCard.frozen ? (
                    <Lock className="w-4 h-4 text-mexus-warning" />
                  ) : (
                    <Unlock className="w-4 h-4 text-mexus-success" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-mexus-navy dark:text-white">
                      Freeze Card
                    </p>
                    <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                      Temporarily block new charges on this card
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFreeze(activeCard.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeCard.frozen
                      ? "bg-mexus-warning text-white"
                      : "bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder"
                  }`}
                >
                  {activeCard.frozen ? "Unfreeze" : "Freeze"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-mexus-border dark:border-mexus-darkBorder">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-mexus-blue" />
                  <div>
                    <p className="text-xs font-bold text-mexus-navy dark:text-white">
                      Online &amp; Contactless Payments
                    </p>
                    <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                      Allow web checkout and tap-to-pay authorizations
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleOnline(activeCard.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeCard.onlinePayments
                      ? "bg-mexus-blue text-white"
                      : "bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder"
                  }`}
                >
                  {activeCard.onlinePayments ? "Enabled" : "Disabled"}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-[11px] text-mexus-muted dark:text-mexus-darkMuted pt-1">
              <ShieldAlert className="w-4 h-4 shrink-0 text-mexus-blue mt-0.5" />
              <span>
                Card balances draw from your live Mexus account balance and
                respect your active KYC tier limits.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}