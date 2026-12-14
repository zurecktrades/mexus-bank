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

const formatPasskeyErrorMessage = () => "Operation canceled or failed.";

let hydrationSeq = 0;

const withTimeout = (promise, ms = 4000) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Request timed out.")), ms)
    ),
  ]);

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  account: null,
  passkeys: [],
  initialized: false,
  loading: true,
  error: null,

  initAuth: () => {
    let active = true;
    let lastHydratedUserId = undefined; // undefined = not yet hydrated

    const hardStopTimer = setTimeout(() => {
      if (active) {
        set({ initialized: true, loading: false });
      }
    }, 4500);

    const hydrateSession = async (session, { showSpinner = true } = {}) => {
      const seq = ++hydrationSeq;
      if (!active) return;

      const nextUserId = session?.user?.id ?? null;

      // Avoid duplicate full-spinner hydration for the exact same user session
      if (
        lastHydratedUserId !== undefined &&
        lastHydratedUserId === nextUserId &&
        get().initialized
      ) {
        if (session?.user) {
          set({ user: session.user, loading: false });
          get().fetchUserData(session.user.id);
        } else {
          set({
            user: null,
            profile: null,
            account: null,
            passkeys: [],
            loading: false,
          });
        }
        return;
      }

      lastHydratedUserId = nextUserId;

      if (showSpinner) {
        set({ loading: true });
      }

      try {
        if (session?.user) {
          set({ user: session.user });
          await withTimeout(get().fetchUserData(session.user.id), 4000);
          if (active && seq === hydrationSeq) {
            set({ initialized: true, loading: false });
          }
        } else if (seq === hydrationSeq) {
          set({
            user: null,
            profile: null,
            account: null,
            passkeys: [],
            initialized: true,
            loading: false,
          });
        }
      } catch (err) {
        if (active && seq === hydrationSeq) {
          set({
            error: err?.message || "Failed to initialize session.",
            initialized: true,
            loading: false,
          });
        }
      }
    };

    withTimeout(supabase.auth.getSession(), 4000)
      .then(({ data: { session }, error }) => {
        if (!active) return;
        if (error) {
          set({
            error: formatAuthErrorMessage(error),
            initialized: true,
            loading: false,
          });
          return;
        }
        hydrateSession(session, { showSpinner: true });
      })
      .catch(() => {
        if (!active) return;
        set({ initialized: true, loading: false });
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        lastHydratedUserId = null;
        hydrationSeq += 1;
        set({
          user: null,
          profile: null,
          account: null,
          passkeys: [],
          initialized: true,
          loading: false,
        });
        return;
      }
      hydrateSession(session, { showSpinner: !get().initialized });
    });

    return () => {
      active = false;
      clearTimeout(hardStopTimer);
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
      const normalizedEmail = email.trim().toLowerCase();
      const trimmedName = fullName.trim();

      const {
        max_balance_limit: _ignoredMax,
        single_transfer_limit: _ignoredSingle,
        ...profileFields
      } = metadata;

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            ...metadata,
          },
        },
      });

      if (error) throw error;

      if (data?.user?.id && data?.session) {
        const uid = data.user.id;
        const accountNumber =
          get().profile?.account_number ||
          String(Math.floor(1000000000 + Math.random() * 9000000000));

        await supabase.from("profiles").upsert(
          {
            id: uid,
            email: normalizedEmail,
            full_name: trimmedName,
            account_number: accountNumber,
            kyc_status: "unverified",
            ...profileFields,
          },
          { onConflict: "id" }
        );

        set({ user: data.user });
        await withTimeout(get().fetchUserData(uid), 4000).catch(() => {});
      }

      set({ initialized: true, loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatAuthErrorMessage(err);
      set({ error: message, initialized: true, loading: false });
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
        await withTimeout(get().fetchUserData(data.user.id), 4000).catch(
          () => {}
        );
      }

      set({ initialized: true, loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatAuthErrorMessage(err);
      set({ error: message, initialized: true, loading: false });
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
        await withTimeout(get().fetchUserData(resolvedUser.id), 4000).catch(
          () => {}
        );
      }

      set({ initialized: true, loading: false });
      return { success: true, data };
    } catch (err) {
      const message = formatPasskeyErrorMessage(err);
      set({ error: message, initialized: true, loading: false });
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
    hydrationSeq += 1;
    set({ loading: true, error: null });
    await supabase.auth.signOut().catch(() => {});
    set({
      user: null,
      profile: null,
      account: null,
      passkeys: [],
      initialized: true,
      loading: false,
    });
  },

  clearError: () => set({ error: null }),
}));