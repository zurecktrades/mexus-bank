import React, { useEffect, useRef, useState } from "react";
import { Send, CheckCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";

const MANAGER_NAME = "AI Assistant";
const MANAGER_ROLE = "Mexus Support AI";
const HUMAN_SUPPORT_NAME = "Mexus Support";
const HUMAN_SUPPORT_ROLE = "Mexus Support Agent";

const EMAIL_REQUEST_RESPONSE =
  "Thanks for reaching out! Please submit your email address so I can assist you further.";

const TRANSFER_RESPONSE =
  "Please hold while I transfer you to a human agent. Response time may vary depending on the volume of requests.";

const EMAIL_PROVIDERS = [
  "@gmail",
  "@yahoo",
  "@email",
  "@outlook",
  "@hotmail",
  "@icloud",
  "@proton",
];

function containsEmailAddress(text) {
  const value = String(text || "").trim().toLowerCase();
  if (!value) return false;

  const hasStandardEmail =
    /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(value);
  if (hasStandardEmail) return true;

  return EMAIL_PROVIDERS.some((provider) => value.includes(provider));
}

function isAutomatedAiMessage(body = "") {
  const text = String(body || "");
  return (
    text.startsWith("Hi ") ||
    text === EMAIL_REQUEST_RESPONSE ||
    text === TRANSFER_RESPONSE ||
    text.startsWith("Please include a valid email address")
  );
}

export default function SupportPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [managerTyping, setManagerTyping] = useState(false);
  const [activeResponderName, setActiveResponderName] = useState(MANAGER_NAME);
  const [activeResponderRole, setActiveResponderRole] = useState(MANAGER_ROLE);

  // Flow stages: 'greeting' -> 'awaiting_email' -> 'completed'
  const [flowStage, setFlowStage] = useState("greeting");

  const bottomRef = useRef(null);
  const replyTimerRef = useRef(null);

  const firstName =
    profile?.legal_first_name ||
    profile?.full_name?.split(" ")[0] ||
    "there";

  const appendMessage = (msg) => {
    if (
      msg?.sender_role === "manager" &&
      !isAutomatedAiMessage(msg?.body)
    ) {
      setActiveResponderName(HUMAN_SUPPORT_NAME);
      setActiveResponderRole(HUMAN_SUPPORT_ROLE);
    }

    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  };

  // Derive stage and active support label from existing messages
  useEffect(() => {
    const hasHumanReply = messages.some(
      (m) => m.sender_role === "manager" && !isAutomatedAiMessage(m.body)
    );
    if (hasHumanReply) {
      setActiveResponderName(HUMAN_SUPPORT_NAME);
      setActiveResponderRole(HUMAN_SUPPORT_ROLE);
    }

    const hasTransferred = messages.some(
      (m) =>
        m.sender_role === "manager" &&
        String(m.body || "").startsWith("Please hold while I transfer you")
    );
    if (hasTransferred) {
      setFlowStage("completed");
      return;
    }

    const hasRequestedEmail = messages.some(
      (m) =>
        m.sender_role === "manager" &&
        String(m.body || "").includes("submit your email address")
    );
    if (hasRequestedEmail) {
      setFlowStage("awaiting_email");
      return;
    }

    setFlowStage("greeting");
  }, [messages]);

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

    if (!user?.id) {
      return () => {
        active = false;
      };
    }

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
      .on("broadcast", { event: "agent_typing" }, (payload) => {
        const data = payload?.payload;
        if (!data) return;
        const label = data.senderName || HUMAN_SUPPORT_NAME;
        if (data.isTyping) {
          setActiveResponderName(label);
          setActiveResponderRole(
            label === "System" ? "System Notice" : HUMAN_SUPPORT_ROLE
          );
          setManagerTyping(true);
        } else {
          setManagerTyping(false);
        }
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id, firstName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, managerTyping]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  const sendBotReply = async (replyBody) => {
    if (user?.id) {
      const { data: insertedMgr } = await supabase
        .from("support_messages")
        .insert({
          user_id: user.id,
          sender_role: "manager",
          body: replyBody,
        })
        .select()
        .single();

      if (insertedMgr) {
        appendMessage(insertedMgr);
        return;
      }
    }

    appendMessage({
      id: `local-m-${Date.now()}`,
      sender_role: "manager",
      body: replyBody,
      created_at: new Date().toISOString(),
    });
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

    // Once completed, AI sends nothing on subsequent messages
    if (flowStage === "completed") {
      return;
    }

    let botReply = null;
    if (flowStage === "greeting") {
      botReply = EMAIL_REQUEST_RESPONSE;
      setFlowStage("awaiting_email");
    } else if (flowStage === "awaiting_email") {
      if (containsEmailAddress(text)) {
        botReply = TRANSFER_RESPONSE;
        setFlowStage("completed");
      } else {
        botReply =
          "Please include a valid email address (for example, name@gmail.com or name@yahoo.com) so I can transfer you.";
      }
    }

    if (!botReply) return;

    setManagerTyping(true);
    replyTimerRef.current = setTimeout(async () => {
      await sendBotReply(botReply);
      setManagerTyping(false);
    }, 900);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Live Chat Support
          </h1>
        </div>
      </div>

      {/* Manager Header Strip */}
      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 rounded-2xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center font-bold text-sm">
            {activeResponderName === HUMAN_SUPPORT_NAME ? "MS" : "AI"}
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-mexus-success ring-2 ring-mexus-white dark:ring-mexus-darkCard" />
          </div>
          <div>
            <p className="text-sm font-bold text-mexus-navy dark:text-white">
              {activeResponderName}
            </p>
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              {activeResponderRole} • Online
            </p>
          </div>
        </div>
      </div>

      {/* Live Chat Window */}
      <div className="rounded-xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder overflow-hidden flex flex-col h-[460px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => {
            const isUser = msg.sender_role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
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
                {activeResponderName} is typing...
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
            placeholder={`Message ${activeResponderName}...`}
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
    </div>
  );
}