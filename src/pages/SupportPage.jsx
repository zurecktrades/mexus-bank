import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  MessageSquare,
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Send,
  Headphones,
  CheckCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";

const MANAGER_NAME = "Chioma Okafor";
const MANAGER_ROLE = "Account Manager • Mexus Support";

function buildManagerReply(userText, kycStatus) {
  const lower = userText.toLowerCase();
  if (lower.includes("kyc") || lower.includes("limit") || lower.includes("verify")) {
    return `Your current KYC status is "${kycStatus}". Once your ID document and selfie are approved, your balance and transfer caps upgrade to Unlimited.`;
  }
  if (lower.includes("transfer") || lower.includes("send") || lower.includes("card")) {
    return "I see your message. Transfers and card controls sync directly with your account balance—share your transaction reference if you need a status check.";
  }
  if (lower.includes("passkey") || lower.includes("login")) {
    return "You can register or manage your device passkey anytime under Profile & Settings.";
  }
  return "Thanks for reaching out! I'm reviewing your account details now and will help you get this resolved right away.";
}

export default function SupportPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const [section, setSection] = useState("chat"); // 'chat' | 'call'
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [managerTyping, setManagerTyping] = useState(false);

  // Voice call state
  const [callStatus, setCallStatus] = useState("idle"); // 'idle' | 'connecting' | 'connected'
  const [muted, setMuted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const bottomRef = useRef(null);
  const replyTimerRef = useRef(null);

  const kycStatus = profile?.kyc_status || "unverified";
  const firstName =
    profile?.legal_first_name ||
    profile?.full_name?.split(" ")[0] ||
    "there";

  const appendMessage = (msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };

  // Load initial messages + subscribe to Supabase Realtime
  useEffect(() => {
    let active = true;

    const welcomeMsg = {
      id: "welcome-manager",
      sender_role: "manager",
      body: `Hi ${firstName}, I'm ${MANAGER_NAME} (${MANAGER_ROLE}). How can I assist you today?`,
      created_at: new Date().toISOString(),
    };

    async function loadMessages() {
      if (!user?.id) {
        if (active) setMessages([welcomeMsg]);
        return;
      }

      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (!active) return;

      if (error || !Array.isArray(data) || data.length === 0) {
        setMessages([welcomeMsg]);
      } else {
        setMessages(data);
      }
    }

    loadMessages();

    if (!user?.id) return () => {
      active = false;
    };

    const channel = supabase
      .channel(`support-room-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload?.new) {
            appendMessage(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id, firstName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, managerTyping]);

  // Call timer
  useEffect(() => {
    if (callStatus !== "connected") return;
    const interval = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callStatus]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  const formatDuration = (totalSec) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setDraft("");
    setSending(true);

    const optimisticUserMsg = {
      id: `local-u-${Date.now()}`,
      sender_role: "user",
      body: text,
      created_at: new Date().toISOString(),
    };
    appendMessage(optimisticUserMsg);

    if (user?.id) {
      const { data: insertedUser } = await supabase
        .from("support_messages")
        .insert({
          user_id: user.id,
          sender_role: "user",
          body: text,
        })
        .select()
        .single();

      if (insertedUser) {
        setMessages((prev) =>
          prev.map((m) => (m.id === optimisticUserMsg.id ? insertedUser : m))
        );
      }
    }

    setSending(false);
    setManagerTyping(true);

    const replyText = buildManagerReply(text, kycStatus);
    replyTimerRef.current = setTimeout(async () => {
      if (user?.id) {
        const { data: insertedMgr } = await supabase
          .from("support_messages")
          .insert({
            user_id: user.id,
            sender_role: "manager",
            body: replyText,
          })
          .select()
          .single();

        if (insertedMgr) {
          appendMessage(insertedMgr);
        } else {
          appendMessage({
            id: `local-m-${Date.now()}`,
            sender_role: "manager",
            body: replyText,
            created_at: new Date().toISOString(),
          });
        }
      } else {
        appendMessage({
          id: `local-m-${Date.now()}`,
          sender_role: "manager",
          body: replyText,
          created_at: new Date().toISOString(),
        });
      }
      setManagerTyping(false);
    }, 1100);
  };

  const startCall = () => {
    setCallSeconds(0);
    setMuted(false);
    setCallStatus("connecting");
    toast.info(`Connecting call to ${MANAGER_NAME}...`);
    setTimeout(() => {
      setCallStatus("connected");
    }, 1200);
  };

  const endCall = () => {
    setCallStatus("idle");
    setMuted(false);
    toast.info("Call ended.");
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mexus-blue">
            CONCIERGE &amp; DESK
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Support &amp; Manager Desk
          </h1>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder">
          <button
            type="button"
            onClick={() => setSection("chat")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              section === "chat"
                ? "bg-mexus-blue text-white"
                : "text-mexus-muted dark:text-mexus-darkMuted"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Live Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setSection("call")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              section === "call"
                ? "bg-mexus-blue text-white"
                : "text-mexus-muted dark:text-mexus-darkMuted"
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call Manager</span>
          </button>
        </div>
      </div>

      {/* Manager Header Strip */}
      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 rounded-2xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center font-bold text-sm">
            CO
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-mexus-success ring-2 ring-mexus-white dark:ring-mexus-darkCard" />
          </div>
          <div>
            <p className="text-sm font-bold text-mexus-navy dark:text-white">
              {MANAGER_NAME}
            </p>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              {MANAGER_ROLE} • Online
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setSection("call");
            if (callStatus === "idle") startCall();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-mexus-light dark:bg-mexus-blue/20 text-mexus-blue hover:bg-mexus-blue hover:text-white text-xs font-semibold transition cursor-pointer"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Voice Call</span>
        </button>
      </div>

      {section === "chat" ? (
        <div className="rounded-3xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder overflow-hidden flex flex-col h-[460px]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.sender_role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? "bg-mexus-blue text-white rounded-br-sm"
                        : "bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText border border-mexus-border dark:border-mexus-darkBorder rounded-bl-sm"
                    }`}
                  >
                    <p>{msg.body}</p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        isUser
                          ? "text-blue-100"
                          : "text-mexus-muted dark:text-mexus-darkMuted"
                      }`}
                    >
                      <span>
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                      {isUser && <CheckCheck className="w-3 h-3" />}
                    </div>
                  </div>
                </div>
              );
            })}

            {managerTyping && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2 bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                  {MANAGER_NAME} is typing...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-mexus-border dark:border-mexus-darkBorder bg-mexus-background/50 dark:bg-mexus-darkBg/40 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message ${MANAGER_NAME}...`}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-mexus-border dark:border-mexus-darkBorder bg-mexus-white dark:bg-mexus-darkCard text-xs focus:outline-none focus:border-mexus-blue"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-mexus-blue hover:bg-mexus-navy disabled:opacity-50 text-white transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-3xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center mx-auto">
            <Headphones className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-mexus-navy dark:text-white">
              {callStatus === "idle"
                ? `Call ${MANAGER_NAME}`
                : callStatus === "connecting"
                ? "Connecting call..."
                : `Connected • ${formatDuration(callSeconds)}`}
            </h2>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted max-w-sm mx-auto">
              {callStatus === "idle"
                ? "Start a direct voice line with your assigned Mexus account manager for transfers, cards, or KYC help."
                : muted
                ? "Your microphone is muted."
                : "Audio line active with your Mexus account manager."}
            </p>
          </div>

          {callStatus === "idle" ? (
            <button
              type="button"
              onClick={startCall}
              className="inline-flex items-center gap-2 bg-mexus-success hover:opacity-95 text-white font-semibold px-6 py-3 rounded-2xl text-sm transition cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>Start Call</span>
            </button>
          ) : (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-semibold border transition cursor-pointer ${
                  muted
                    ? "bg-mexus-warning/15 border-mexus-warning text-mexus-warning"
                    : "bg-mexus-background dark:bg-mexus-darkBg border-mexus-border dark:border-mexus-darkBorder"
                }`}
              >
                {muted ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>Unmute</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>Mute</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={endCall}
                className="inline-flex items-center gap-2 bg-mexus-danger hover:opacity-95 text-white font-semibold px-5 py-3 rounded-2xl text-xs transition cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End Call</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}