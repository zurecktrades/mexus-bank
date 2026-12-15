import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Phone,
  X,
  Headphones,
  Copy,
  Check,
} from "lucide-react";

const SUPPORT_PHONE = "+1 (800) 555-0194";
const SUPPORT_EMAIL = "support@mexusbank.com";

export default function FloatingSupportWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [activePanel, setActivePanel] = useState("menu"); // 'menu' | 'contact'
  const [copiedField, setCopiedField] = useState("");

  // Hide the floating widget on /support
  if (location.pathname === "/support" || location.pathname.startsWith("/support/")) {
    return null;
  }

  const copyValue = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => setCopiedField(""), 1800);
    } catch {
      setCopiedField("");
    }
  };

  const handleOpenLiveChat = () => {
    setOpen(false);
    setActivePanel("menu");
    navigate("/support");
  };

  return (
    <div
      className={`fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2.5 transition-opacity duration-200 ${
        open ? "opacity-100" : "opacity-75 hover:opacity-100 focus-within:opacity-100"
      }`}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Support options"
          className="w-72 rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Headphones className="w-4 h-4 text-mexus-blue" />
              <span className="text-xs font-bold text-mexus-navy dark:text-white">
                Mexus Support
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setActivePanel("menu");
              }}
              aria-label="Close support widget"
              className="p-1 rounded-lg text-mexus-muted hover:text-mexus-text dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activePanel === "menu" ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleOpenLiveChat}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue text-left transition cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-mexus-blue/12 text-mexus-blue flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-mexus-navy dark:text-white">
                    Live Chat
                  </p>
                  <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                    Chat with an account manager
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActivePanel("contact")}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder hover:border-mexus-blue text-left transition cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-mexus-success/12 text-mexus-success flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-mexus-navy dark:text-white">
                    Call / Mail
                  </p>
                  <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
                    View phone line &amp; support email
                  </p>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => setActivePanel("menu")}
                className="text-[11px] font-semibold text-mexus-blue hover:underline cursor-pointer"
              >
                ← Back to options
              </button>

              <div className="p-3 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-mexus-muted dark:text-mexus-darkMuted">
                  Call Number
                </p>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`tel:${SUPPORT_PHONE.replace(/[^\d+]/g, "")}`}
                    className="font-mono font-bold text-mexus-navy dark:text-white hover:underline"
                  >
                    {SUPPORT_PHONE}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyValue("phone", SUPPORT_PHONE)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-[10px] font-semibold cursor-pointer"
                  >
                    {copiedField === "phone" ? (
                      <>
                        <Check className="w-3 h-3 text-mexus-success" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-mexus-background dark:bg-mexus-darkBg border border-mexus-border dark:border-mexus-darkBorder space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-mexus-muted dark:text-mexus-darkMuted">
                  Support Email
                </p>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-medium text-mexus-blue hover:underline truncate"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyValue("email", SUPPORT_EMAIL)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder text-[10px] font-semibold shrink-0 cursor-pointer"
                  >
                    {copiedField === "email" ? (
                      <>
                        <Check className="w-3 h-3 text-mexus-success" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          if (open) setActivePanel("menu");
        }}
        aria-label="Open support widget"
        className="w-13 h-13 rounded-full bg-mexus-blue hover:bg-mexus-navy text-white shadow-lg flex items-center justify-center transition cursor-pointer"
      >
        {open ? (
          <X className="w-5 h-5" />
        ) : (
          <Headphones className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}