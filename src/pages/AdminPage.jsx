import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ShieldCheck,
  Users,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Settings,
  LayoutDashboard,
  Search,
  RefreshCw,
  Edit3,
  Ban,
  Unlock,
  Sun,
  Moon,
  LogOut,
  Clock,
  AlertTriangle,
  Building2,
  X,
  Save,
  Menu,
  PlusCircle,
  CalendarClock,
  Coins,
  Repeat,
  Globe,
  Wallet,
  CreditCard,
  MessageSquare,
  Send,
  Trash2,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { filterBanksByQuery } from "../data/banks";
import BrandLogo from "../components/brand/BrandLogo";
import MexusLoadingIndicator from "../components/MexusLoadingIndicator";
import { useAuthStore } from "../store/useAuthStore";
import { useAdminStore } from "../store/useAdminStore";
import { useThemeStore } from "../store/useThemeStore";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users management", icon: Users },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "approvals", label: "Approvals", icon: CheckCircle2 },
  { id: "support", label: "Support Chat", icon: MessageSquare },
  { id: "funding", label: "Funding Settings", icon: Wallet },
  { id: "settings", label: "Settings", icon: Settings },
];

const POPULAR_COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "South Africa",
  "United Arab Emirates",
  "Japan",
  "Australia",
];

const FALLBACK_FUNDING_METHODS = [
  {
    id: "usdt_erc20",
    label: "USDT (ERC-20 • Ethereum)",
    short_label: "USDT (ERC-20)",
    is_crypto: true,
    network: "Ethereum (ERC-20)",
    asset: "USDT",
    address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
    hint: "",
    is_active: true,
    sort_order: 1,
  },
  {
    id: "usdt_trc20",
    label: "USDT (TRC-20 • Tron)",
    short_label: "USDT (TRC-20)",
    is_crypto: true,
    network: "Tron (TRC-20)",
    asset: "USDT",
    address: "TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL",
    hint: "",
    is_active: true,
    sort_order: 2,
  },
  {
    id: "bitcoin_btc",
    label: "Bitcoin (BTC • Bitcoin Network)",
    short_label: "Bitcoin (BTC)",
    is_crypto: true,
    network: "Bitcoin (BTC)",
    asset: "BTC",
    address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
    hint: "",
    is_active: true,
    sort_order: 3,
  },
];

const normalizeStatus = (value) => String(value || "").trim().toLowerCase();

export default function AdminPage() {
  const navigate = useNavigate();

  const currentUser = useAuthStore((s) => s.user);
  const currentProfile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const {
    users,
    transactions,
    kycSubmissions,
    kycTableAvailable,
    cardApplications,
    supportMessages,
    fundingMethods: storeFundingMethods,
    settings,
    loading,
    actionLoading,
    chatSending,
    error,
    fetchAdminData,
    createTransaction,
    updateUserAccount,
    setTransactionStatus,
    reviewKyc,
    reviewCardApplication,
    sendSupportMessage,
    appendSupportMessage,
    updatePlatformSettings,
    updateFundingMethod,
  } = useAdminStore();

  const [activeTab, setActiveTab] = useState("overview");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Support chat state
  const [selectedChatUserId, setSelectedChatUserId] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [chatRole, setChatRole] = useState("manager");
  const [endingChat, setEndingChat] = useState(false);
  const [confirmEndChat, setConfirmEndChat] = useState(false);
  const [seenChatUserIds, setSeenChatUserIds] = useState(() => {
    try {
      const raw = localStorage.getItem("mexus_admin_seen_chat_users");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const chatEndRef = useRef(null);
  const activeTabRef = useRef(activeTab);
  const selectedChatUserIdRef = useRef(selectedChatUserId);
  const supportChannelRef = useRef(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    selectedChatUserIdRef.current = selectedChatUserId;
    setConfirmEndChat(false);
  }, [selectedChatUserId]);

  const [fundingMethods, setFundingMethods] = useState(
    FALLBACK_FUNDING_METHODS
  );
  const [addressDrafts, setAddressDrafts] = useState({});
  const [savingMethodId, setSavingMethodId] = useState(null);

  const [cardLimitDrafts, setCardLimitDrafts] = useState({});
  const [cardRejectReasons, setCardRejectReasons] = useState({});

  const [userSearch, setUserSearch] = useState("");
  const [txFilter, setTxFilter] = useState("all"); // all | pending | completed | failed | reversed
  const [txSearch, setTxSearch] = useState("");

  // Create / Backdate Transaction Modal state
  const [createTxModalOpen, setCreateTxModalOpen] = useState(false);
  const [txType, setTxType] = useState("deposit"); // 'deposit' | 'transfer'
  const [txStatus, setTxStatus] = useState("completed"); // 'completed' | 'pending'
  const [txTransferSubType, setTxTransferSubType] = useState("local"); // 'local' | 'internal' | 'wire'
  const [txFundingMethodId, setTxFundingMethodId] = useState("usdt_erc20");
  const [txSenderId, setTxSenderId] = useState("");
  const [txReceiverId, setTxReceiverId] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txTxHash, setTxTxHash] = useState("");
  const [txDescription, setTxDescription] = useState("");
  const [txReference, setTxReference] = useState("");
  const [txBackdateEnabled, setTxBackdateEnabled] = useState(true);
  const [txCreatedAt, setTxCreatedAt] = useState("");

  // Local / Wire / Internal transfer beneficiary fields
  const [bankQuery, setBankQuery] = useState("");
  const [selectedBank, setSelectedBank] = useState("");
  const [showBankSuggestions, setShowBankSuggestions] = useState(false);
  const [beneficiaryAccount, setBeneficiaryAccount] = useState("");
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [swiftBic, setSwiftBic] = useState("");
  const [destinationCountry, setDestinationCountry] = useState("United States");

  // User Edit Modal state
  const [editingUser, setEditingUser] = useState(null);
  const [editRole, setEditRole] = useState("user");
  const [editKycStatus, setEditKycStatus] = useState("unverified");
  const [editBalance, setEditBalance] = useState("");
  const [editMaxBalance, setEditMaxBalance] = useState("");
  const [editSingleTransfer, setEditSingleTransfer] = useState("");
  const [editUnlimited, setEditUnlimited] = useState(false);
  const [editTransferBlocked, setEditTransferBlocked] = useState(false);
  const [editReason, setEditReason] = useState("Admin balance adjustment");

  // Platform Settings local form state
  const [formMaxBalance, setFormMaxBalance] = useState("500000");
  const [formSingleTransfer, setFormSingleTransfer] = useState("50000");
  const [formMaintenance, setFormMaintenance] = useState(false);
  const [formBanner, setFormBanner] = useState("");

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // Live Realtime subscription for support_messages (INSERT & DELETE)
  useEffect(() => {
    const channel = supabase
      .channel("admin-support-messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
        },
        (payload) => {
          if (payload?.new) {
            const incoming = payload.new;
            appendSupportMessage(incoming);

            if (incoming.sender_role === "user") {
              setSeenChatUserIds((prev) =>
                prev.filter((id) => id !== incoming.user_id)
              );
              const isViewingThisThread =
                activeTabRef.current === "support" &&
                selectedChatUserIdRef.current === incoming.user_id;
              if (!isViewingThisThread) {
                toast.info("New support message from a user.");
              }
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "support_messages",
        },
        () => {
          fetchAdminData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [appendSupportMessage, fetchAdminData]);

  // Broadcast channel so user's SupportPage sees "Mexus Support" when a human types or conversation ends
  useEffect(() => {
    if (!selectedChatUserId) return;

    const typingChannel = supabase.channel(`support-room-${selectedChatUserId}`);
    typingChannel.subscribe();
    supportChannelRef.current = typingChannel;

    return () => {
      if (supportChannelRef.current === typingChannel) {
        supportChannelRef.current = null;
      }
      supabase.removeChannel(typingChannel);
    };
  }, [selectedChatUserId]);

  useEffect(() => {
    if (!supportChannelRef.current || !selectedChatUserId) return;
    const isTyping =
      activeTab === "support" &&
      (Boolean(chatDraft.trim()) || Boolean(chatSending)) &&
      chatRole === "manager";

    supportChannelRef.current.send({
      type: "broadcast",
      event: "agent_typing",
      payload: {
        isTyping,
        senderName: chatRole === "system" ? "System" : "Mexus Support",
      },
    });
  }, [activeTab, selectedChatUserId, chatDraft, chatSending, chatRole]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "mexus_admin_seen_chat_users",
        JSON.stringify(seenChatUserIds)
      );
    } catch {
      // Ignore storage errors
    }
  }, [seenChatUserIds]);

  useEffect(() => {
    if (activeTab === "support" && selectedChatUserId) {
      setSeenChatUserIds((prev) =>
        prev.includes(selectedChatUserId)
          ? prev
          : [...prev, selectedChatUserId]
      );
    }
  }, [activeTab, selectedChatUserId]);

  useEffect(() => {
    if (Array.isArray(cardApplications) && cardApplications.length > 0) {
      setCardLimitDrafts((prev) => {
        const next = { ...prev };
        cardApplications.forEach((app) => {
          if (next[app.id] === undefined) {
            next[app.id] = String(app.monthly_limit ?? 2500);
          }
        });
        return next;
      });
    }
  }, [cardApplications]);

  const syncFundingMethods = (rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    setFundingMethods(rows);
    setTxFundingMethodId((prev) =>
      rows.some((m) => m.id === prev) ? prev : rows[0].id
    );
    setAddressDrafts((prev) => {
      const next = { ...prev };
      rows.forEach((m) => {
        next[m.id] = {
          address: m.address || "",
          hint: m.hint || "",
          is_active: m.is_active !== false,
        };
      });
      return next;
    });
  };

  useEffect(() => {
    if (Array.isArray(storeFundingMethods) && storeFundingMethods.length > 0) {
      syncFundingMethods(storeFundingMethods);
    }
  }, [storeFundingMethods]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error: methodsErr } = await supabase
          .from("funding_methods")
          .select("*")
          .order("sort_order", { ascending: true });

        if (!methodsErr && Array.isArray(data) && data.length > 0 && active) {
          syncFundingMethods(data);
        }
      } catch {
        // Keep fallback crypto methods if table is not yet readable
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (settings) {
      setFormMaxBalance(String(settings.default_max_balance_limit ?? 500000));
      setFormSingleTransfer(
        String(settings.default_single_transfer_limit ?? 50000)
      );
      setFormMaintenance(Boolean(settings.maintenance_mode));
      setFormBanner(settings.announcement_banner || "");
    }
  }, [settings]);

  const activeFundingMethods = useMemo(
    () => fundingMethods.filter((m) => m.is_active !== false),
    [fundingMethods]
  );

  const selectedFundingMethod = useMemo(
    () =>
      activeFundingMethods.find((m) => m.id === txFundingMethodId) ||
      activeFundingMethods[0] ||
      fundingMethods[0] ||
      null,
    [activeFundingMethods, fundingMethods, txFundingMethodId]
  );

  const matchingBanks = useMemo(
    () => filterBanksByQuery(bankQuery),
    [bankQuery]
  );

  const userMap = useMemo(() => {
    const map = new Map();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const conversations = useMemo(() => {
    const grouped = new Map();

    (supportMessages || []).forEach((msg) => {
      if (!msg?.user_id) return;
      const existing = grouped.get(msg.user_id);
      const msgTime = new Date(msg.created_at || 0).getTime();

      if (!existing) {
        grouped.set(msg.user_id, {
          userId: msg.user_id,
          profile: userMap.get(msg.user_id) || null,
          messages: [msg],
          lastMessage: msg,
          lastTimestamp: msgTime,
          userMessageCount: msg.sender_role === "user" ? 1 : 0,
        });
      } else {
        existing.messages.push(msg);
        if (msg.sender_role === "user") {
          existing.userMessageCount += 1;
        }
        if (msgTime >= existing.lastTimestamp) {
          existing.lastTimestamp = msgTime;
          existing.lastMessage = msg;
        }
      }
    });

    const list = Array.from(grouped.values())
      .map((conv) => {
        const lastIsUser = conv.lastMessage?.sender_role === "user";
        const isViewingNow =
          activeTab === "support" && selectedChatUserId === conv.userId;
        const hasNewUserMessage =
          lastIsUser &&
          !isViewingNow &&
          !seenChatUserIds.includes(conv.userId);
        return {
          ...conv,
          hasNewUserMessage,
        };
      })
      .sort((a, b) => b.lastTimestamp - a.lastTimestamp);

    const q = chatSearch.trim().toLowerCase();
    if (!q) return list;

    return list.filter((conv) => {
      const name = String(conv.profile?.full_name || "").toLowerCase();
      const email = String(conv.profile?.email || "").toLowerCase();
      const acct = String(conv.profile?.account_number || "").toLowerCase();
      const lastBody = String(conv.lastMessage?.body || "").toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        acct.includes(q) ||
        lastBody.includes(q) ||
        conv.userId.toLowerCase().includes(q)
      );
    });
  }, [
    supportMessages,
    userMap,
    chatSearch,
    activeTab,
    selectedChatUserId,
    seenChatUserIds,
  ]);

  const unreadSupportCount = useMemo(
    () => conversations.filter((c) => c.hasNewUserMessage).length,
    [conversations]
  );

  useEffect(() => {
    if (!selectedChatUserId && conversations.length > 0) {
      setSelectedChatUserId(conversations[0].userId);
    } else if (!selectedChatUserId && users.length > 0) {
      setSelectedChatUserId(users[0].id);
    }
  }, [selectedChatUserId, conversations, users]);

  const activeConversationMessages = useMemo(() => {
    if (!selectedChatUserId) return [];
    return (supportMessages || [])
      .filter((m) => m.user_id === selectedChatUserId)
      .sort(
        (a, b) =>
          new Date(a.created_at || 0).getTime() -
          new Date(b.created_at || 0).getTime()
      );
  }, [supportMessages, selectedChatUserId]);

  const activeChatUser = useMemo(
    () => userMap.get(selectedChatUserId) || null,
    [userMap, selectedChatUserId]
  );

  const isHumanTypingInThread =
    Boolean(chatDraft.trim()) || Boolean(chatSending);
  const activeAgentLabel =
    chatRole === "system" ? "System" : "Mexus Support";

  useEffect(() => {
    if (activeTab === "support") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [
    activeTab,
    selectedChatUserId,
    activeConversationMessages.length,
    isHumanTypingInThread,
  ]);

  const pendingTransactions = useMemo(
    () => transactions.filter((t) => normalizeStatus(t.status) === "pending"),
    [transactions]
  );

  const pendingCardApplications = useMemo(
    () =>
      (cardApplications || []).filter(
        (app) => normalizeStatus(app.status) === "pending"
      ),
    [cardApplications]
  );

  const pendingKycItems = useMemo(() => {
    if (kycTableAvailable && kycSubmissions.length > 0) {
      return kycSubmissions
        .filter((k) =>
          ["pending", "submitted", "under_review"].includes(
            normalizeStatus(k.status)
          )
        )
        .map((sub) => ({
          submissionId: sub.id,
          userId: sub.user_id,
          profile: userMap.get(sub.user_id) || null,
          submission: sub,
        }));
    }

    return users
      .filter((u) =>
        ["pending", "submitted", "under_review"].includes(
          normalizeStatus(u.kyc_status)
        )
      )
      .map((u) => ({
        submissionId: null,
        userId: u.id,
        profile: u,
        submission: null,
      }));
  }, [kycTableAvailable, kycSubmissions, users, userMap]);

  const stats = useMemo(() => {
    const totalBalance = users.reduce(
      (sum, u) => sum + Number(u.account?.balance ?? 0),
      0
    );
    const verifiedCount = users.filter(
      (u) => normalizeStatus(u.kyc_status) === "verified"
    ).length;
    const blockedCount = users.filter(
      (u) => u.transfer_blocked || u.account?.transfer_blocked
    ).length;

    return {
      totalUsers: users.length,
      verifiedCount,
      blockedCount,
      totalBalance,
      pendingApprovalsCount:
        pendingKycItems.length +
        pendingTransactions.length +
        pendingCardApplications.length,
    };
  }, [
    users,
    pendingKycItems.length,
    pendingTransactions.length,
    pendingCardApplications.length,
  ]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.full_name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.account_number || "").toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      const st = normalizeStatus(tx.status);
      if (txFilter !== "all" && st !== txFilter) return false;
      if (!q) return true;
      const sender = userMap.get(tx.sender_id);
      const receiver = userMap.get(tx.receiver_id);
      const details =
        tx.metadata?.transfer_details || tx.meta?.transfer_details || {};
      return (
        String(tx.reference || "").toLowerCase().includes(q) ||
        String(tx.description || "").toLowerCase().includes(q) ||
        String(sender?.full_name || sender?.email || "")
          .toLowerCase()
          .includes(q) ||
        String(receiver?.full_name || receiver?.email || "")
          .toLowerCase()
          .includes(q) ||
        String(details.recipient_name || details.bank_name || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [transactions, txFilter, txSearch, userMap]);

  const withdrawalBalanceCheck = useMemo(() => {
    if (txType !== "transfer" || !txSenderId) {
      return { sufficient: true, balance: 0, message: "" };
    }
    const sender = userMap.get(txSenderId);
    const currentBal = Number(sender?.account?.balance ?? 0);
    const amt = Number(txAmount || 0);
    if (amt > 0 && currentBal < amt) {
      return {
        sufficient: false,
        balance: currentBal,
        message: `Balance too low: ${
          sender?.full_name || sender?.email || "Account"
        } has $${currentBal.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}, which cannot carry $${amt.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}.`,
      };
    }
    return { sufficient: true, balance: currentBal, message: "" };
  }, [txType, txSenderId, txAmount, userMap]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileDrawerOpen(false);
  };

  const handleSelectConversation = (userId) => {
    setSelectedChatUserId(userId);
    if (userId) {
      setSeenChatUserIds((prev) =>
        prev.includes(userId) ? prev : [...prev, userId]
      );
    }
  };

  const handleSendChatReply = async (e) => {
    e.preventDefault();
    if (!selectedChatUserId) {
      toast.error("Select a user thread to reply.");
      return;
    }
    if (!chatDraft.trim()) return;

    const res = await sendSupportMessage({
      userId: selectedChatUserId,
      body: chatDraft.trim(),
      senderRole: chatRole,
    });

    if (res.success) {
      setChatDraft("");
      setSeenChatUserIds((prev) =>
        prev.includes(selectedChatUserId)
          ? prev
          : [...prev, selectedChatUserId]
      );
    } else {
      toast.error(res.error || "Failed to send message.");
    }
  };

  const handleEndConversation = async () => {
    if (!selectedChatUserId || endingChat) return;

    const targetUserId = selectedChatUserId;
    setEndingChat(true);

    try {
      const { error: delErr } = await supabase
        .from("support_messages")
        .delete()
        .eq("user_id", targetUserId);

      if (delErr) throw delErr;

      // Notify the user's room to clear local chat immediately as well
      if (supportChannelRef.current) {
        await supportChannelRef.current.send({
          type: "broadcast",
          event: "conversation_ended",
          payload: { userId: targetUserId },
        });
      }

      // Immediately update Zustand store state if available
      useAdminStore.setState((prev) => ({
        supportMessages: (prev.supportMessages || []).filter(
          (m) => m.user_id !== targetUserId
        ),
      }));

      setSeenChatUserIds((prev) => prev.filter((id) => id !== targetUserId));
      setConfirmEndChat(false);
      setChatDraft("");
      toast.success("Conversation ended and cleared for both sides.");
      await fetchAdminData();
    } catch (err) {
      toast.error(err?.message || "Failed to end conversation.");
    } finally {
      setEndingChat(false);
    }
  };

  const openCreateTxModal = () => {
    const firstUserId = users[0]?.id || "";
    const secondUserId = users[1]?.id || firstUserId;
    const yesterday = new Date(Date.now() - 86400000);
    const localIso = new Date(
      yesterday.getTime() - yesterday.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16);

    setTxType("deposit");
    setTxStatus("completed");
    setTxTransferSubType("local");
    setTxFundingMethodId(activeFundingMethods[0]?.id || "usdt_erc20");
    setTxSenderId(firstUserId);
    setTxReceiverId(secondUserId);
    setTxAmount("");
    setTxTxHash("");
    setTxDescription("");
    setTxReference("");
    setBankQuery("");
    setSelectedBank("");
    setShowBankSuggestions(false);
    setBeneficiaryAccount("");
    setBeneficiaryName("");
    setSwiftBic("");
    setDestinationCountry("United States");
    setTxBackdateEnabled(true);
    setTxCreatedAt(localIso);
    setMobileDrawerOpen(false);
    setCreateTxModalOpen(true);
  };

  const handleTransferSubTypeChange = (nextSubType) => {
    setTxTransferSubType(nextSubType);
    setTxStatus(nextSubType === "internal" ? "completed" : "pending");
  };

  const handleCreateTransactionSubmit = async (e) => {
    e.preventDefault();

    if (txType === "transfer" && !withdrawalBalanceCheck.sufficient) {
      toast.error(withdrawalBalanceCheck.message || "Balance too low");
      return;
    }

    const senderObj = userMap.get(txSenderId);
    const senderLabel =
      senderObj?.full_name || senderObj?.email || "Mexus Member";

    if (txType === "deposit") {
      const depositMethodLabel =
        selectedFundingMethod?.short_label || "USDT (ERC-20)";
      const computedDescription =
        txDescription.trim().slice(0, 60) || `Deposit (${depositMethodLabel})`;

      const extraMetadata = selectedFundingMethod
        ? {
            method: depositMethodLabel,
            asset: selectedFundingMethod.asset || "USDT",
            network: selectedFundingMethod.network || null,
            walletAddress: selectedFundingMethod.address || null,
            txHash: txTxHash.trim() || null,
          }
        : {};

      const res = await createTransaction({
        senderId: null,
        receiverId: txReceiverId || null,
        amount: txAmount,
        type: "deposit",
        status: txStatus,
        transferType: null,
        description: computedDescription,
        reference: txReference,
        backdatedAt: txBackdateEnabled && txCreatedAt ? txCreatedAt : null,
        metadata: extraMetadata,
      });

      if (res.success) {
        toast.success("Deposit recorded successfully.");
        setCreateTxModalOpen(false);
      } else {
        toast.error(res.error || "Failed to record deposit.");
      }
      return;
    }

    const cleanNote = txDescription.trim() || "Cash transfer";
    const effectiveBank = (selectedBank || bankQuery).trim();

    let resolvedReceiverId = txSenderId || null;
    let resolvedRecipientName = beneficiaryName.trim() || "Beneficiary";
    let resolvedAccountNum = beneficiaryAccount.trim() || null;
    let resolvedBankName = effectiveBank || "External Bank";
    let resolvedSwift = null;
    let resolvedCountry = null;
    let defaultDesc = "Bank Transfer";

    if (txTransferSubType === "internal") {
      const recvObj = userMap.get(txReceiverId);
      if (!recvObj) {
        toast.error("Select a valid Mexus recipient account.");
        return;
      }
      if (recvObj.id === txSenderId) {
        toast.error("Cannot transfer to the same account.");
        return;
      }
      resolvedReceiverId = recvObj.id;
      resolvedRecipientName =
        recvObj.full_name || recvObj.email || "Mexus Member";
      resolvedAccountNum = recvObj.account_number || null;
      resolvedBankName = "Mexus Bank";
      defaultDesc = `From: ${senderLabel} - ${cleanNote}`;
    } else if (txTransferSubType === "wire") {
      resolvedRecipientName = beneficiaryName.trim() || "Beneficiary";
      resolvedBankName = effectiveBank || "International Bank";
      resolvedSwift = swiftBic.trim().toUpperCase() || null;
      resolvedCountry = destinationCountry.trim() || null;
      defaultDesc = "Wire Transfer";
    } else {
      resolvedRecipientName =
        beneficiaryName.trim() || effectiveBank || "Beneficiary";
      resolvedBankName = effectiveBank || "External Bank";
      defaultDesc = "Bank Transfer";
    }

    const res = await createTransaction({
      senderId: txSenderId || null,
      receiverId: resolvedReceiverId,
      amount: txAmount,
      type: "transfer",
      status: txStatus,
      transferType: txTransferSubType,
      description: txDescription.trim()
        ? txDescription.trim().slice(0, 80)
        : defaultDesc,
      reference: txReference,
      backdatedAt: txBackdateEnabled && txCreatedAt ? txCreatedAt : null,
      metadata: {
        note: cleanNote,
        recipient_name: resolvedRecipientName,
        account_number: resolvedAccountNum,
        bank_name: resolvedBankName,
        swift_bic: resolvedSwift,
        country: resolvedCountry,
      },
    });

    if (res.success) {
      toast.success("Transfer recorded successfully.");
      setCreateTxModalOpen(false);
    } else {
      toast.error(res.error || "Failed to create transfer.");
    }
  };

  const openEditUserModal = (u) => {
    setEditingUser(u);
    setEditRole(u.role === "admin" ? "admin" : "user");
    setEditKycStatus(u.kyc_status || "unverified");
    setEditBalance(String(u.account?.balance ?? 0));
    const isUnlim =
      u.kyc_status === "verified" && u.account?.max_balance_limit === null;
    setEditUnlimited(isUnlim);
    setEditMaxBalance(
      u.account?.max_balance_limit !== null &&
        u.account?.max_balance_limit !== undefined
        ? String(u.account.max_balance_limit)
        : "500000"
    );
    setEditSingleTransfer(
      u.account?.single_transfer_limit !== null &&
        u.account?.single_transfer_limit !== undefined
        ? String(u.account.single_transfer_limit)
        : "50000"
    );
    setEditTransferBlocked(
      Boolean(u.transfer_blocked || u.account?.transfer_blocked)
    );
    setEditReason("Admin balance adjustment");
  };

  const handleSaveUserEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    const res = await updateUserAccount({
      userId: editingUser.id,
      role: editRole,
      kycStatus: editKycStatus,
      balance: editBalance,
      maxBalanceLimit: editUnlimited ? null : editMaxBalance,
      singleTransferLimit: editUnlimited ? null : editSingleTransfer,
      clearLimits: editUnlimited,
      transferBlocked: editTransferBlocked,
      adjustmentReason: editReason,
    });

    if (res.success) {
      toast.success(`Updated ${editingUser.full_name || "user"} successfully.`);
      setEditingUser(null);
    } else {
      toast.error(res.error || "Failed to update user.");
    }
  };

  const handleQuickToggleBlock = async (u) => {
    const currentlyBlocked = Boolean(
      u.transfer_blocked || u.account?.transfer_blocked
    );
    const res = await updateUserAccount({
      userId: u.id,
      transferBlocked: !currentlyBlocked,
    });
    if (res.success) {
      toast.success(
        !currentlyBlocked
          ? `Transfers blocked for ${u.full_name || u.email}.`
          : `Transfers restored for ${u.full_name || u.email}.`
      );
    } else {
      toast.error(res.error || "Unable to update transfer status.");
    }
  };

  const handleTxAction = async (txId, nextStatus) => {
    const res = await setTransactionStatus(txId, nextStatus);
    if (res.success) {
      toast.success(`Transaction marked as ${nextStatus}.`);
    } else {
      toast.error(res.error || "Failed to update transaction.");
    }
  };

  const handleKycDecision = async (item, decision) => {
    const res = await reviewKyc({
      userId: item.userId,
      submissionId: item.submissionId,
      decision,
    });
    if (res.success) {
      toast.success(
        decision === "verified"
          ? "KYC verified & account limits lifted."
          : "KYC submission rejected."
      );
    } else {
      toast.error(res.error || "Unable to process KYC decision.");
    }
  };

  const handleCardDecision = async (app, decision) => {
    const draftLimit = cardLimitDrafts[app.id] ?? app.monthly_limit;
    const reason = cardRejectReasons[app.id] || "";

    const res = await reviewCardApplication({
      applicationId: app.id,
      decision,
      monthlyLimit: draftLimit,
      rejectionReason: reason,
    });

    if (res.success) {
      toast.success(
        decision === "approved"
          ? `Card approved and issued for ${app.label || app.card_type}.`
          : "Card application rejected."
      );
    } else {
      toast.error(res.error || "Failed to process card application.");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const res = await updatePlatformSettings({
      default_max_balance_limit: Number(formMaxBalance),
      default_single_transfer_limit: Number(formSingleTransfer),
      maintenance_mode: formMaintenance,
      announcement_banner: formBanner.trim(),
    });
    if (res.success) {
      toast.success("Platform settings saved.");
    } else {
      toast.error(res.error || "Failed to save settings.");
    }
  };

  const handleAddressDraftChange = (methodId, field, value) => {
    setAddressDrafts((prev) => ({
      ...prev,
      [methodId]: {
        address: prev[methodId]?.address ?? "",
        hint: prev[methodId]?.hint ?? "",
        is_active: prev[methodId]?.is_active ?? true,
        [field]: value,
      },
    }));
  };

  const handleSaveDepositAddress = async (method) => {
    const draft = addressDrafts[method.id] || {
      address: method.address || "",
      hint: method.hint || "",
      is_active: method.is_active !== false,
    };

    if (!String(draft.address || "").trim()) {
      toast.error(`Enter a valid deposit address for ${method.short_label}.`);
      return;
    }

    setSavingMethodId(method.id);

    if (typeof updateFundingMethod === "function") {
      const res = await updateFundingMethod({
        id: method.id,
        address: draft.address.trim(),
        hint: draft.hint.trim(),
        isActive: Boolean(draft.is_active),
      });
      setSavingMethodId(null);
      if (res.success) {
        toast.success(`${method.short_label} deposit address updated.`);
      } else {
        toast.error(res.error || "Failed to update deposit address.");
      }
      return;
    }

    try {
      const { data: updatedRow, error: updErr } = await supabase
        .from("funding_methods")
        .update({
          address: draft.address.trim(),
          hint: draft.hint.trim() || null,
          is_active: Boolean(draft.is_active),
          updated_at: new Date().toISOString(),
        })
        .eq("id", method.id)
        .select("*")
        .maybeSingle();

      if (updErr) throw updErr;
      if (!updatedRow) {
        throw new Error(
          "Deposit address was not saved (check RLS UPDATE policy on funding_methods)."
        );
      }

      setFundingMethods((prev) =>
        prev.map((item) => (item.id === method.id ? updatedRow : item))
      );
      toast.success(`${method.short_label} deposit address updated.`);
    } catch (err) {
      toast.error(err?.message || "Failed to update deposit address.");
    } finally {
      setSavingMethodId(null);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth", { replace: true });
  };

  const renderFundingSettingsPanel = () => (
    <section className="p-6 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-mexus-navy dark:text-white flex items-center gap-2">
            <Wallet className="w-4 h-4 text-mexus-blue" />
            <span>Funding Settings &amp; Deposit Addresses</span>
          </h2>
          <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1">
            Configure crypto deposit wallet addresses, network hints, and
            active status for user deposits.
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {fundingMethods.map((method) => {
          const draft = addressDrafts[method.id] || {
            address: method.address || "",
            hint: method.hint || "",
            is_active: method.is_active !== false,
          };
          const isSavingThis = savingMethodId === method.id;

          return (
            <div
              key={method.id}
              className="p-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-mexus-navy dark:text-white">
                    {method.label || method.short_label}
                  </p>
                  <p className="text-[11px] text-mexus-muted">
                    {method.asset}
                    {method.network ? ` • ${method.network}` : ""} •{" "}
                    <span className="font-mono">{method.id}</span>
                  </p>
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.is_active)}
                    onChange={(e) =>
                      handleAddressDraftChange(
                        method.id,
                        "is_active",
                        e.target.checked
                      )
                    }
                    className="h-3.5 w-3.5 rounded text-mexus-blue cursor-pointer"
                  />
                  <span>Active</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Wallet / Deposit Address
                </label>
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) =>
                    handleAddressDraftChange(method.id, "address", e.target.value)
                  }
                  placeholder="Enter deposit wallet address"
                  className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard font-mono text-xs focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Network Note / Hint (Optional)
                </label>
                <input
                  type="text"
                  value={draft.hint}
                  onChange={(e) =>
                    handleAddressDraftChange(method.id, "hint", e.target.value)
                  }
                  placeholder="e.g., Send only ERC-20 USDT to this address"
                  className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs focus:outline-none focus:border-mexus-blue"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-mexus-muted">
                  {method.updated_at
                    ? `Updated ${new Date(method.updated_at).toLocaleDateString()}`
                    : ""}
                </span>

                <button
                  type="button"
                  disabled={actionLoading || isSavingThis}
                  onClick={() => handleSaveDepositAddress(method)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingThis ? "Saving..." : "Save Address"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderNavItems = () => (
    <div className="space-y-1">
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        const badge =
          id === "approvals" && stats.pendingApprovalsCount > 0
            ? stats.pendingApprovalsCount
            : id === "support" && unreadSupportCount > 0
            ? unreadSupportCount
            : null;

        return (
          <button
            key={id}
            type="button"
            onClick={() => selectTab(id)}
            className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              active
                ? "bg-mexus-blue text-white shadow-2xs"
                : "text-mexus-muted dark:text-mexus-darkMuted hover:text-mexus-navy dark:hover:text-white hover:bg-mexus-background dark:hover:bg-mexus-darkBg"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </span>
            {badge !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  active
                    ? "bg-white text-mexus-blue"
                    : id === "support"
                    ? "bg-mexus-danger text-white"
                    : "bg-mexus-warning text-white"
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText transition-colors duration-200">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-mexus-white/95 dark:bg-mexus-darkCard/95 backdrop-blur-md border-b border-mexus-border dark:border-mexus-darkBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg hover:border-mexus-blue transition cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <BrandLogo className="h-8 w-auto object-contain" alt="Mexus Bank" />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchAdminData()}
              disabled={loading || actionLoading}
              aria-label="Refresh admin data"
              className="p-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg hover:border-mexus-blue transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  loading ? "animate-spin text-mexus-blue" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg hover:border-mexus-blue transition cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4 text-mexus-navy" />
              ) : (
                <Sun className="w-4 h-4 text-mexus-warning" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-2xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-mexus-white dark:bg-mexus-darkCard border-r border-mexus-border dark:border-mexus-darkBorder p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-mexus-border dark:border-mexus-darkBorder">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-mexus-blue" />
                  <span className="text-xs font-bold uppercase tracking-wider text-mexus-navy dark:text-white">
                    Mexus Admin Menu
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-mexus-muted hover:text-mexus-navy dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {renderNavItems()}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-mexus-danger/10 text-mexus-danger hover:bg-mexus-danger/20 text-xs font-semibold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>

            <div className="pt-4 border-t border-mexus-border dark:border-mexus-darkBorder text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
              <p className="font-semibold text-mexus-navy dark:text-white truncate">
                {currentProfile?.full_name || "Administrator"}
              </p>
              <p className="truncate">{currentUser?.email}</p>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar + Main Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12 flex flex-col lg:flex-row gap-6">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 p-4 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-5">
            <div>
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-mexus-muted dark:text-mexus-darkMuted mb-2">
                Navigation
              </p>
              {renderNavItems()}
            </div>

            <div className="pt-3 border-t border-mexus-border dark:border-mexus-darkBorder">
              <button
                type="button"
                onClick={openCreateTxModal}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create / Backdate Tx</span>
              </button>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 space-y-6">
          {error && (
            <div className="p-3.5 rounded-2xl bg-mexus-danger/10 border border-mexus-danger/30 text-mexus-danger text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && users.length === 0 ? (
            <div className="py-20 flex justify-center">
              <MexusLoadingIndicator
                size={52}
                contained
                sublabel="Loading Mexus Bank records..."
              />
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                        Total Customer Balances
                      </p>
                      <p className="text-2xl font-bold text-mexus-navy dark:text-white mt-1.5">
                        $
                        {stats.totalBalance.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                        Registered Users
                      </p>
                      <p className="text-2xl font-bold text-mexus-navy dark:text-white mt-1.5">
                        {stats.totalUsers}
                      </p>
                      <p className="text-[11px] text-mexus-success mt-1">
                        {stats.verifiedCount} KYC verified
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                        Pending Approvals
                      </p>
                      <p className="text-2xl font-bold text-mexus-warning mt-1.5">
                        {stats.pendingApprovalsCount}
                      </p>
                      <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted mt-1">
                        {pendingKycItems.length} KYC •{" "}
                        {pendingCardApplications.length} Cards •{" "}
                        {pendingTransactions.length} Tx
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                        Transfer-Restricted Accounts
                      </p>
                      <p className="text-2xl font-bold text-mexus-danger mt-1.5">
                        {stats.blockedCount}
                      </p>
                      <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted mt-1">
                        Maintenance:{" "}
                        {settings.maintenance_mode ? "ON" : "Normal"}
                      </p>
                    </div>
                  </div>

                  {/* Quick Action Queue Preview */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                          Pending Transaction
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("approvals")}
                          className="text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
                        >
                          Review all ({pendingTransactions.length})
                        </button>
                      </div>

                      {pendingTransactions.length === 0 ? (
                        <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted py-6 text-center">
                          No pending deposits or transfers.
                        </p>
                      ) : (
                        <div className="divide-y divide-mexus-border dark:divide-mexus-darkBorder">
                          {pendingTransactions.slice(0, 5).map((tx) => {
                            const owner = userMap.get(
                              tx.receiver_id || tx.sender_id
                            );
                            return (
                              <div
                                key={tx.id}
                                className="py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">
                                    {tx.description || tx.type} •{" "}
                                    <span className="font-mono text-[11px] text-mexus-muted">
                                      {tx.reference}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                                    {owner?.full_name ||
                                      owner?.email ||
                                      tx.receiver_id ||
                                      tx.sender_id}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-xs font-bold">
                                    $
                                    {Number(tx.amount).toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                    })}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "completed")
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-mexus-success text-white text-[11px] font-semibold hover:opacity-90 cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                          Pending KYC &amp; Card Requests
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("approvals")}
                          className="text-xs font-semibold text-mexus-blue hover:underline cursor-pointer"
                        >
                          Review all (
                          {pendingKycItems.length +
                            pendingCardApplications.length}
                          )
                        </button>
                      </div>

                      {pendingKycItems.length === 0 &&
                      pendingCardApplications.length === 0 ? (
                        <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted py-6 text-center">
                          No KYC or card applications waiting for review.
                        </p>
                      ) : (
                        <div className="divide-y divide-mexus-border dark:divide-mexus-darkBorder">
                          {pendingCardApplications.slice(0, 3).map((app) => {
                            const applicant = userMap.get(app.user_id);
                            return (
                              <div
                                key={app.id}
                                className="py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">
                                    Card: {app.label || app.card_type} •{" "}
                                    {applicant?.full_name ||
                                      applicant?.email ||
                                      "Member"}
                                  </p>
                                  <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                                    {app.card_type} • Limit: $
                                    {Number(
                                      app.monthly_limit || 0
                                    ).toLocaleString()}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleCardDecision(app, "approved")
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-mexus-success text-white text-[11px] font-semibold hover:opacity-90 shrink-0 cursor-pointer"
                                >
                                  Issue Card
                                </button>
                              </div>
                            );
                          })}

                          {pendingKycItems.slice(0, 3).map((item) => (
                            <div
                              key={item.submissionId || item.userId}
                              className="py-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate">
                                  KYC: {item.profile?.full_name || "Applicant"}
                                </p>
                                <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                                  {item.profile?.email} • Acct:{" "}
                                  {item.profile?.account_number || "—"}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleKycDecision(item, "verified")
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-mexus-success text-white text-[11px] font-semibold hover:opacity-90 cursor-pointer"
                                >
                                  Verify
                                </button>
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleKycDecision(item, "rejected")
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-mexus-danger/15 text-mexus-danger text-[11px] font-semibold hover:bg-mexus-danger/25 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* USERS & LIMITS TAB */}
              {activeTab === "users" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search by name, email, or account number..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs focus:outline-none focus:border-mexus-blue"
                      />
                    </div>
                    <span className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
                      Showing {filteredUsers.length} of {users.length} accounts
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-mexus-border dark:border-mexus-darkBorder text-mexus-muted dark:text-mexus-darkMuted">
                          <th className="py-3.5 px-4 font-semibold">User</th>
                          <th className="py-3.5 px-4 font-semibold">
                            Account #
                          </th>
                          <th className="py-3.5 px-4 font-semibold">Role</th>
                          <th className="py-3.5 px-4 font-semibold">KYC</th>
                          <th className="py-3.5 px-4 font-semibold">
                            Balance
                          </th>
                          <th className="py-3.5 px-4 font-semibold">Limits</th>
                          <th className="py-3.5 px-4 font-semibold text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-mexus-border dark:divide-mexus-darkBorder">
                        {filteredUsers.map((u) => {
                          const blocked = Boolean(
                            u.transfer_blocked || u.account?.transfer_blocked
                          );
                          const isUnlim =
                            normalizeStatus(u.kyc_status) === "verified" &&
                            u.account?.max_balance_limit === null;

                          return (
                            <tr
                              key={u.id}
                              className="hover:bg-mexus-background/60 dark:hover:bg-mexus-darkBg/60"
                            >
                              <td className="py-3.5 px-4">
                                <p className="font-bold text-mexus-navy dark:text-white">
                                  {u.full_name || "Unnamed User"}
                                </p>
                                <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                                  {u.email || u.id.slice(0, 8)}
                                </p>
                                {blocked && (
                                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-mexus-danger/15 text-mexus-danger text-[10px] font-bold">
                                    Transfers Blocked
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 font-mono">
                                {u.account_number || "—"}
                              </td>

                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    u.role === "admin"
                                      ? "bg-mexus-navy text-white"
                                      : "bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue"
                                  }`}
                                >
                                  {u.role || "user"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 capitalize">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    normalizeStatus(u.kyc_status) ===
                                    "verified"
                                      ? "bg-mexus-success/15 text-mexus-success"
                                      : normalizeStatus(u.kyc_status) ===
                                        "pending"
                                      ? "bg-mexus-warning/15 text-mexus-warning"
                                      : "bg-mexus-border/60 dark:bg-mexus-darkBorder text-mexus-muted"
                                  }`}
                                >
                                  {u.kyc_status || "unverified"}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 font-bold">
                                $
                                {Number(u.account?.balance ?? 0).toLocaleString(
                                  "en-US",
                                  { minimumFractionDigits: 2 }
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                                {isUnlim
                                  ? "Unlimited"
                                  : `Max $${Number(
                                      u.account?.max_balance_limit ?? 500000
                                    ).toLocaleString()} • Tx $${Number(
                                      u.account?.single_transfer_limit ?? 50000
                                    ).toLocaleString()}`}
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() => handleQuickToggleBlock(u)}
                                    title={
                                      blocked
                                        ? "Unblock transfers"
                                        : "Block transfers"
                                    }
                                    className={`p-2 rounded-lg border transition cursor-pointer ${
                                      blocked
                                        ? "border-mexus-success/40 text-mexus-success hover:bg-mexus-success/10"
                                        : "border-mexus-danger/40 text-mexus-danger hover:bg-mexus-danger/10"
                                    }`}
                                  >
                                    {blocked ? (
                                      <Unlock className="w-3.5 h-3.5" />
                                    ) : (
                                      <Ban className="w-3.5 h-3.5" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEditUserModal(u)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mexus-blue text-white font-semibold hover:bg-mexus-navy transition cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Adjust</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TRANSACTIONS TAB */}
              {activeTab === "transactions" && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-mexus-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Search reference, user, beneficiary, bank..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={openCreateTxModal}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white text-xs font-semibold transition cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Create / Backdate Transaction</span>
                      </button>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[
                          "all",
                          "pending",
                          "completed",
                          "failed",
                          "reversed",
                        ].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setTxFilter(st)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                              txFilter === st
                                ? "bg-mexus-navy text-white"
                                : "bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-muted"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredTransactions.length === 0 ? (
                      <div className="p-10 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-center text-xs text-mexus-muted">
                        No matching transactions found.
                      </div>
                    ) : (
                      filteredTransactions.map((tx) => {
                        const sender = userMap.get(tx.sender_id);
                        const receiver = userMap.get(tx.receiver_id);
                        const txMeta = tx.metadata || tx.meta || {};
                        const details = txMeta.transfer_details || null;
                        const isBackdated = Boolean(txMeta.backdated);
                        const methodBadge =
                          txMeta.method || txMeta.network || null;
                        const statusNorm = normalizeStatus(tx.status);

                        return (
                          <div
                            key={tx.id}
                            className="p-4 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-xs font-bold text-mexus-navy dark:text-white">
                                  {tx.reference}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-[10px] font-bold uppercase">
                                  {details?.transfer_type || tx.type}
                                </span>
                                {methodBadge && (
                                  <span className="px-2 py-0.5 rounded-full bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[10px] font-semibold">
                                    {methodBadge}
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                                    statusNorm === "completed"
                                      ? "bg-mexus-success/15 text-mexus-success"
                                      : statusNorm === "pending"
                                      ? "bg-mexus-warning/15 text-mexus-warning"
                                      : "bg-mexus-danger/15 text-mexus-danger"
                                  }`}
                                >
                                  {statusNorm || "completed"}
                                </span>
                                {isBackdated && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-bold">
                                    <CalendarClock className="w-3 h-3" />
                                    Backdated
                                  </span>
                                )}
                                <span className="text-[11px] text-mexus-muted">
                                  {tx.created_at
                                    ? new Date(tx.created_at).toLocaleString()
                                    : ""}
                                </span>
                              </div>

                              <p className="text-xs font-semibold">
                                {tx.description || "Transaction"} —{" "}
                                <span className="text-mexus-muted font-normal">
                                  {sender &&
                                    `From: ${
                                      sender.full_name ||
                                      sender.email ||
                                      tx.sender_id
                                    }`}
                                  {sender && receiver && " • "}
                                  {receiver &&
                                    `To: ${
                                      receiver.full_name ||
                                      receiver.email ||
                                      tx.receiver_id
                                    }`}
                                </span>
                              </p>

                              {txMeta.txHash && (
                                <p className="text-[11px] font-mono text-mexus-muted dark:text-mexus-darkMuted truncate">
                                  TxID: {txMeta.txHash}
                                </p>
                              )}

                              {details && (
                                <div className="flex items-center gap-3 flex-wrap text-[11px] text-mexus-muted dark:text-mexus-darkMuted pt-0.5">
                                  {details.recipient_name && (
                                    <span>
                                      Beneficiary:{" "}
                                      <strong className="text-mexus-text dark:text-white">
                                        {details.recipient_name}
                                      </strong>
                                    </span>
                                  )}
                                  {details.bank_name && (
                                    <span className="inline-flex items-center gap-1">
                                      <Building2 className="w-3 h-3" />
                                      {details.bank_name}
                                    </span>
                                  )}
                                  {details.account_number && (
                                    <span>Acct: {details.account_number}</span>
                                  )}
                                  {details.swift_bic && (
                                    <span>SWIFT: {details.swift_bic}</span>
                                  )}
                                  {details.country && (
                                    <span>Country: {details.country}</span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                              <span
                                className={`text-sm font-bold ${
                                  tx.type === "deposit"
                                    ? "text-amber-600 dark:text-amber-400"
                                    : "text-mexus-navy dark:text-white"
                                }`}
                              >
                                {tx.type === "deposit" ? "+" : "-"}$
                                {Number(tx.amount).toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                })}
                              </span>

                              <div className="flex items-center gap-1.5">
                                {statusNorm !== "completed" && (
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "completed")
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-mexus-success text-white text-[11px] font-semibold hover:opacity-90 cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                )}
                                {statusNorm === "pending" && (
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "failed")
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-mexus-danger/15 text-mexus-danger text-[11px] font-semibold hover:bg-mexus-danger/25 cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                )}
                                {statusNorm === "completed" && (
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "reversed")
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-mexus-border dark:border-mexus-darkBorder text-[11px] font-semibold hover:border-mexus-danger hover:text-mexus-danger cursor-pointer"
                                  >
                                    Reverse
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* APPROVALS TAB */}
              {activeTab === "approvals" && (
                <div className="space-y-6">
                  {/* Card Applications Queue */}
                  <section className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-mexus-navy dark:text-white flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-mexus-blue" />
                        <span>
                          Card Applications (
                          {pendingCardApplications.length})
                        </span>
                      </h2>
                      <Clock className="w-4 h-4 text-mexus-warning" />
                    </div>

                    {pendingCardApplications.length === 0 ? (
                      <p className="text-xs text-mexus-muted py-6 text-center">
                        No pending card applications awaiting approval.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {pendingCardApplications.map((app) => {
                          const applicant = userMap.get(app.user_id);
                          const draftLimit =
                            cardLimitDrafts[app.id] ?? app.monthly_limit ?? 2500;
                          const reasonValue = cardRejectReasons[app.id] || "";

                          return (
                            <div
                              key={app.id}
                              className="p-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-3 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-bold text-mexus-navy dark:text-white">
                                    {app.label || "Mexus Card"} •{" "}
                                    <span className="text-mexus-blue">
                                      {app.card_type}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-mexus-muted">
                                    {applicant?.full_name || "Customer"} (
                                    {applicant?.email || app.user_id})
                                  </p>
                                  <p className="text-[11px] text-mexus-muted">
                                    Acct: {applicant?.account_number || "—"} •
                                    Bal: $
                                    {Number(
                                      applicant?.account?.balance ?? 0
                                    ).toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                    })}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-mexus-warning/15 text-mexus-warning text-[10px] font-bold uppercase">
                                  Pending
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-mexus-border/60 dark:border-mexus-darkBorder/60">
                                <div>
                                  <label className="block text-[11px] font-semibold mb-1">
                                    Monthly Spend Limit (USD)
                                  </label>
                                  <input
                                    type="number"
                                    min="100"
                                    step="50"
                                    value={draftLimit}
                                    onChange={(e) =>
                                      setCardLimitDrafts((prev) => ({
                                        ...prev,
                                        [app.id]: e.target.value,
                                      }))
                                    }
                                    className="w-full px-3 py-1.5 rounded-lg border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard font-semibold"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold mb-1">
                                    Rejection Note
                                  </label>
                                  <input
                                    type="text"
                                    value={reasonValue}
                                    onChange={(e) =>
                                      setCardRejectReasons((prev) => ({
                                        ...prev,
                                        [app.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Optional reason"
                                    className="w-full px-3 py-1.5 rounded-lg border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleCardDecision(app, "rejected")
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mexus-danger/15 text-mexus-danger font-semibold hover:bg-mexus-danger/25 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleCardDecision(app, "approved")
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mexus-success text-white font-semibold hover:opacity-90 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    {/* Pending KYC Queue */}
                    <section className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                          KYC Verification Queue ({pendingKycItems.length})
                        </h2>
                        <Clock className="w-4 h-4 text-mexus-warning" />
                      </div>

                      {pendingKycItems.length === 0 ? (
                        <p className="text-xs text-mexus-muted py-8 text-center">
                          All KYC submissions are up to date.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {pendingKycItems.map((item) => {
                            const sub = item.submission;
                            return (
                              <div
                                key={item.submissionId || item.userId}
                                className="p-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-mexus-navy dark:text-white">
                                      {item.profile?.full_name || "Customer"}
                                    </p>
                                    <p className="text-[11px] text-mexus-muted">
                                      {item.profile?.email} • Acct:{" "}
                                      {item.profile?.account_number || "—"}
                                    </p>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full bg-mexus-warning/15 text-mexus-warning text-[10px] font-bold uppercase">
                                    Pending Review
                                  </span>
                                </div>

                                {sub && (
                                  <div className="grid grid-cols-2 gap-2 text-[11px] text-mexus-muted dark:text-mexus-darkMuted pt-1 border-t border-mexus-border/60 dark:border-mexus-darkBorder/60">
                                    {sub.id_type && (
                                      <span>
                                        ID: <strong>{sub.id_type}</strong>
                                      </span>
                                    )}
                                    {sub.id_number && (
                                      <span>
                                        No: <strong>{sub.id_number}</strong>
                                      </span>
                                    )}
                                    {sub.citizenship_status && (
                                      <span>
                                        Citizenship: {sub.citizenship_status}
                                      </span>
                                    )}
                                    {sub.source_of_funds && (
                                      <span>Source: {sub.source_of_funds}</span>
                                    )}
                                  </div>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleKycDecision(item, "rejected")
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mexus-danger/15 text-mexus-danger text-xs font-semibold hover:bg-mexus-danger/25 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleKycDecision(item, "verified")
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mexus-success text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Approve &amp; Lift Limits</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Pending Deposits & Wire/Local Transfers */}
                    <section className="p-5 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                          Pending Deposits &amp; Transfers (
                          {pendingTransactions.length})
                        </h2>
                        <ArrowLeftRight className="w-4 h-4 text-mexus-blue" />
                      </div>

                      {pendingTransactions.length === 0 ? (
                        <p className="text-xs text-mexus-muted py-8 text-center">
                          No pending deposits or transfers awaiting approval.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {pendingTransactions.map((tx) => {
                            const sender = userMap.get(
                              tx.receiver_id || tx.sender_id
                            );
                            const txMeta = tx.metadata || tx.meta || {};
                            const details = txMeta.transfer_details;
                            return (
                              <div
                                key={tx.id}
                                className="p-4 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <p className="text-xs font-bold text-mexus-navy dark:text-white">
                                      {tx.description || tx.type} •{" "}
                                      <span className="font-mono text-mexus-blue">
                                        {tx.reference}
                                      </span>
                                    </p>
                                    <p className="text-[11px] text-mexus-muted">
                                      {sender?.full_name || sender?.email}
                                    </p>
                                  </div>
                                  <span className="text-sm font-bold text-mexus-navy dark:text-white">
                                    $
                                    {Number(tx.amount).toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>

                                {details && (
                                  <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                                    To: {details.recipient_name} (
                                    {details.bank_name}
                                    {details.swift_bic
                                      ? ` • ${details.swift_bic}`
                                      : ""}
                                    )
                                  </p>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "failed")
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-mexus-danger/15 text-mexus-danger text-xs font-semibold hover:bg-mexus-danger/25 cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() =>
                                      handleTxAction(tx.id, "completed")
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-mexus-success text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* SUPPORT CHAT TAB */}
              {activeTab === "support" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[620px] min-h-[520px]">
                  {/* Left: User Threads List */}
                  <div className="lg:col-span-4 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-mexus-border dark:border-mexus-darkBorder space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-mexus-navy dark:text-white flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-mexus-blue" />
                          <span>User Chats ({conversations.length})</span>
                        </h2>
                        {unreadSupportCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-mexus-danger text-white text-[10px] font-bold">
                            {unreadSupportCount} new
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-mexus-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={chatSearch}
                          onChange={(e) => setChatSearch(e.target.value)}
                          placeholder="Filter threads..."
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-xs focus:outline-none focus:border-mexus-blue"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-mexus-muted mb-1">
                          Jump to Any User
                        </label>
                        <select
                          value={selectedChatUserId}
                          onChange={(e) =>
                            handleSelectConversation(e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-xs focus:outline-none focus:border-mexus-blue"
                        >
                          <option value="">Choose a user...</option>
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.full_name || u.email || u.id.slice(0, 8)} (
                              {u.account_number || "—"})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto divide-y divide-mexus-border dark:divide-mexus-darkBorder">
                      {conversations.length === 0 ? (
                        <div className="p-6 text-center text-xs text-mexus-muted">
                          No support messages yet. Select a user above to start
                          a thread.
                        </div>
                      ) : (
                        conversations.map((conv) => {
                          const isSelected = conv.userId === selectedChatUserId;
                          const displayName =
                            conv.profile?.full_name ||
                            conv.profile?.email ||
                            conv.userId.slice(0, 8);

                          return (
                            <button
                              key={conv.userId}
                              type="button"
                              onClick={() =>
                                handleSelectConversation(conv.userId)
                              }
                              className={`w-full text-left p-3.5 transition cursor-pointer ${
                                isSelected
                                  ? "bg-mexus-light/80 dark:bg-mexus-blue/20"
                                  : conv.hasNewUserMessage
                                  ? "bg-mexus-blue/5 dark:bg-mexus-blue/10 hover:bg-mexus-background/70 dark:hover:bg-mexus-darkBg/60"
                                  : "hover:bg-mexus-background/70 dark:hover:bg-mexus-darkBg/60"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {conv.hasNewUserMessage && (
                                    <span
                                      title="New message"
                                      className="w-2 h-2 rounded-full bg-mexus-danger shrink-0"
                                    />
                                  )}
                                  <p
                                    className={`text-xs truncate ${
                                      conv.hasNewUserMessage
                                        ? "font-bold text-mexus-navy dark:text-white"
                                        : "font-bold text-mexus-navy dark:text-white"
                                    }`}
                                  >
                                    {displayName}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {conv.hasNewUserMessage && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-mexus-danger text-white text-[9px] font-bold uppercase">
                                      New
                                    </span>
                                  )}
                                  <span className="text-[10px] text-mexus-muted">
                                    {conv.lastMessage?.created_at
                                      ? new Date(
                                          conv.lastMessage.created_at
                                        ).toLocaleTimeString([], {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })
                                      : ""}
                                  </span>
                                </div>
                              </div>
                              <p
                                className={`text-[11px] truncate mt-0.5 ${
                                  conv.hasNewUserMessage
                                    ? "font-semibold text-mexus-navy dark:text-white"
                                    : "text-mexus-muted dark:text-mexus-darkMuted"
                                }`}
                              >
                                {conv.lastMessage?.sender_role === "manager"
                                  ? "Mexus Support: "
                                  : conv.lastMessage?.sender_role === "system"
                                  ? "System: "
                                  : ""}
                                {conv.lastMessage?.body || ""}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Right: Active Conversation Thread */}
                  <div className="lg:col-span-8 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder flex flex-col overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-mexus-border dark:border-mexus-darkBorder flex flex-wrap items-center justify-between gap-3">
                      {activeChatUser ? (
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-mexus-navy dark:text-white truncate">
                            {activeChatUser.full_name || "Customer"}
                          </p>
                          <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted truncate">
                            {activeChatUser.email} • Acct:{" "}
                            {activeChatUser.account_number || "—"} • KYC:{" "}
                            <span className="capitalize">
                              {activeChatUser.kyc_status || "unverified"}
                            </span>
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-mexus-muted">
                          Select a user thread to view messages
                        </p>
                      )}

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <span className="px-2.5 py-1 rounded-xl bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue text-[11px] font-bold">
                          {activeAgentLabel}
                        </span>

                        <select
                          value={chatRole}
                          onChange={(e) => setChatRole(e.target.value)}
                          aria-label="Sender role"
                          className="px-2.5 py-1.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-[11px] font-semibold"
                        >
                          <option value="manager">Send as Mexus Support</option>
                          <option value="system">Send as System</option>
                        </select>

                        {selectedChatUserId &&
                          activeConversationMessages.length > 0 &&
                          (!confirmEndChat ? (
                            <button
                              type="button"
                              disabled={endingChat}
                              onClick={() => setConfirmEndChat(true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-mexus-danger/10 text-mexus-danger hover:bg-mexus-danger/20 text-[11px] font-semibold transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>End Chat</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={endingChat}
                                onClick={handleEndConversation}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-mexus-danger text-white hover:opacity-90 disabled:opacity-50 text-[11px] font-semibold transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>
                                  {endingChat
                                    ? "Ending..."
                                    : "Confirm End & Clear"}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={endingChat}
                                onClick={() => setConfirmEndChat(false)}
                                className="px-2 py-1.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-mexus-background/40 dark:bg-mexus-darkBg/30">
                      {!selectedChatUserId ? (
                        <div className="h-full flex items-center justify-center text-xs text-mexus-muted">
                          Select a user from the left panel to begin chatting.
                        </div>
                      ) : activeConversationMessages.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-mexus-muted">
                          No active messages in this thread. Send a message
                          below to start or reply.
                        </div>
                      ) : (
                        activeConversationMessages.map((msg) => {
                          const isManager = msg.sender_role === "manager";
                          const isSystem = msg.sender_role === "system";

                          if (isSystem) {
                            return (
                              <div
                                key={msg.id}
                                className="text-center text-[11px] text-mexus-muted py-1"
                              >
                                <span className="px-3 py-1 rounded-full bg-mexus-border/50 dark:bg-mexus-darkBorder inline-block">
                                  {msg.body}
                                </span>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col max-w-[80%] ${
                                isManager
                                  ? "ml-auto items-end"
                                  : "mr-auto items-start"
                              }`}
                            >
                              <div
                                className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                                  isManager
                                    ? "bg-mexus-blue text-white rounded-br-xs"
                                    : "bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-white rounded-bl-xs"
                                }`}
                              >
                                {msg.body}
                              </div>
                              <span className="text-[10px] text-mexus-muted mt-1 px-1">
                                {isManager ? "Mexus Support" : "User"} •{" "}
                                {msg.created_at
                                  ? new Date(msg.created_at).toLocaleTimeString(
                                      [],
                                      {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      }
                                    )
                                  : ""}
                              </span>
                            </div>
                          );
                        })
                      )}

                      {isHumanTypingInThread && (
                        <div className="flex justify-end">
                          <div className="rounded-2xl rounded-br-xs px-3.5 py-2 bg-mexus-blue/15 text-mexus-blue text-[11px] font-semibold">
                            {activeAgentLabel} is typing...
                          </div>
                        </div>
                      )}

                      <div ref={chatEndRef} />
                    </div>

                    <form
                      onSubmit={handleSendChatReply}
                      className="p-3.5 border-t border-mexus-border dark:border-mexus-darkBorder flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        disabled={!selectedChatUserId || chatSending}
                        placeholder={
                          selectedChatUserId
                            ? `Reply to ${
                                activeChatUser?.full_name || "user"
                              } as ${activeAgentLabel}...`
                            : "Select a user first..."
                        }
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-xs focus:outline-none focus:border-mexus-blue"
                      />
                      <button
                        type="submit"
                        disabled={
                          !selectedChatUserId ||
                          chatSending ||
                          !chatDraft.trim()
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{chatSending ? "Sending..." : "Send"}</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* FUNDING SETTINGS TAB */}
              {activeTab === "funding" && (
                <div className="max-w-3xl">{renderFundingSettingsPanel()}</div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === "settings" && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                  {renderFundingSettingsPanel()}

                  {/* Global Mexus Bank Settings */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="p-6 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder space-y-5"
                  >
                    <div>
                      <h2 className="text-base font-bold text-mexus-navy dark:text-white">
                        Global Mexus Bank Settings
                      </h2>
                      <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted mt-1">
                        Configure default unverified account limits, platform
                        notices, and maintenance mode.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1.5">
                          Default Max Balance Limit (USD)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={formMaxBalance}
                          onChange={(e) => setFormMaxBalance(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1.5">
                          Default Single Transfer Limit (USD)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={formSingleTransfer}
                          onChange={(e) =>
                            setFormSingleTransfer(e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Platform Announcement Banner (Optional)
                      </label>
                      <input
                        type="text"
                        value={formBanner}
                        onChange={(e) => setFormBanner(e.target.value)}
                        placeholder="e.g., Wire transfers submitted after 6:00 PM CST process next business day."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg text-sm focus:outline-none focus:border-mexus-blue"
                      />
                    </div>

                    <label className="flex items-center justify-between p-3.5 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder cursor-pointer">
                      <div>
                        <p className="text-xs font-bold text-mexus-navy dark:text-white">
                          Maintenance Mode
                        </p>
                        <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                          Flag the banking workspace as undergoing scheduled
                          maintenance.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formMaintenance}
                        onChange={(e) => setFormMaintenance(e.target.checked)}
                        className="h-4 w-4 rounded text-mexus-blue focus:ring-mexus-blue cursor-pointer"
                      />
                    </label>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {actionLoading
                            ? "Saving..."
                            : "Save Platform Settings"}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Create / Backdate Transaction Modal */}
      {createTxModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-2xs flex items-center justify-center p-4"
          onClick={() => setCreateTxModalOpen(false)}
        >
          <form
            onSubmit={handleCreateTransactionSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-mexus-border dark:border-mexus-darkBorder">
              <div>
                <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                  Create / Backdate Transaction
                </h2>
                <p className="text-[11px] text-mexus-muted">
                  Record a deposit or local, internal, or international transfer
                  with a custom timestamp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateTxModalOpen(false)}
                className="p-1.5 rounded-lg text-mexus-muted hover:text-mexus-navy dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[78vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Type</label>
                  <select
                    value={txType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setTxType(nextType);
                      if (nextType === "transfer") {
                        setTxStatus(
                          txTransferSubType === "internal"
                            ? "completed"
                            : "pending"
                        );
                      } else {
                        setTxStatus("completed");
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                  >
                    <option value="deposit">deposit (USDT / BTC)</option>
                    <option value="transfer">transfer (withdrawal)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                  >
                    <option value="pending">pending</option>
                    <option value="completed">completed</option>
                  </select>
                </div>
              </div>

              {txType === "deposit" ? (
                <>
                  <div>
                    <label className="block font-semibold mb-1">
                      Credit To Account (Receiver)
                    </label>
                    <select
                      value={txReceiverId}
                      onChange={(e) => setTxReceiverId(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                    >
                      <option value="">Select user account...</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name || u.email} ({u.account_number || "—"}) —
                          Bal: $
                          {Number(u.account?.balance ?? 0).toLocaleString(
                            "en-US",
                            { minimumFractionDigits: 2 }
                          )}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Crypto Deposit Method
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {activeFundingMethods.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setTxFundingMethodId(m.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                            selectedFundingMethod?.id === m.id
                              ? "bg-mexus-blue text-white border-mexus-blue"
                              : "bg-mexus-background dark:bg-mexus-darkBg border-mexus-border dark:border-mexus-darkBorder text-mexus-text dark:text-white hover:border-mexus-blue"
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>{m.short_label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <label className="block font-semibold mb-1">
                      Transfer Channel
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder">
                      <button
                        type="button"
                        onClick={() => handleTransferSubTypeChange("local")}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                          txTransferSubType === "local"
                            ? "bg-mexus-blue text-white"
                            : "text-mexus-muted hover:text-mexus-navy dark:hover:text-white"
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Local</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleTransferSubTypeChange("internal")
                        }
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                          txTransferSubType === "internal"
                            ? "bg-mexus-blue text-white"
                            : "text-mexus-muted hover:text-mexus-navy dark:hover:text-white"
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5 shrink-0" />
                        <span>Internal</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTransferSubTypeChange("wire")}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                          txTransferSubType === "wire"
                            ? "bg-mexus-blue text-white"
                            : "text-mexus-muted hover:text-mexus-navy dark:hover:text-white"
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>Wire</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Debit From Account (Sender)
                    </label>
                    <select
                      value={txSenderId}
                      onChange={(e) => setTxSenderId(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                    >
                      <option value="">Select user account...</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name || u.email} ({u.account_number || "—"}) —
                          Bal: $
                          {Number(u.account?.balance ?? 0).toLocaleString(
                            "en-US",
                            { minimumFractionDigits: 2 }
                          )}
                        </option>
                      ))}
                    </select>
                  </div>

                  {txTransferSubType === "internal" && (
                    <div>
                      <label className="block font-semibold mb-1">
                        Mexus Recipient Account (Credit To)
                      </label>
                      <select
                        value={txReceiverId}
                        onChange={(e) => setTxReceiverId(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                      >
                        <option value="">Select recipient account...</option>
                        {users
                          .filter((u) => u.id !== txSenderId)
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.full_name || u.email} (
                              {u.account_number || "—"})
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {txTransferSubType === "local" && (
                    <div className="space-y-3">
                      <div className="relative">
                        <label className="block font-semibold mb-1">
                          Bank Name
                        </label>
                        <input
                          type="text"
                          value={bankQuery}
                          onFocus={() => setShowBankSuggestions(true)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBankQuery(val);
                            setSelectedBank(val);
                            setShowBankSuggestions(true);
                          }}
                          placeholder="e.g. Chase, Bank of America, or custom bank"
                          className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                        />
                        {showBankSuggestions &&
                          bankQuery.trim().length >= 3 && (
                            <div className="mt-1 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard shadow-lg max-h-36 overflow-y-auto divide-y divide-mexus-border/60 dark:divide-mexus-darkBorder">
                              {matchingBanks.length > 0 ? (
                                matchingBanks.map((bank) => (
                                  <button
                                    key={bank}
                                    type="button"
                                    onClick={() => {
                                      setSelectedBank(bank);
                                      setBankQuery(bank);
                                      setShowBankSuggestions(false);
                                    }}
                                    className="w-full px-3 py-2 text-left hover:bg-mexus-light/70 dark:hover:bg-mexus-blue/20 cursor-pointer"
                                  >
                                    {bank}
                                  </button>
                                ))
                              ) : (
                                <div className="px-3 py-2 text-mexus-muted">
                                  Using custom bank: &ldquo;{bankQuery.trim()}
                                  &rdquo;
                                </div>
                              )}
                            </div>
                          )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">
                            Recipient Account Number
                          </label>
                          <input
                            type="text"
                            value={beneficiaryAccount}
                            onChange={(e) =>
                              setBeneficiaryAccount(e.target.value)
                            }
                            placeholder="Account number"
                            className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            Recipient Name
                          </label>
                          <input
                            type="text"
                            value={beneficiaryName}
                            onChange={(e) => setBeneficiaryName(e.target.value)}
                            placeholder="Beneficiary name"
                            className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {txTransferSubType === "wire" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">
                            Beneficiary Full Name
                          </label>
                          <input
                            type="text"
                            value={beneficiaryName}
                            onChange={(e) => setBeneficiaryName(e.target.value)}
                            placeholder="Legal name on bank account"
                            className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            Destination Country
                          </label>
                          <select
                            value={destinationCountry}
                            onChange={(e) =>
                              setDestinationCountry(e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                          >
                            {POPULAR_COUNTRIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold mb-1">
                            Receiving Bank Name
                          </label>
                          <input
                            type="text"
                            value={bankQuery}
                            onChange={(e) => {
                              setBankQuery(e.target.value);
                              setSelectedBank(e.target.value);
                            }}
                            placeholder="e.g. JPMorgan Chase, Barclays"
                            className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            SWIFT / BIC Code
                          </label>
                          <input
                            type="text"
                            maxLength={11}
                            value={swiftBic}
                            onChange={(e) =>
                              setSwiftBic(
                                e.target.value.toUpperCase().replace(/\s+/g, "")
                              )
                            }
                            placeholder="e.g. CHASUS33XXX"
                            className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-mono uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">
                          IBAN / Account Number
                        </label>
                        <input
                          type="text"
                          value={beneficiaryAccount}
                          onChange={(e) =>
                            setBeneficiaryAccount(e.target.value)
                          }
                          placeholder="Enter IBAN or international account number"
                          className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="5000.00"
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={txReference}
                    onChange={(e) => setTxReference(e.target.value)}
                    placeholder={
                      txType === "deposit"
                        ? "Auto DEP-..."
                        : txTransferSubType === "internal"
                        ? "Auto MXS-..."
                        : txTransferSubType === "wire"
                        ? "Auto WIR-..."
                        : "Auto LOC-..."
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-mono"
                  />
                </div>
              </div>

              {txType === "transfer" && !withdrawalBalanceCheck.sufficient && (
                <div className="p-3 rounded-xl bg-mexus-danger/15 border border-mexus-danger/40 text-mexus-danger font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{withdrawalBalanceCheck.message}</span>
                </div>
              )}

              {txType === "deposit" && (
                <div>
                  <label className="block font-semibold mb-1">
                    Blockchain Tx Hash (Optional)
                  </label>
                  <input
                    type="text"
                    value={txTxHash}
                    onChange={(e) => setTxTxHash(e.target.value)}
                    placeholder="Paste blockchain TxID"
                    className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">
                  {txType === "transfer"
                    ? "Reason / Note (Defaults to Cash transfer)"
                    : "Description"}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder={
                    txType === "deposit" && selectedFundingMethod
                      ? `Deposit (${selectedFundingMethod.short_label})`
                      : "Cash transfer"
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-mexus-blue" />
                    <span>Backdate Transaction Timestamp</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={txBackdateEnabled}
                    onChange={(e) => setTxBackdateEnabled(e.target.checked)}
                    className="h-4 w-4 rounded text-mexus-blue cursor-pointer"
                  />
                </label>

                {txBackdateEnabled && (
                  <div>
                    <label className="block text-[11px] text-mexus-muted mb-1">
                      Transaction Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={txCreatedAt}
                      onChange={(e) => setTxCreatedAt(e.target.value)}
                      required={txBackdateEnabled}
                      className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-mexus-border dark:border-mexus-darkBorder flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateTxModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  actionLoading ||
                  (txType === "transfer" && !withdrawalBalanceCheck.sufficient)
                }
                className="px-4 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                {actionLoading ? "Saving..." : "Record Transaction"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User / Account Modal */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-2xs flex items-center justify-center p-4"
          onClick={() => setEditingUser(null)}
        >
          <form
            onSubmit={handleSaveUserEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-mexus-border dark:border-mexus-darkBorder">
              <div>
                <h2 className="text-sm font-bold text-mexus-navy dark:text-white">
                  Adjust Account: {editingUser.full_name || "Customer"}
                </h2>
                <p className="text-[11px] text-mexus-muted">
                  Acct: {editingUser.account_number || "—"} •{" "}
                  {editingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg text-mexus-muted hover:text-mexus-navy dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">KYC Status</label>
                  <select
                    value={editKycStatus}
                    onChange={(e) => setEditKycStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                  >
                    <option value="unverified">unverified</option>
                    <option value="pending">pending</option>
                    <option value="verified">verified</option>
                    <option value="rejected">rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Account Balance (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editBalance}
                  onChange={(e) => setEditBalance(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Balance Adjustment Note (Recorded if balance changes)
                </label>
                <input
                  type="text"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Admin balance adjustment"
                  className="w-full px-3.5 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder cursor-pointer">
                <span className="font-semibold">
                  Unlimited Balance &amp; Transfer Limits
                </span>
                <input
                  type="checkbox"
                  checked={editUnlimited}
                  onChange={(e) => setEditUnlimited(e.target.checked)}
                  className="h-4 w-4 rounded text-mexus-blue cursor-pointer"
                />
              </label>

              {!editUnlimited && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">
                      Max Balance Limit ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editMaxBalance}
                      onChange={(e) => setEditMaxBalance(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Single Transfer Limit ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editSingleTransfer}
                      onChange={(e) => setEditSingleTransfer(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-background dark:bg-mexus-darkBg"
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between p-3 rounded-xl bg-mexus-danger/10 border border-mexus-danger/30 cursor-pointer">
                <div>
                  <p className="font-bold text-mexus-danger">
                    Block Outgoing Transfers
                  </p>
                  <p className="text-[11px] text-mexus-muted">
                    Triggers the temporary suspicious-activity ban in
                    execute-transfer.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={editTransferBlocked}
                  onChange={(e) => setEditTransferBlocked(e.target.checked)}
                  className="h-4 w-4 rounded text-mexus-danger cursor-pointer"
                />
              </label>
            </div>

            <div className="px-5 py-3.5 border-t border-mexus-border dark:border-mexus-darkBorder flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl border border-mexus-border dark:border-mexus-darkBorder font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-mexus-blue hover:bg-mexus-navy text-white font-semibold cursor-pointer"
              >
                {actionLoading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
