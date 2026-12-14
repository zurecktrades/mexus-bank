import { create } from "zustand";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "./useAuthStore";

export const useBankStore = create((set, get) => ({
  transactions: [],
  loadingTx: false,
  actionLoading: false,
  error: null,
  lastReceipt: null,

  // 1. Fetch user's incoming/outgoing transactions in memory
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

  // 2. Submit KYC application (sets status to 'pending' so auto-popup stops)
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

  // 3. Transfer funds (enforces unverified/verified limits on Postgres)
  sendTransfer: async ({ recipientAccountNumber, amount, note }) => {
    set({ actionLoading: true, error: null, lastReceipt: null });

    try {
      const cleanAccount = recipientAccountNumber?.trim();
      const numericAmount = Number(amount);

      if (!cleanAccount) {
        throw new Error("Recipient account number is required.");
      }
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Enter a valid transfer amount greater than $0.00.");
      }

      const { data, error } = await supabase.rpc("transfer_funds", {
        recipient_acc_num: cleanAccount,
        transfer_amount: numericAmount,
        note: note?.trim() || "Mexus Bank Transfer",
      });

      if (error) throw error;

      const uid = useAuthStore.getState().user?.id;
      await Promise.all([
        useAuthStore.getState().fetchUserData(uid),
        get().fetchTransactions(uid),
      ]);

      set({ actionLoading: false, lastReceipt: data });
      return { success: true, data };
    } catch (err) {
      const message = err?.message || "Transfer could not be completed.";
      set({ error: message, actionLoading: false });
      return { success: false, error: message };
    }
  },

  // 4. Clear store states (e.g., on sign out or modal close)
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