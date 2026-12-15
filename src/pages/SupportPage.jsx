import React, { useEffect, useRef, useState } from "react";
import { Send, CheckCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../store/useAuthStore";

const MANAGER_NAME = "AI Assistant";
const MANAGER_ROLE = "Mexus Support AI";

const AI_PRE_RESPONSE =
  "Thanks for reaching out! Please wait while I transfer you to a human agent.\nResponse time may vary depending on the volume of requests. In the meantime, please provide any relevant details about your issue so we can assist you more efficiently.";

export default function SupportPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [managerTyping, setManagerTyping] = useState(false);

  const bottomRef = useRef(null);
  const replyTimerRef = useRef(null);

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

    replyTimerRef.current = setTimeout(async () => {
      if (user?.id) {
        const { data: insertedMgr } = await supabase
          .from("support_messages")
          .insert({
            user_id: user.id,
            sender_role: "manager",
            body: AI_PRE_RESPONSE,
          })
          .select()
          .single();

        if (insertedMgr) {
          appendMessage(insertedMgr);
        } else {
          appendMessage({
            id: `local-m-${Date.now()}`,
            sender_role: "manager",
            body: AI_PRE_RESPONSE,
            created_at: new Date().toISOString(),
          });
        }
      } else {
        appendMessage({
          id: `local-m-${Date.now()}`,
          sender_role: "manager",
          body: AI_PRE_RESPONSE,
          created_at: new Date().toISOString(),
        });
      }
      setManagerTyping(false);
    }, 1100);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-mexus-blue">
            CONCIERGE &amp; DESK
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-mexus-navy dark:text-white mt-0.5">
            Live Chat Support
          </h1>
        </div>
      </div>

      {/* Manager Header Strip */}
      <div className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-11 h-11 rounded-2xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center font-bold text-sm">
            AI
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
    </div>
  );
}