import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Sun,
  Moon,
  ShieldCheck,
  Landmark,
  Banknote,
  Fingerprint,
  Wifi,
  LockKeyhole,
  Wallet,
  CreditCard,
  Globe2,
  Check,
  Sparkles,
  Headphones,
  ChevronDown,
} from "lucide-react";
import BrandLogo from "../components/brand/BrandLogo";
import { useThemeStore } from "../store/useThemeStore";
import { useAuthStore } from "../store/useAuthStore";

const OFFERINGS = [
  {
    icon: Landmark,
    title: "Mexus Bank Banking",
    description:
      "With our commitment to financial privacy, we aim to provide flexible and premium banking services tailored to your everyday needs.",
    badgeClass: "bg-[#248A53] text-white",
  },
  {
    icon: Globe2,
    title: "Fully Encrypted",
    description:
      "Send local transfers and international wire transfers from anywhere in the world with the convenience of your mobile devices.",
    badgeClass: "bg-[#E6B245] text-white",
  },
  {
    icon: Banknote,
    title: "Credit Advance",
    description:
      "Credit and limit upgrades are always accessible and extended to verified customers who meet our tier requirements.",
    badgeClass: "bg-[#248A53] text-white",
  },
  {
    icon: ShieldCheck,
    title: "Safe and Secure",
    description:
      "All online banking transactions are highly encrypted and secure on independent cloud servers for complete protection.",
    badgeClass: "bg-[#E6B245] text-white",
  },
];

const BENEFITS = [
  "A clear view of your account activity",
  "Convenient local and international transfers",
  "Simple card and account management",
  "A banking experience that works across devices",
];

const FAQS = [
  {
    question: "What are the default transaction and balance limits?",
    answer:
      "Accounts start with a $50,000 single-transfer limit and a $500,000 maximum balance limit prior to full verification.",
  },
  {
    question: "What types of transfers can I make?",
    answer:
      "You can send Internal Transfers between accounts on the platform, Local Transfers to domestic bank accounts, and International Wire Transfers using a beneficiary's name, IBAN/account number, SWIFT/BIC code, bank name, and destination country.",
  },
  {
    question: "How do I unlock unlimited transfer and balance limits?",
    answer:
      "Completing and getting your KYC verification approved removes the caps on your account.",
  },
  {
    question: "How do I reach support?",
    answer:
      "You can open Live Chat from the menu or the floating headset support widget",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const reveal = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function LandingPage() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const [openIndex, setOpenIndex] = useState(0);

  const primaryCtaTo = user ? "/dashboard" : "/auth";

  return (
    <div className="min-h-screen overflow-x-hidden bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText transition-colors duration-300">
      {/* Subtle Mexus Ambient Accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-mexus-blue/15 dark:bg-mexus-blue/15 blur-3xl" />
        <div className="absolute top-1/3 -left-20 h-64 w-64 rounded-full bg-mexus-navy/10 dark:bg-mexus-blue/10 blur-3xl" />
      </div>

      {/* Top Navigation (Always Light / White Bar) */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-mexus-border text-mexus-navy shadow-2xs"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link to="/" className="inline-flex items-center focus:outline-none">
            <BrandLogo className="h-8 w-auto object-contain" alt="Mexus Bank" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-mexus-muted">
            <a href="#offerings" className="hover:text-mexus-navy transition">
              What we offer
            </a>
            <a href="#how-it-works" className="hover:text-mexus-navy transition">
              How it works
            </a>
            <a href="#security" className="hover:text-mexus-navy transition">
              Security
            </a>
            <a href="#faq" className="hover:text-mexus-navy transition">
              FAQ
            </a>
            <Link to="/auth" className="hover:text-mexus-navy transition">
              Open Account
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="p-2.5 rounded-full border border-mexus-border bg-mexus-background hover:border-mexus-blue text-mexus-navy transition cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4 text-mexus-navy" />
              ) : (
                <Sun className="w-4 h-4 text-mexus-warning" />
              )}
            </button>

            <Link
              to={primaryCtaTo}
              className="px-4 py-2 rounded-full border border-mexus-border bg-white hover:bg-mexus-blue hover:text-white hover:border-mexus-blue text-mexus-navy text-xs font-semibold transition"
            >
              {user ? "Dashboard" : "Sign In"}
            </Link>
          </div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 pt-6 pb-16 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column: Copy & Action */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-6 space-y-5"
          >
            <motion.p
              variants={itemVariants}
              className="text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue"
            >
              MEXUS BANKING
            </motion.p>

            <motion.h1
              variants={itemVariants}
              className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.08] text-mexus-navy dark:text-white"
            >
              Smarter clarity for everyday money
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="max-w-md text-sm sm:text-base text-mexus-muted dark:text-mexus-darkMuted leading-relaxed"
            >
              Manage your balance, send local and international transfers, track
              clear tier limits, and sign in effortlessly with passkeys in one
              focused banking workspace.
            </motion.p>

            {/* Underlined CTA + Circular Arrow Button */}
            <motion.div
              variants={itemVariants}
              className="pt-3 flex items-center gap-4"
            >
              <Link
                to={primaryCtaTo}
                className="group inline-flex items-center gap-4 focus:outline-none"
              >
                <span className="text-sm sm:text-base font-semibold pb-1 border-b-2 border-mexus-navy dark:border-white group-hover:border-mexus-blue transition-colors">
                  {user ? "Go to dashboard" : "Get started"}
                </span>

                <motion.span
                  whileHover={{ scale: 1.07, x: 3 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-mexus-blue hover:bg-mexus-navy text-white shadow-lg transition-colors"
                >
                  <ArrowRight className="w-5 h-5" />
                </motion.span>
              </Link>
            </motion.div>
          </motion.div>

          {/* Right Column: Tilted Glass Card + Mexus Accent Orb */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative flex items-center justify-center py-6"
          >
            {/* Accent Circle Behind Card */}
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="hidden sm:block absolute -bottom-2 right-6 h-44 w-44 rounded-full bg-mexus-blue/25 dark:bg-mexus-blue/30"
            />

            {/* Floating Glass Card */}
            <motion.div
              animate={{ y: [0, -8, 0], rotate: [-7, -5.5, -7] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
              whileHover={{ rotate: -2, scale: 1.02 }}
              className="relative w-full max-w-md rounded-3xl border border-mexus-border/80 dark:border-white/15 bg-gradient-to-br from-mexus-white/90 via-mexus-blue/15 to-mexus-navy/25 dark:from-mexus-darkCard/90 dark:via-mexus-blue/25 dark:to-mexus-navy/60 backdrop-blur-xl p-6 sm:p-7 shadow-2xl text-mexus-navy dark:text-white"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-6 rounded-full bg-mexus-navy dark:bg-white inline-block" />
                  <span className="h-6 w-6 -ml-3 rounded-full bg-mexus-blue/85 inline-block" />
                </div>
                <Wifi className="w-5 h-5 rotate-90 opacity-75" />
              </div>

              <div className="mt-8">
                <p className="text-[11px] uppercase tracking-wider opacity-70">
                  Mexus Virtual Card
                </p>
                <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tracking-widest">
                  5337 •••• •••• 3294
                </p>
              </div>

              <div className="mt-7 flex items-end justify-between text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-65">
                    Account Holder
                  </p>
                  <p className="font-semibold mt-0.5">Revena Marie</p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider opacity-65">
                    Mexus
                  </p>
                  <p className="font-mono font-semibold mt-0.5 inline-flex items-center gap-1">
                    <Fingerprint className="w-3.5 h-3.5 text-mexus-blue dark:text-sky-300" />
                    Secured Service
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Lower Section: "What do we offer?" */}
        <section id="offerings" className="mt-16 sm:mt-20 pt-4">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
            className="text-center mb-10"
          >
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-mexus-navy dark:text-white">
              What do we offer?
            </h2>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {OFFERINGS.map(({ icon: Icon, title, description, badgeClass }) => (
              <motion.div
                key={title}
                variants={itemVariants}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                className="flex flex-col items-start rounded-2xl p-6 bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder shadow-sm"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${badgeClass}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-6 text-lg font-bold leading-snug text-mexus-navy dark:text-white">
                  {title}
                </h3>
                <p className="mt-3 text-xs text-mexus-muted dark:text-mexus-darkMuted leading-relaxed">
                  {description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </section>
      </main>

      {/* Feature Strip */}
      <section className="relative z-10 border-y border-mexus-border/70 bg-white/65 py-7 dark:border-mexus-darkBorder/70 dark:bg-mexus-darkCard/45">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 md:grid-cols-4">
          {[
            [LockKeyhole, "Account protection"],
            [Wallet, "Money management"],
            [CreditCard, "Card convenience"],
            [Globe2, "Local & international transfers"],
          ].map(([Icon, label]) => (
            <div
              key={label}
              className="flex items-center justify-center gap-2.5 text-center"
            >
              <Icon size={17} className="shrink-0 text-mexus-blue" />
              <span className="text-[11px] font-semibold text-mexus-muted dark:text-mexus-darkMuted sm:text-xs">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="relative z-10 scroll-mt-24 bg-white py-20 dark:bg-mexus-darkCard/45"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
          <div>
            <motion.div
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="mb-8 max-w-xl"
            >
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue">
                Simple by design
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-mexus-navy dark:text-white sm:text-4xl">
                Banking that fits into your day.
              </h2>
              <p className="mt-3 text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted sm:text-base">
                Your everyday financial tasks should feel clear and manageable.
                Mexus brings the essentials together in one place.
              </p>
            </motion.div>

            <div className="space-y-4">
              {BENEFITS.map((benefit, index) => (
                <motion.div
                  key={benefit}
                  variants={reveal}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ delay: index * 0.06 }}
                  className="flex items-center gap-3"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <Check size={15} strokeWidth={2.5} />
                  </span>
                  <p className="text-sm font-medium text-mexus-text dark:text-mexus-darkText">
                    {benefit}
                  </p>
                </motion.div>
              ))}
            </div>

            <Link
              to={primaryCtaTo}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-mexus-blue px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-mexus-navy"
            >
              {user ? "Go to your dashboard" : "Get started with Mexus"}
              <ArrowRight size={16} />
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="relative"
          >
            <div className="absolute -inset-5 rounded-[2.5rem] bg-mexus-blue/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-mexus-navy to-[#1264E8] p-7 text-white shadow-2xl shadow-mexus-navy/20 sm:p-9">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-100/70">
                    Your account overview
                  </p>
                  <p className="mt-1.5 text-xl font-bold">All in one place.</p>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10">
                  <Wallet size={21} />
                </div>
              </div>

              <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                <p className="text-[10px] uppercase tracking-[0.18em] text-blue-100/70">
                  Account balance
                </p>
                <p className="mt-2 text-3xl font-bold">$8,420.50</p>
                <div className="mt-4 flex items-center gap-2 text-xs text-blue-100/80">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  Account overview preview
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <ArrowDownLeft size={18} className="text-emerald-200" />
                  <p className="mt-3 text-[10px] text-blue-100/70">
                    Money received
                  </p>
                  <p className="mt-1 text-sm font-bold">$2,150.00</p>
                </div>
                <div className="rounded-2xl border border-mexus-border/15 bg-white/10 p-4">
                  <ArrowUpRight size={18} className="text-rose-200" />
                  <p className="mt-3 text-[10px] text-blue-100/70">
                    Money sent
                  </p>
                  <p className="mt-1 text-sm font-bold">$860.00</p>
                </div>
              </div>

              <p className="mt-5 text-[10px] leading-5 text-blue-100/60">
                Illustrative interface preview. Figures shown are examples only.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Security Section */}
      <section
        id="security"
        className="relative z-10 scroll-mt-24 mx-auto max-w-6xl px-5 py-20"
      >
        <div className="overflow-hidden rounded-[2rem] border border-mexus-blue/15 bg-gradient-to-br from-mexus-light via-white to-sky-50 p-7 dark:border-mexus-blue/20 dark:from-mexus-blue/15 dark:via-mexus-darkCard dark:to-mexus-darkBg sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue">
                Your confidence matters
              </p>
              <h2 className="max-w-xl text-3xl font-bold tracking-tight text-mexus-navy dark:text-white sm:text-4xl">
                A thoughtful approach to account security.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted sm:text-base">
                Banking should feel convenient without losing sight of what
                matters. Mexus is designed with account protection and
                responsible access in mind.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-mexus-blue/15 bg-white/80 px-4 py-2 text-xs font-semibold text-mexus-navy dark:border-white/10 dark:bg-white/5 dark:text-white">
                  <Fingerprint size={15} className="text-mexus-blue" />
                  Secure sign-in experience
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-mexus-blue/15 bg-white/80 px-4 py-2 text-xs font-semibold text-mexus-navy dark:border-white/10 dark:bg-white/5 dark:text-white">
                  <LockKeyhole size={15} className="text-mexus-blue" />
                  Protected account access
                </span>
              </div>
            </div>

            <div className="relative mx-auto grid h-56 w-56 place-items-center sm:h-64 sm:w-64">
              <div className="absolute inset-0 rounded-full border border-mexus-blue/15" />
              <div className="absolute inset-5 rounded-full border border-mexus-blue/20" />
              <div className="absolute inset-10 rounded-full bg-mexus-blue/10" />
              <motion.div
                animate={{ scale: [1, 1.06, 1], rotate: [0, 4, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="relative grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br from-mexus-blue to-mexus-navy text-white shadow-2xl shadow-mexus-blue/30 sm:h-32 sm:w-32"
              >
                <ShieldCheck size={52} strokeWidth={1.5} />
              </motion.div>
              <span className="absolute right-4 top-7 grid h-10 w-10 place-items-center rounded-xl border border-white bg-white text-mexus-blue shadow-lg dark:border-mexus-darkBorder dark:bg-mexus-darkCard">
                <Fingerprint size={19} />
              </span>
              <span className="absolute bottom-7 left-2 grid h-10 w-10 place-items-center rounded-xl border border-white bg-white text-emerald-600 shadow-lg dark:border-mexus-darkBorder dark:bg-mexus-darkCard">
                <LockKeyhole size={18} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="relative z-10 scroll-mt-24 mx-auto max-w-6xl px-5 pb-20"
      >
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="max-w-2xl mb-8"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue">
            FREQUENTLY ASKED QUESTIONS
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-mexus-navy dark:text-white sm:text-4xl">
            Answers to common questions
          </h2>
        </motion.div>

        <div className="space-y-3">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={item.question}
                className="rounded-2xl bg-mexus-white dark:bg-mexus-darkCard border border-mexus-border dark:border-mexus-darkBorder overflow-hidden shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-mexus-background/60 dark:hover:bg-mexus-darkBg/50 cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-mexus-navy dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-mexus-muted dark:text-mexus-darkMuted transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-mexus-blue" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-xs sm:text-sm leading-relaxed text-mexus-muted dark:text-mexus-darkMuted border-t border-mexus-border/60 dark:border-mexus-darkBorder">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-[2rem] bg-mexus-navy px-7 py-14 text-center text-white shadow-2xl shadow-mexus-navy/15 sm:px-12 sm:py-16"
        >
          <div className="absolute -left-20 -top-32 h-72 w-72 rounded-full bg-mexus-blue/40 blur-3xl" />
          <div className="absolute -bottom-40 -right-10 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <span className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-white/10">
              <Sparkles size={22} />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-200">
              Make room for better banking
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Your next banking experience starts here.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-blue-100/75 sm:text-base">
              Take the next step toward a simpler way to manage your everyday
              money.
            </p>
            <Link
              to={primaryCtaTo}
              className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-bold text-mexus-navy shadow-lg transition hover:-translate-y-1 hover:bg-blue-50"
            >
              {user ? "Visit your dashboard" : "Get started"}
              <ArrowRight size={17} />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-mexus-border bg-white dark:border-mexus-darkBorder dark:bg-mexus-darkCard">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link
                to="/"
                className="inline-flex items-center rounded-xl px-2 py-1 dark:bg-white/95"
              >
                <BrandLogo
                  className="h-8 w-auto object-contain"
                  alt="Mexus Bank"
                />
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted">
                A clearer, more convenient way to stay connected to your everyday
                finances.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Explore
              </h3>
              <div className="mt-4 flex flex-col gap-3">
                <a
                  href="#offerings"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  What we offer
                </a>
                <a
                  href="#how-it-works"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  How it works
                </a>
                <a
                  href="#security"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  Security
                </a>
                <a
                  href="#faq"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  FAQ
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Account
              </h3>
              <div className="mt-4 flex flex-col gap-3">
                <Link
                  to="/auth"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  Open an account
                </Link>
                <Link
                  to="/auth"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  Sign in
                </Link>
                <Link
                  to="/dashboard"
                  className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted"
                >
                  Dashboard
                </Link>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Support
              </h3>
              <div className="mt-4 flex items-center gap-2 text-sm text-mexus-muted dark:text-mexus-darkMuted">
                <Headphones size={16} className="text-mexus-blue" />
                Here to help
              </div>
              <p className="mt-2 text-xs leading-6 text-mexus-muted dark:text-mexus-darkMuted">
                Contact details can be added here when your support channel is
                ready.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-4 border-t border-mexus-border pt-6 dark:border-mexus-darkBorder sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-mexus-muted dark:text-mexus-darkMuted">
              © {new Date().getFullYear()} Mexus Bank. All rights reserved.
            </p>
            <p className="text-[11px] text-mexus-muted dark:text-mexus-darkMuted">
              Banking experience preview.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
