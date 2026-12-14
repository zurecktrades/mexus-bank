import React, { useCallback, useEffect, useState } from "react";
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
  Clock,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";

function normalizeCard(raw, index = 0) {
  if (!raw) return null;
  const fullNumber = raw.card_number || raw.fullNumber || "";
  const digitsOnly = fullNumber.replace(/\D/g, "");
  const last4 = raw.last4 || digitsOnly.slice(-4) || "0000";
  const isFrozen =
    typeof raw.frozen === "boolean" ? raw.frozen : raw.status === "frozen";

  return {
    id: raw.id || `profile-card-${index}`,
    label: raw.label || "Mexus Virtual Card",
    brand: raw.brand || raw.card_type || "Virtual Visa",
    last4,
    fullNumber: fullNumber || `4532 •••• •••• ${last4}`,
    expiry: raw.expiry || "12/29",
    cvv: raw.cvv || "•••",
    frozen: isFrozen,
    onlinePayments:
      typeof raw.online_payments === "boolean"
        ? raw.online_payments
        : typeof raw.onlinePayments === "boolean"
        ? raw.onlinePayments
        : true,
    monthlyLimit: Number(raw.monthly_limit ?? raw.monthlyLimit ?? 2500),
    spentThisMonth: Number(raw.spent_this_month ?? raw.spentThisMonth ?? 0),
  };
}

export default function CardsPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchUserData = useAuthStore((s) => s.fetchUserData);

  const [cards, setCards] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [revealedIds, setRevealedIds] = useState({});
  const [loadingData, setLoadingData] = useState(true);

  // Application form state
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [cardType, setCardType] = useState("Virtual Visa");
  const [cardLabel, setCardLabel] = useState("Mexus Virtual Card");
  const [monthlyLimit, setMonthlyLimit] = useState("2500");
  const [applying, setApplying] = useState(false);

  const loadCardsAndApplications = useCallback(async () => {
    if (!user?.id) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    try {
      const [profileRes, cardsRes, appsRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("cards")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("card_applications")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      const prof = profileRes.data || profile;
      const dbCards = Array.isArray(cardsRes.data) ? cardsRes.data : [];
      const profileCardsArray = Array.isArray(prof?.cards) ? prof.cards : [];
      const profileSingleCard = prof?.card_details ? [prof.card_details] : [];

      const rawList =
        dbCards.length > 0
          ? dbCards
          : profileCardsArray.length > 0
          ? profileCardsArray
          : profileSingleCard;

      const normalized = rawList
        .map((item, idx) => normalizeCard(item, idx))
        .filter(Boolean);

      setCards(normalized);
      if (normalized.length > 0) {
        setSelectedCardId((prev) =>
          normalized.some((c) => c.id === prev) ? prev : normalized[0].id
        );
      } else {
        setSelectedCardId(null);
      }

      setApplications(Array.isArray(appsRes.data) ? appsRes.data : []);
    } catch {
      setCards([]);
      setApplications([]);
    } finally {
      setLoadingData(false);
    }
  }, [user?.id, profile]);

  useEffect(() => {
    loadCardsAndApplications();
  }, [loadCardsAndApplications]);

  const activeCard =
    cards.find((c) => c.id === selectedCardId) || cards[0] || null;
  const pendingApplication = applications.find((a) => a.status === "pending");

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

  const toggleFreeze = async (card) => {
    const nextFrozen = !card.frozen;
    const nextStatus = nextFrozen ? "frozen" : "active";

    setCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, frozen: nextFrozen } : c))
    );

    if (user?.id && card.id) {
      await supabase
        .from("cards")
        .update({ status: nextStatus })
        .eq("id", card.id)
        .eq("user_id", user.id);

      if (profile?.card_details?.id === card.id) {
        await supabase
          .from("profiles")
          .update({
            card_details: { ...profile.card_details, status: nextStatus },
          })
          .eq("id", user.id);
      }
      await fetchUserData?.(user.id);
    }

    toast.info(
      nextFrozen ? `${card.label} frozen.` : `${card.label} unfrozen.`
    );
  };

  const toggleOnline = async (card) => {
    const nextOnline = !card.onlinePayments;

    setCards((prev) =>
      prev.map((c) =>
        c.id === card.id ? { ...c, onlinePayments: nextOnline } : c
      )
    );

    if (user?.id && card.id) {
      await supabase
        .from("cards")
        .update({ online_payments: nextOnline })
        .eq("id", card.id)
        .eq("user_id", user.id);

      if (profile?.card_details?.id === card.id) {
        await supabase
          .from("profiles")
          .update({
            card_details: {
              ...profile.card_details,
              online_payments: nextOnline,
            },
          })
          .eq("id", user.id);
      }
      await fetchUserData?.(user.id);
    }

    toast.success(
      `Online payments ${nextOnline ? "enabled" : "disabled"} for ${card.label}.`
    );
  };

  const handleApplyForCard = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      toast.error("Sign in to apply for a card.");
      return;
    }
    if (pendingApplication) {
      toast.info("You already have a pending application.");
      return;
    }

    const parsedLimit = Number(monthlyLimit);
    if (!Number.isFinite(parsedLimit) || parsedLimit < 1000) {
      toast.error("Enter a monthly spend limit of at least $1,000.");
      return;
    }

    setApplying(true);
    try {
      const cleanLabel = cardLabel.trim() || `Mexus ${cardType}`;
      const { data, error } = await supabase
        .from("card_applications")
        .insert({
          user_id: user.id,
          card_type: cardType,
          label: cleanLabel,
          monthly_limit: parsedLimit,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw error;

      setApplications((prev) => [data, ...prev]);
      setShowApplyForm(false);
      toast.success(
        "Card application submitted!"
      );
    } catch (err) {
      toast.error(err?.message || "Could not submit card application.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Manage Cards
          </h1>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Linked Account Balance
          </p>
          <p className="text-xl font-bold text-mexus-navy dark:text-white mt-1">
            ${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Issued Cards
          </p>
          <p className="text-xl font-bold text-mexus-navy dark:text-white mt-1">
            {cards.length}
          </p>
        </div>

        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4">
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
            Account Number
          </p>
          <p className="text-sm font-mono font-bold text-mexus-blue mt-2">
            {profile?.account_number || "••••••••••"}
          </p>
        </div>
      </div>

      {/* Pending Application Notice */}
      {pendingApplication && (
        <div className="rounded-xl bg-mexus-warning/10 border border-mexus-warning/40 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-mexus-warning shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-mexus-navy dark:text-white">
                Card Application Awaiting Pending Approval
              </p>
              <p className="text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
                {pendingApplication.label} ({pendingApplication.card_type}) •
                Limit: $
                {Number(pendingApplication.monthly_limit || 0).toLocaleString()}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-mexus-warning/20 text-mexus-warning">
            Pending
          </span>
        </div>
      )}

      {/* Card Application Form */}
      {showApplyForm && !pendingApplication && (
        <form
          onSubmit={handleApplyForCard}
          className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-mexus-navy dark:text-white">
              Apply for a Mexus Card
            </h2>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-0.5">
              Once your application is approved, your card details will be
              displayed here.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Card Type
              </label>
              <select
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm"
              >
                <option value="Virtual Visa">Virtual Visa</option>
                <option value="Mexus Debit">Mexus Debit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Card Nickname
              </label>
              <input
                type="text"
                value={cardLabel}
                onChange={(e) => setCardLabel(e.target.value)}
                placeholder="Mexus Virtual Card"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Requested Monthly Limit (USD)
            </label>
            <input
              type="number"
              min="100"
              step="50"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={applying}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {applying ? "Submitting Application..." : "Submit Card Application"}
            </span>
          </button>
        </form>
      )}

      {loadingData ? (
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-8 text-center text-xs text-mexus-muted dark:text-mexus-darkMuted">
          Checking your card status...
        </div>
      ) : !activeCard ? (
        <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue flex items-center justify-center mx-auto">
            <CreditCard className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
            No Card Issued Yet
          </h2>
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted max-w-sm mx-auto">
            {pendingApplication
              ? "Your application is awaiting approval. Once approved, your card will display here."
              : "New accounts start without a card. Apply for a card."}
          </p>
          {!pendingApplication && !showApplyForm && (
            <button
              type="button"
              onClick={() => setShowApplyForm(true)}
              className="inline-flex items-center gap-2 bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Apply for a Card</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Card Preview */}
          <div className="lg:col-span-6 space-y-4">
            <div
              className={`relative overflow-hidden rounded-xl p-6 sm:p-7 text-white shadow-xl transition ${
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

            {cards.length > 1 && (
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
            )}
          </div>

          {/* Card Controls */}
          <div className="lg:col-span-6 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 space-y-5">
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

            <div className="p-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-2">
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
                      (activeCard.spentThisMonth /
                        Math.max(1, activeCard.monthlyLimit)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder">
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
                  onClick={() => toggleFreeze(activeCard)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeCard.frozen
                      ? "bg-mexus-warning text-white"
                      : "bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder"
                  }`}
                >
                  {activeCard.frozen ? "Unfreeze" : "Freeze"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder">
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
                  onClick={() => toggleOnline(activeCard)}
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
                Issued after approval and stored on your profile. Card
                balances draw from your linked Mexus account balance.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}