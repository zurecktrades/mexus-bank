import { create } from "zustand";
import { supabase } from "../lib/supabase";

const formatAuthErrorMessage = (err) => {
  const code = err?.code || "";
  const msg = err?.message || "";
  if (
    code === "over_email_send_rate_limit" ||
    msg.toLowerCase().includes("email rate limit exceeded")
  ) {
    return "Email rate limit exceeded. Please wait a few minutes before requesting another confirmation or reset email.";
  }
  return msg || "Authentication failed.";
};

const formatPasskeyErrorMessage = (err) => {
  const name = err?.name || "";
  const msg = (err?.message || "").toLowerCase();

  if (
    name === "NotAllowedError" ||
    msg.includes("timed out or was not allowed") ||
    msg.includes("not allowed") ||
    msg.includes("cancel") ||
    msg.includes("abort")
  ) {
    return "Operation canceled or failed.";
  }

  return "Operation canceled or failed.";
};

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  account: null,
  passkeys: [],
  loading: true,
  error: null,

  initAuth: () => {
    let active = true;

    const hydrateSession = async (session) => {
      if (!active) return;
      if (session?.user) {
        set({ user: session.user, loading: true });
        await get().fetchUserData(session.user.id);
        if (active) set({ loading: false });
      } else {
        set({
          user: null,
          profile: null,
          account: null,
          passkeys: [],
          loading: false,
        });
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      hydrateSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateSession(session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  },

  fetchUserData: async (userId) => {
    const uid = userId || get().user?.id;
    if (!uid) return;

    try {
      const [profileRes, accountRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("accounts").select("*").eq("user_id", uid).maybeSingle(),
      ]);

      if (profileRes.error) throw profileRes.error;
      if (accountRes.error) throw accountRes.error;

      let passkeyList = [];
      if (supabase.auth.passkey?.list) {
        const { data: keys } = await supabase.auth.passkey.list();
        if (Array.isArray(keys)) {
          passkeyList = keys;
        }
      }

      set({
        profile: profileRes.data || null,
        account: accountRes.data || null,
        passkeys: passkeyList,
      });
    } catch (err) {
      set({ error: err?.message || "Failed to load account profile." });
    }
  },

  signUp: async ({ email, password, fullName, metadata = {} }) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            ...metadata,
          },
        },
      });

      if (error) throw error;

      if (data?.user?.id && data?.session) {
        set({ user: data.user });
        await get().fetchUserData(data.user.id);
      }

      set({ loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatAuthErrorMessage(err);
      set({ error: message, loading: false });
      return { success: false, error: message };
    }
  },

  signIn: async ({ email, password }) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) throw error;

      if (data?.user?.id) {
        set({ user: data.user });
        await get().fetchUserData(data.user.id);
      }

      set({ loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatAuthErrorMessage(err);
      set({ error: message, loading: false });
      return { success: false, error: message };
    }
  },

  signInWithPasskey: async (options = undefined) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPasskey(options);
      if (error) throw error;

      const resolvedUser =
        data?.user || (await supabase.auth.getUser()).data?.user;
      if (resolvedUser?.id) {
        set({ user: resolvedUser });
        await get().fetchUserData(resolvedUser.id);
      }

      set({ loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatPasskeyErrorMessage(err);
      set({ error: message, loading: false });
      return { success: false, error: message };
    }
  },

  registerPasskey: async (options = undefined) => {
    set({ error: null });
    try {
      const { data, error } = await supabase.auth.registerPasskey(options);
      if (error) throw error;

      await get().fetchUserData();
      return { success: true, data };
    } catch (err) {
      const message = formatPasskeyErrorMessage(err);
      set({ error: message });
      return { success: false, error: message };
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    await supabase.auth.signOut();
    set({
      user: null,
      profile: null,
      account: null,
      passkeys: [],
      loading: false,
    });
  },

  clearError: () => set({ error: null }),
}));