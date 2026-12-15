import { create } from "zustand";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "./useAuthStore";

export const useBankStore = create((set, get) => ({
  transactions: [],
  loadingTx: false,
  actionLoading: false,
  error: null,
  lastReceipt: null,

  fetchTransactions: async (userId) => {
    const uid = userId || useAuthStore.getState().user?.id;
    if (!uid) {
      set({ transactions: [], loadingTx: false });
      return;
    }

    set({ loadingTx: true, error: null });

    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      set({ error: error.message, loadingTx: false });
      return;
    }

    set({ transactions: data || [], loadingTx: false });
  },

  addMoney: async ({
    amount,
    method = "Deposit",
    asset = "USD",
    network = null,
    walletAddress = null,
    txHash = null,
    description = "",
  }) => {
    set({ actionLoading: true, error: null, lastReceipt: null });

    try {
      const uid = useAuthStore.getState().user?.id;
      const profile = useAuthStore.getState().profile;
      const account = useAuthStore.getState().account;

      if (!uid) {
        throw new Error("You must be signed in to deposit funds.");
      }

      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Enter a valid deposit amount greater than $0.00.");
      }

      const currentBalance = Number(account?.balance ?? 0);
      const kycStatus = profile?.kyc_status || "unverified";
      const isUnlimited =
        kycStatus === "verified" && account?.max_balance_limit === null;

      const maxBalanceCap =
        account?.max_balance_limit !== null &&
        account?.max_balance_limit !== undefined
          ? Number(account.max_balance_limit)
          : isUnlimited
          ? null
          : 100000.0;

      if (
        maxBalanceCap !== null &&
        currentBalance + numericAmount > maxBalanceCap
      ) {
        throw new Error(
          `Deposit exceeds your $${maxBalanceCap.toLocaleString("en-US", {
            minimumFractionDigits: 2,
          })} max balance limit.`
        );
      }

      const reference =
        txHash?.trim() ||
        `DEP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      const shortDesc =
        description?.trim() || (method ? `Deposit (${method})` : "Deposit");

      const { data: txRow, error: txErr } = await supabase
        .from("transactions")
        .insert({
          sender_id: uid,
          receiver_id: uid,
          amount: numericAmount,
          type: "deposit",
          status: "pending",
          description: shortDesc.slice(0, 80),
          reference,
        })
        .select()
        .single();

      if (txErr) throw txErr;

      await get().fetchTransactions(uid);

      const receipt = txRow || {
        amount: numericAmount,
        method,
        asset,
        network,
        walletAddress,
        status: "pending",
        reference,
        description: shortDesc,
      };

      set({ actionLoading: false, lastReceipt: receipt });
      return { success: true, data: receipt };
    } catch (err) {
      const message = err?.message || "Unable to submit deposit.";
      set({ error: message, actionLoading: false });
      return { success: false, error: message };
    }
  },

  submitKyc: async (formData) => {
    set({ actionLoading: true, error: null });

    try {
      const { data, error } = await supabase.rpc("submit_kyc_application", {
        p_first_name: formData.legalFirstName.trim(),
        p_middle_name: formData.legalMiddleName?.trim() || null,
        p_last_name: formData.legalLastName.trim(),
        p_dob: formData.dateOfBirth,
        p_phone: formData.phoneNumber.trim(),
        p_street: formData.streetAddress.trim(),
        p_apt: formData.aptUnit?.trim() || null,
        p_city: formData.city.trim(),
        p_state: formData.state.trim(),
        p_zip: formData.zipCode.trim(),
        p_citizenship: formData.citizenshipStatus,
        p_ssn_last4: formData.ssnLast4.trim(),
        p_id_type: formData.idType,
        p_id_number: formData.idNumber.trim(),
        p_id_expiration: formData.idExpiration,
        p_employment: formData.employmentStatus,
        p_source_of_funds: formData.sourceOfFunds,
        p_annual_income: formData.annualIncomeRange,
      });

      if (error) throw error;

      const uid = useAuthStore.getState().user?.id;
      await useAuthStore.getState().fetchUserData(uid);

      set({ actionLoading: false });
      return { success: true, data };
    } catch (err) {
      const message = err?.message || "Failed to submit KYC verification.";
      set({ error: message, actionLoading: false });
      return { success: false, error: message };
    }
  },

  sendTransfer: async ({
    transferType = "local", // 'internal' | 'local' | 'wire' | 'international'
    recipientUserId,
    recipientAccountNumber,
    recipientName,
    bankName,
    amount,
    description,
    note,
    authMethod = "pin",
    pin,
    passkeyVerified = false,
  }) => {
    set({ actionLoading: true, error: null, lastReceipt: null });

    try {
      const authState = useAuthStore.getState();
      const uid = authState.user?.id;
      if (!uid) {
        throw new Error("You must be signed in to send a transfer.");
      }

      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Enter a valid transfer amount greater than $0.00.");
      }

      const normalizedType =
        transferType === "internal"
          ? "internal"
          : transferType === "wire" || transferType === "international"
          ? "wire"
          : "local";

      const resolvedDescription =
        normalizedType === "internal"
          ? (recipientName || description || note || "Mexus Member")
              .trim()
              .slice(0, 80)
          : normalizedType === "wire"
          ? "Wire Transfer"
          : "Bank Transfer";

      const { data, error } = await supabase.functions.invoke(
        "execute-transfer",
        {
          body: {
            transferType: normalizedType,
            recipientUserId,
            recipientAccountNumber: recipientAccountNumber?.trim() || undefined,
            recipientName: recipientName?.trim() || undefined,
            bankName: bankName?.trim() || undefined,
            amount: numericAmount,
            description: resolvedDescription,
            authMethod,
            pin,
            passkeyVerified,
          },
        }
      );

      if (error) throw error;
      if (data && data.success === false) {
        throw new Error(data.error || "Transfer could not be completed.");
      }

      const txRecord = data?.data || null;
      const finalStatus =
        txRecord?.status ||
        (normalizedType === "internal" ? "completed" : "pending");

      // Immediately reflect updated sender balance in auth store when completed
      if (
        finalStatus === "completed" &&
        typeof data?.senderBalance === "number" &&
        authState.account
      ) {
        useAuthStore.setState({
          account: {
            ...authState.account,
            balance: data.senderBalance,
          },
        });
      }

      await Promise.all([
        authState.fetchUserData?.(uid),
        get().fetchTransactions(uid),
      ]);

      const receipt = {
        ...(txRecord || {}),
        amount: numericAmount,
        status: finalStatus,
        description: txRecord?.description || resolvedDescription,
      };

      set({ actionLoading: false, lastReceipt: receipt });
      return { success: true, data: receipt };
    } catch (err) {
      const message = err?.message || "Transfer could not be completed.";
      set({ error: message, actionLoading: false });
      return { success: false, error: message };
    }
  },

  clearBankError: () => set({ error: null }),
  clearReceipt: () => set({ lastReceipt: null }),
  resetBankStore: () =>
    set({
      transactions: [],
      loadingTx: false,
      actionLoading: false,
      error: null,
      lastReceipt: null,
    }),
}));