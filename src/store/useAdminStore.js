import { create } from "zustand";
import { supabase } from "../lib/supabase";

const DEFAULT_SETTINGS = {
  default_max_balance_limit: 500000,
  default_single_transfer_limit: 50000,
  maintenance_mode: false,
  announcement_banner: "",
};

const normalizeText = (value) => String(value || "").trim().toLowerCase();

function generateCardCredentials(cardType = "Virtual Visa") {
  const randomDigits = (count) => {
    let out = "";
    for (let i = 0; i < count; i += 1) {
      out += Math.floor(Math.random() * 10);
    }
    return out;
  };

  const prefix = normalizeText(cardType).includes("debit") ? "4111" : "4532";
  const rawNumber = `${prefix}${randomDigits(12)}`;
  const formattedNumber = rawNumber.replace(/(\d{4})(?=\d)/g, "$1 ");
  const last4 = rawNumber.slice(-4);

  const now = new Date();
  const expYear = String((now.getFullYear() + 3) % 100).padStart(2, "0");
  const expMonth = String(now.getMonth() + 1).padStart(2, "0");
  const expiry = `${expMonth}/${expYear}`;
  const cvv = randomDigits(3);

  return {
    card_number: formattedNumber,
    last4,
    expiry,
    cvv,
  };
}

function friendlyAdminError(err, fallback = "Operation failed.") {
  const raw = String(err?.message || err || "");
  const lower = raw.toLowerCase();

  if (
    lower.includes("insufficient") ||
    lower.includes("balance too low") ||
    lower.includes("exceeds available balance")
  ) {
    return "Balance too low: the account balance cannot cover this withdrawal or transfer amount.";
  }
  if (
    lower.includes("unauthorized") ||
    lower.includes("admin access required")
  ) {
    return "Unauthorized: administrator privileges are required for this action.";
  }
  if (lower.includes("duplicate key") || lower.includes("unique constraint")) {
    return "A transaction or record with that reference already exists.";
  }

  return raw || fallback;
}

export const useAdminStore = create((set, get) => ({
  users: [],
  transactions: [],
  kycSubmissions: [],
  kycTableAvailable: false,
  cardApplications: [],
  issuedCards: [],
  supportMessages: [],
  fundingMethods: [],
  settings: { ...DEFAULT_SETTINGS },
  loading: false,
  actionLoading: false,
  chatSending: false,
  error: null,

  fetchAdminData: async () => {
    set({ loading: true, error: null });

    try {
      const [
        profilesRes,
        accountsRes,
        txRes,
        settingsRes,
        kycRes,
        fundingMethodsRes,
        cardAppsRes,
        cardsRes,
        supportRes,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("accounts").select("*"),
        supabase
          .from("transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(300),
        supabase.from("platform_settings").select("*").limit(1).maybeSingle(),
        supabase
          .from("kyc_submissions")
          .select("*")
          .order("updated_at", { ascending: false }),
        supabase
          .from("funding_methods")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("card_applications")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("cards")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("support_messages")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(1000),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (accountsRes.error) throw accountsRes.error;
      if (txRes.error) throw txRes.error;

      const accountByUserId = new Map();
      (accountsRes.data || []).forEach((acc) => {
        if (acc?.user_id) {
          accountByUserId.set(acc.user_id, acc);
        }
      });

      const mergedUsers = (profilesRes.data || []).map((prof) => {
        const account = accountByUserId.get(prof.id) || null;
        return {
          ...prof,
          account,
          transfer_blocked: Boolean(
            prof.transfer_blocked || account?.transfer_blocked
          ),
        };
      });

      const kycTableAvailable = !kycRes.error;
      const kycSubmissions = kycTableAvailable ? kycRes.data || [] : [];
      const fundingMethods = !fundingMethodsRes.error
        ? fundingMethodsRes.data || []
        : [];
      const cardApplications = !cardAppsRes.error ? cardAppsRes.data || [] : [];
      const issuedCards = !cardsRes.error ? cardsRes.data || [] : [];
      const supportMessages = !supportRes.error ? supportRes.data || [] : [];

      const loadedSettings = settingsRes?.data
        ? {
            ...DEFAULT_SETTINGS,
            ...settingsRes.data,
          }
        : { ...DEFAULT_SETTINGS };

      set({
        users: mergedUsers,
        transactions: txRes.data || [],
        kycSubmissions,
        kycTableAvailable,
        cardApplications,
        issuedCards,
        supportMessages,
        fundingMethods,
        settings: loadedSettings,
        loading: false,
        error: null,
      });
    } catch (err) {
      set({
        loading: false,
        error: friendlyAdminError(err, "Failed to load admin console data."),
      });
    }
  },

  fetchSupportMessages: async () => {
    try {
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(1000);

      if (error) throw error;
      set({ supportMessages: Array.isArray(data) ? data : [] });
      return { success: true, data: data || [] };
    } catch (err) {
      return {
        success: false,
        error: friendlyAdminError(err, "Failed to load support messages."),
      };
    }
  },

  appendSupportMessage: (msg) => {
    if (!msg?.id) return;
    set((state) => {
      if (state.supportMessages.some((m) => m.id === msg.id)) {
        return state;
      }
      return {
        supportMessages: [...state.supportMessages, msg],
      };
    });
  },

  sendSupportMessage: async ({ userId, body, senderRole = "manager" }) => {
    const cleanUserId = String(userId || "").trim();
    const cleanBody = String(body || "").trim();
    const role = ["user", "manager", "system"].includes(senderRole)
      ? senderRole
      : "manager";

    if (!cleanUserId) {
      return { success: false, error: "Select a user conversation first." };
    }
    if (!cleanBody) {
      return { success: false, error: "Message cannot be empty." };
    }

    set({ chatSending: true, error: null });

    try {
      const { data, error } = await supabase
        .from("support_messages")
        .insert({
          user_id: cleanUserId,
          sender_role: role,
          body: cleanBody,
        })
        .select("*")
        .single();

      if (error) throw error;

      if (data) {
        get().appendSupportMessage(data);
      }

      set({ chatSending: false, error: null });
      return { success: true, data };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to send support message.");
      set({ chatSending: false, error: msg });
      return { success: false, error: msg };
    }
  },

  createTransaction: async ({
    senderId = null,
    receiverId = null,
    amount,
    type = "deposit",
    status = "completed",
    transferType = "local",
    description = null,
    reference = null,
    backdatedAt = null,
    metadata = {},
  }) => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      const msg = "Enter a valid amount greater than zero.";
      set({ error: msg });
      return { success: false, error: msg };
    }

    const normalizedType = normalizeText(type) || "deposit";

    if (normalizedType === "transfer" && senderId) {
      const sender = get().users.find((u) => u.id === senderId);
      const currentBal = Number(sender?.account?.balance ?? 0);
      if (currentBal < numericAmount) {
        const msg = `Balance too low: ${
          sender?.full_name || sender?.email || "Account"
        } has $${currentBal.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}, which cannot carry $${numericAmount.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}.`;
        set({ error: msg });
        return { success: false, error: msg };
      }
    }

    set({ actionLoading: true, error: null });

    try {
      const createdAtIso = backdatedAt
        ? new Date(backdatedAt).toISOString()
        : null;
      const isBackdated = Boolean(backdatedAt);

      const { data, error } = await supabase.rpc("admin_create_transaction", {
        p_sender_id: senderId || null,
        p_receiver_id: receiverId || null,
        p_amount: numericAmount,
        p_type: normalizedType,
        p_status: normalizeText(status) || "completed",
        p_description: description || null,
        p_reference: reference?.trim() || null,
        p_created_at: createdAtIso,
        p_is_backdated: isBackdated,
        p_metadata: metadata || {},
        p_transfer_type:
          normalizedType === "transfer" ? transferType || "local" : "local",
      });

      if (error) throw error;

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true, data };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to record transaction.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  updateUserAccount: async ({
    userId,
    role,
    kycStatus,
    balance,
    maxBalanceLimit,
    singleTransferLimit,
    clearLimits = false,
    transferBlocked,
    adjustmentReason = "Admin balance adjustment",
  }) => {
    if (!userId) {
      return { success: false, error: "User ID is required." };
    }

    set({ actionLoading: true, error: null });

    try {
      const existingUser = get().users.find((u) => u.id === userId);
      const previousBalance = Number(existingUser?.account?.balance ?? 0);

      if (
        role !== undefined ||
        kycStatus !== undefined ||
        transferBlocked !== undefined
      ) {
        const profilePayload = {};
        if (role !== undefined) profilePayload.role = role;
        if (kycStatus !== undefined) profilePayload.kyc_status = kycStatus;
        if (transferBlocked !== undefined) {
          profilePayload.transfer_blocked = Boolean(transferBlocked);
        }

        const { error: profErr } = await supabase
          .from("profiles")
          .update(profilePayload)
          .eq("id", userId);

        if (profErr) throw profErr;
      }

      const accountPayload = {
        updated_at: new Date().toISOString(),
      };

      if (balance !== undefined && balance !== "") {
        accountPayload.balance = Number(balance);
      }

      if (clearLimits) {
        accountPayload.max_balance_limit = null;
        accountPayload.single_transfer_limit = null;
      } else {
        if (maxBalanceLimit !== undefined) {
          accountPayload.max_balance_limit =
            maxBalanceLimit === null || maxBalanceLimit === ""
              ? null
              : Number(maxBalanceLimit);
        }
        if (singleTransferLimit !== undefined) {
          accountPayload.single_transfer_limit =
            singleTransferLimit === null || singleTransferLimit === ""
              ? null
              : Number(singleTransferLimit);
        }
      }

      if (transferBlocked !== undefined) {
        accountPayload.transfer_blocked = Boolean(transferBlocked);
      }

      const { error: accErr } = await supabase
        .from("accounts")
        .update(accountPayload)
        .eq("user_id", userId);

      if (accErr) throw accErr;

      if (
        balance !== undefined &&
        balance !== "" &&
        Number.isFinite(Number(balance))
      ) {
        const nextBalance = Number(balance);
        const delta = Number((nextBalance - previousBalance).toFixed(2));
        if (Math.abs(delta) > 0) {
          const ref = `ADJ-${Date.now()}-${Math.floor(
            Math.random() * 900 + 100
          )}`;
          const adjType = delta > 0 ? "deposit" : "transfer";
          const adjAmount = Math.abs(delta);
          const adjMeta = {
            created_by_admin: true,
            admin_adjustment: true,
            previous_balance: previousBalance,
            new_balance: nextBalance,
            note: adjustmentReason || "Admin balance adjustment",
          };

          await supabase.from("transactions").insert({
            sender_id: delta < 0 ? userId : null,
            receiver_id: delta > 0 ? userId : userId,
            amount: adjAmount,
            type: adjType,
            status: "completed",
            description: String(
              adjustmentReason || "Admin balance adjustment"
            ).slice(0, 80),
            reference: ref,
            meta: adjMeta,
            metadata: adjMeta,
          });
        }
      }

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to update user account.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  setTransactionStatus: async (txId, nextStatus) => {
    if (!txId || !nextStatus) {
      return {
        success: false,
        error: "Transaction ID and status are required.",
      };
    }

    set({ actionLoading: true, error: null });

    try {
      const tx = get().transactions.find((t) => t.id === txId);
      if (!tx) throw new Error("Transaction not found.");

      const prevStatus = normalizeText(tx.status);
      const targetStatus = normalizeText(nextStatus);
      const txType = normalizeText(tx.type);
      const amt = Number(tx.amount || 0);
      const txMeta = tx.metadata || tx.meta || {};
      const transferType = normalizeText(
        txMeta.transfer_details?.transfer_type || txMeta.transfer_type || ""
      );

      const applyBalanceDelta = async (userId, delta) => {
        if (!userId || !Number.isFinite(delta) || delta === 0) return;

        const { data: accRow, error: fetchAccErr } = await supabase
          .from("accounts")
          .select("id, user_id, balance")
          .eq("user_id", userId)
          .maybeSingle();

        if (fetchAccErr) throw fetchAccErr;

        if (!accRow) {
          const nextBal = Number(Math.max(0, delta).toFixed(2));
          const { data: insertedAcc, error: insAccErr } = await supabase
            .from("accounts")
            .insert({
              user_id: userId,
              balance: nextBal,
              updated_at: new Date().toISOString(),
            })
            .select("id, user_id, balance")
            .maybeSingle();

          if (insAccErr) throw insAccErr;
          if (!insertedAcc) {
            throw new Error(
              "Could not create user account row (check RLS policies on accounts)."
            );
          }
          return;
        }

        const currentBal = Number(accRow.balance ?? 0);
        const nextBal = Number((currentBal + delta).toFixed(2));

        if (nextBal < 0) {
          throw new Error("Balance too low to complete this adjustment.");
        }

        const { data: updatedAcc, error: updAccErr } = await supabase
          .from("accounts")
          .update({
            balance: nextBal,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId)
          .select("id, user_id, balance")
          .maybeSingle();

        if (updAccErr) throw updAccErr;
        if (!updatedAcc) {
          throw new Error(
            "Account balance was not updated (check RLS UPDATE policy on accounts)."
          );
        }
      };

      if (prevStatus !== "completed" && targetStatus === "completed") {
        if (txType === "deposit" && tx.receiver_id) {
          await applyBalanceDelta(tx.receiver_id, amt);
        } else if (txType === "transfer" && tx.sender_id) {
          await applyBalanceDelta(tx.sender_id, -amt);
          if (
            transferType === "internal" &&
            tx.receiver_id &&
            tx.receiver_id !== tx.sender_id
          ) {
            await applyBalanceDelta(tx.receiver_id, amt);
          }
        }
      } else if (
        prevStatus === "completed" &&
        (targetStatus === "reversed" || targetStatus === "failed")
      ) {
        if (txType === "deposit" && tx.receiver_id) {
          await applyBalanceDelta(tx.receiver_id, -amt);
        } else if (txType === "transfer" && tx.sender_id) {
          await applyBalanceDelta(tx.sender_id, amt);
          if (
            transferType === "internal" &&
            tx.receiver_id &&
            tx.receiver_id !== tx.sender_id
          ) {
            await applyBalanceDelta(tx.receiver_id, -amt);
          }
        }
      }

      const { data: updatedTx, error: txErr } = await supabase
        .from("transactions")
        .update({ status: targetStatus })
        .eq("id", txId)
        .select("id, status")
        .maybeSingle();

      if (txErr) throw txErr;
      if (!updatedTx) {
        throw new Error(
          "Transaction status was not updated (check RLS UPDATE policy on transactions)."
        );
      }

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to update transaction status.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  reviewKyc: async ({ userId, submissionId, decision }) => {
    if (!userId || !["verified", "rejected"].includes(decision)) {
      return { success: false, error: "Invalid KYC review parameters." };
    }

    set({ actionLoading: true, error: null });

    try {
      const { error: profErr } = await supabase
        .from("profiles")
        .update({ kyc_status: decision })
        .eq("id", userId);

      if (profErr) throw profErr;

      if (decision === "verified") {
        const { error: accErr } = await supabase
          .from("accounts")
          .update({
            max_balance_limit: null,
            single_transfer_limit: null,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);

        if (accErr) throw accErr;
      }

      if (submissionId && get().kycTableAvailable) {
        const { error: subErr } = await supabase
          .from("kyc_submissions")
          .update({
            status: decision === "verified" ? "approved" : "rejected",
            reviewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", submissionId);

        if (subErr) throw subErr;
      }

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to process KYC decision.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  reviewCardApplication: async ({
    applicationId,
    decision,
    rejectionReason = null,
    monthlyLimit,
  }) => {
    const cleanDecision = normalizeText(decision);
    if (!applicationId || !["approved", "rejected"].includes(cleanDecision)) {
      return {
        success: false,
        error: "Invalid card application review parameters.",
      };
    }

    set({ actionLoading: true, error: null });

    try {
      const app = get().cardApplications.find((a) => a.id === applicationId);
      if (!app) {
        throw new Error("Card application not found.");
      }

      const resolvedLimit =
        monthlyLimit !== undefined &&
        monthlyLimit !== null &&
        monthlyLimit !== "" &&
        Number.isFinite(Number(monthlyLimit)) &&
        Number(monthlyLimit) > 0
          ? Number(monthlyLimit)
          : Number(app.monthly_limit ?? 2500);

      const reviewedAt = new Date().toISOString();

      const { data: updatedApp, error: appErr } = await supabase
        .from("card_applications")
        .update({
          status: cleanDecision,
          monthly_limit: resolvedLimit,
          rejection_reason:
            cleanDecision === "rejected"
              ? String(rejectionReason || "").trim() ||
                "Application declined by administrator."
              : null,
          reviewed_at: reviewedAt,
        })
        .eq("id", applicationId)
        .select("*")
        .maybeSingle();

      if (appErr) throw appErr;
      if (!updatedApp) {
        throw new Error(
          "Card application was not updated (check RLS UPDATE policy on card_applications)."
        );
      }

      if (cleanDecision === "approved") {
        const creds = generateCardCredentials(app.card_type || "Virtual Visa");
        const { data: createdCard, error: cardErr } = await supabase
          .from("cards")
          .insert({
            user_id: app.user_id,
            application_id: app.id,
            label: app.label || `Mexus ${app.card_type || "Virtual Visa"}`,
            brand: app.card_type || "Virtual Visa",
            card_number: creds.card_number,
            last4: creds.last4,
            expiry: creds.expiry,
            cvv: creds.cvv,
            status: "active",
            online_payments: true,
            monthly_limit: resolvedLimit,
            spent_this_month: 0,
          })
          .select("*")
          .maybeSingle();

        if (cardErr) throw cardErr;
        if (!createdCard) {
          throw new Error(
            "Card could not be issued (check RLS INSERT policy on cards)."
          );
        }
      }

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true };
    } catch (err) {
      const msg = friendlyAdminError(
        err,
        "Failed to process card application."
      );
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  updateFundingMethod: async ({ id, address, hint, isActive }) => {
    const cleanId = String(id || "").trim();
    const cleanAddress = String(address || "").trim();

    if (!cleanId) {
      return { success: false, error: "Funding method ID is required." };
    }
    if (!cleanAddress) {
      return { success: false, error: "Deposit address cannot be empty." };
    }

    set({ actionLoading: true, error: null });

    try {
      const payload = {
        address: cleanAddress,
        hint: hint !== undefined ? String(hint || "").trim() || null : undefined,
        is_active: isActive !== undefined ? Boolean(isActive) : undefined,
        updated_at: new Date().toISOString(),
      };

      Object.keys(payload).forEach((key) => {
        if (payload[key] === undefined) delete payload[key];
      });

      const { data: updatedRow, error: updErr } = await supabase
        .from("funding_methods")
        .update(payload)
        .eq("id", cleanId)
        .select("*")
        .maybeSingle();

      if (updErr) throw updErr;
      if (!updatedRow) {
        throw new Error(
          "Deposit address was not updated (check RLS UPDATE policy on funding_methods)."
        );
      }

      await get().fetchAdminData();
      set({ actionLoading: false, error: null });
      return { success: true, data: updatedRow };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to update deposit address.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },

  updatePlatformSettings: async (nextSettings) => {
    set({ actionLoading: true, error: null });

    try {
      const payload = {
        default_max_balance_limit: Number(
          nextSettings.default_max_balance_limit ?? 500000
        ),
        default_single_transfer_limit: Number(
          nextSettings.default_single_transfer_limit ?? 50000
        ),
        maintenance_mode: Boolean(nextSettings.maintenance_mode),
        announcement_banner: String(nextSettings.announcement_banner || ""),
        updated_at: new Date().toISOString(),
      };

      const { data: existingRow } = await supabase
        .from("platform_settings")
        .select("id")
        .limit(1)
        .maybeSingle();

      if (existingRow?.id) {
        const { error: updErr } = await supabase
          .from("platform_settings")
          .update(payload)
          .eq("id", existingRow.id);
        if (updErr) throw updErr;
      } else {
        const { error: insErr } = await supabase
          .from("platform_settings")
          .insert(payload);
        if (insErr) throw insErr;
      }

      set((state) => ({
        settings: {
          ...state.settings,
          ...payload,
        },
        actionLoading: false,
        error: null,
      }));

      return { success: true };
    } catch (err) {
      const msg = friendlyAdminError(err, "Failed to update platform settings.");
      set({ actionLoading: false, error: msg });
      return { success: false, error: msg };
    }
  },
}));
