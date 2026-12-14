import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Check,
  ChevronDown,
  CreditCard,
  Fingerprint,
  Globe2,
  LockKeyhole,
  Menu,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Wallet,
  Wifi,
  X,
  Zap,
  ChartNoAxesCombined,
  Headphones,
} from "lucide-react";

import BrandLogo from "../components/brand/BrandLogo";
import { useThemeStore } from "../store/useThemeStore";
import { useAuthStore } from "../store/useAuthStore";

const OFFERINGS = [
  {
    icon: Zap,
    title: "Fast, simple transfers",
    description:
      "Move money with a straightforward experience designed to make everyday payments feel effortless.",
  },
  {
    icon: ShieldCheck,
    title: "Security at every step",
    description:
      "Keep account access and important actions protected with carefully designed security controls.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "A clearer view of your money",
    description:
      "See your balance, review activity and stay on top of your spending from one organised space.",
  },
];

const BENEFITS = [
  "A clear view of your account activity",
  "Convenient transfers and payments",
  "Simple card and account management",
  "A banking experience that works across devices",
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.09, delayChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const reveal = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

function SectionHeading({ eyebrow, title, description, centered = true }) {
  return (
    <motion.div
      variants={reveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.25 }}
      className={`mb-12 max-w-2xl ${centered ? "mx-auto text-center" : ""}`}
    >
      {eyebrow && (
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue">
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl font-bold tracking-tight text-mexus-navy dark:text-white sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted sm:text-base">
          {description}
        </p>
      )}
    </motion.div>
  );
}

export default function LandingPage() {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryCtaTo = user ? "/dashboard" : "/auth";
  const isLight = theme === "light";

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen overflow-hidden bg-mexus-background text-mexus-text transition-colors duration-300 dark:bg-mexus-darkBg dark:text-mexus-darkText">
      {/* Ambient background details */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-mexus-blue/10 blur-[110px]" />
        <div className="absolute -left-48 top-[38rem] h-[30rem] w-[30rem] rounded-full bg-sky-400/10 blur-[120px]" />
      </div>

      {/* Navigation */}
      <motion.header
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="sticky top-0 z-50 border-b border-mexus-border/70 bg-mexus-background/85 backdrop-blur-xl dark:border-mexus-darkBorder/70 dark:bg-mexus-darkBg/85"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" onClick={closeMobileMenu} className="inline-flex items-center">
            <BrandLogo className="h-8 w-auto object-contain" alt="Mexus Bank" />
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {[
              ["Features", "#features"],
              ["How it works", "#how-it-works"],
              ["Security", "#security"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="text-sm font-medium text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted dark:hover:text-white"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="rounded-full border border-mexus-border bg-white p-2.5 text-mexus-navy transition hover:border-mexus-blue hover:bg-mexus-light dark:border-mexus-darkBorder dark:bg-mexus-darkCard dark:text-white dark:hover:bg-mexus-blue/15"
            >
              {isLight ? <Moon size={17} /> : <Sun size={17} className="text-amber-400" />}
            </button>
            <Link
              to={primaryCtaTo}
              className="inline-flex items-center gap-2 rounded-full bg-mexus-blue px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-mexus-blue/20 transition hover:-translate-y-0.5 hover:bg-mexus-navy dark:hover:bg-blue-500"
            >
              {user ? "Go to dashboard" : "Sign in"}
              <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="rounded-full border border-mexus-border bg-white p-2.5 text-mexus-navy dark:border-mexus-darkBorder dark:bg-mexus-darkCard dark:text-white"
            >
              {isLight ? <Moon size={17} /> : <Sun size={17} className="text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="rounded-full border border-mexus-border bg-white p-2.5 text-mexus-navy dark:border-mexus-darkBorder dark:bg-mexus-darkCard dark:text-white"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-mexus-border bg-white px-5 py-5 dark:border-mexus-darkBorder dark:bg-mexus-darkCard md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {[
                ["Features", "#features"],
                ["How it works", "#how-it-works"],
                ["Security", "#security"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={closeMobileMenu}
                  className="rounded-xl px-3 py-3 text-sm font-medium text-mexus-text transition hover:bg-mexus-light hover:text-mexus-blue dark:text-mexus-darkText dark:hover:bg-mexus-blue/10"
                >
                  {label}
                </a>
              ))}
              <Link
                to={primaryCtaTo}
                onClick={closeMobileMenu}
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-mexus-blue px-5 py-3 text-sm font-semibold text-white"
              >
                {user ? "Go to dashboard" : "Get started"}
                <ArrowRight size={16} />
              </Link>
            </nav>
          </motion.div>
        )}
      </motion.header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-2 lg:gap-10 lg:pb-28 lg:pt-24">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-2xl"
          >
            <motion.div
              variants={itemVariants}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-mexus-blue/15 bg-mexus-light px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-mexus-blue dark:border-mexus-blue/25 dark:bg-mexus-blue/10"
            >
              <Sparkles size={14} />
              Banking made clearer
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="max-w-2xl text-[2.7rem] font-extrabold leading-[1.06] tracking-[-0.045em] text-mexus-navy dark:text-white sm:text-6xl lg:text-[4.25rem]"
            >
              Your money.
              <span className="block bg-gradient-to-r from-mexus-blue to-sky-400 bg-clip-text text-transparent">
                Your pace.
              </span>
              Your Mexus.
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-6 max-w-xl text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted sm:text-base sm:leading-8"
            >
              Take control of everyday banking with a clear view of your money,
              convenient transfers and the tools to manage your account with confidence.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to={primaryCtaTo}
                className="group inline-flex items-center justify-center gap-3 rounded-full bg-mexus-blue px-7 py-4 text-sm font-bold text-white shadow-xl shadow-mexus-blue/20 transition hover:-translate-y-1 hover:bg-mexus-navy dark:hover:bg-blue-500"
              >
                {user ? "Open dashboard" : "Get started"}
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 transition group-hover:translate-x-1">
                  <ArrowRight size={15} />
                </span>
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-mexus-border bg-white/70 px-7 py-4 text-sm font-semibold text-mexus-navy transition hover:border-mexus-blue hover:bg-mexus-light dark:border-mexus-darkBorder dark:bg-mexus-darkCard dark:text-white dark:hover:bg-mexus-blue/10"
              >
                Explore Mexus
                <ChevronDown size={16} />
              </a>
            </motion.div>

            <motion.div variants={itemVariants} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-mexus-muted dark:text-mexus-darkMuted">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
                  <ShieldCheck size={15} />
                </span>
                Security-conscious banking
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-mexus-muted dark:text-mexus-darkMuted">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-mexus-blue/10 text-mexus-blue">
                  <Smartphone size={15} />
                </span>
                Built for everyday use
              </div>
            </motion.div>
          </motion.div>

          {/* Banking card visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 28 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-xl"
          >
            <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-mexus-blue/20 via-sky-400/10 to-transparent blur-3xl" />
            <motion.div
              animate={{ y: [0, -9, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="relative"
            >
              <div className="absolute -right-3 -top-7 z-20 hidden rounded-2xl border border-white/60 bg-white/90 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-mexus-darkCard/90 sm:block">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <ArrowDownLeft size={19} />
                  </span>
                  <div>
                    <p className="text-[10px] text-mexus-muted dark:text-mexus-darkMuted">Incoming transfer</p>
                    <p className="text-sm font-bold text-mexus-navy dark:text-white">+ $450.00</p>
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#071B49] via-[#0D3B91] to-[#1264E8] p-7 text-white shadow-2xl shadow-mexus-navy/25 sm:p-9">
                <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full border border-white/10" />
                <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />
                <div className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />

                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/20 bg-white/10">
                      <span className="text-lg font-black">M</span>
                    </div>
                    <span className="text-sm font-bold tracking-wide">Mexus Bank</span>
                  </div>
                  <Wifi className="rotate-90 text-white/75" size={22} />
                </div>

                <div className="relative mt-12">
                  <p className="text-xs font-medium text-blue-100/75">Available balance</p>
                  <div className="mt-2 flex items-center gap-3">
                    <p className="text-3xl font-bold tracking-tight sm:text-4xl">$24,850.00</p>
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-blue-50">
                      USD
                    </span>
                  </div>
                </div>

                <div className="relative mt-10 flex items-end justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-blue-100/65">Card number</p>
                    <p className="mt-2 font-mono text-sm tracking-[0.2em] sm:text-base">••••  ••••  ••••  3294</p>
                  </div>
                  <div className="flex -space-x-3">
                    <span className="h-8 w-8 rounded-full border border-white/20 bg-white/75" />
                    <span className="h-8 w-8 rounded-full border border-white/20 bg-sky-300/80" />
                  </div>
                </div>
              </div>

              <div className="relative mx-auto mt-5 w-[88%] rounded-3xl border border-mexus-border bg-white p-5 shadow-xl shadow-slate-900/5 dark:border-mexus-darkBorder dark:bg-mexus-darkCard sm:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-mexus-navy dark:text-white">Recent activity</p>
                    <p className="mt-1 text-[10px] text-mexus-muted dark:text-mexus-darkMuted">Your latest transactions</p>
                  </div>
                  <span className="rounded-full bg-mexus-light px-3 py-1.5 text-[10px] font-semibold text-mexus-blue dark:bg-mexus-blue/15">
                    View all
                  </span>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                        <ArrowDownLeft size={17} />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-mexus-text dark:text-white">Received money</p>
                        <p className="mt-1 text-[10px] text-mexus-muted dark:text-mexus-darkMuted">Today · 10:42 AM</p>
                      </div>
                    </div>
                    <p className="text-xs font-bold text-emerald-600">+$450.00</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/10 text-rose-500">
                        <ArrowUpRight size={17} />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-mexus-text dark:text-white">Online payment</p>
                        <p className="mt-1 text-[10px] text-mexus-muted dark:text-mexus-darkMuted">Yesterday · 4:18 PM</p>
                      </div>
                    </div>
                    <p className="text-xs font-bold text-mexus-text dark:text-white">-$32.50</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* Feature strip */}
        <section className="border-y border-mexus-border/70 bg-white/65 py-7 dark:border-mexus-darkBorder/70 dark:bg-mexus-darkCard/45">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 sm:px-8 md:grid-cols-4">
            {[
              [LockKeyhole, "Account protection"],
              [Wallet, "Money management"],
              [CreditCard, "Card convenience"],
              [Globe2, "Bank from anywhere"],
            ].map(([Icon, label]) => (
              <div key={label} className="flex items-center justify-center gap-2.5 text-center">
                <Icon size={17} className="shrink-0 text-mexus-blue" />
                <span className="text-[11px] font-semibold text-mexus-muted dark:text-mexus-darkMuted sm:text-xs">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-28 mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <SectionHeading
            eyebrow="The Mexus experience"
            title="Everything you need. Nothing in your way."
            description="A more organised way to handle your everyday banking, with useful tools presented in a simple, thoughtful experience."
          />

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="grid gap-5 md:grid-cols-3"
          >
            {OFFERINGS.map(({ icon: Icon, title, description }, index) => (
              <motion.article
                key={title}
                variants={itemVariants}
                whileHover={{ y: -7 }}
                transition={{ type: "spring", stiffness: 280, damping: 22 }}
                className="group rounded-3xl border border-mexus-border bg-white p-7 shadow-sm transition-colors hover:border-mexus-blue/30 hover:shadow-xl hover:shadow-mexus-navy/5 dark:border-mexus-darkBorder dark:bg-mexus-darkCard dark:hover:border-mexus-blue/40"
              >
                <div className="mb-8 flex items-center justify-between">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-mexus-light text-mexus-blue transition group-hover:bg-mexus-blue group-hover:text-white dark:bg-mexus-blue/15">
                    <Icon size={24} />
                  </span>
                  <span className="text-xs font-bold tracking-widest text-mexus-muted/50 dark:text-mexus-darkMuted/50">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-mexus-navy dark:text-white">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted">
                  {description}
                </p>
                <div className="mt-7 flex items-center gap-2 text-xs font-bold text-mexus-blue">
                  Made for everyday banking
                  <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                </div>
              </motion.article>
            ))}
          </motion.div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-28 bg-white py-20 dark:bg-mexus-darkCard/45 lg:py-28"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <SectionHeading
                centered={false}
                eyebrow="Simple by design"
                title="Banking that fits into your day."
                description="Your everyday financial tasks should feel clear and manageable. Mexus brings the essentials together in one place."
              />
              <div className="space-y-5">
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
                className="mt-9 inline-flex items-center gap-2 rounded-full bg-mexus-blue px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-mexus-navy"
              >
                {user ? "Go to your dashboard" : "Get started with Mexus"}
                <ArrowRight size={16} />
              </Link>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7 }}
              className="relative"
            >
              <div className="absolute -inset-5 rounded-[2.5rem] bg-mexus-blue/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-mexus-navy to-[#1264E8] p-7 text-white shadow-2xl shadow-mexus-navy/20 sm:p-9">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-blue-100/70">Your account overview</p>
                    <p className="mt-2 text-xl font-bold">All in one place.</p>
                  </div>
                  <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10">
                    <Wallet size={21} />
                  </div>
                </div>
                <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-blue-100/70">Account balance</p>
                  <p className="mt-2 text-3xl font-bold">$8,420.50</p>
                  <div className="mt-5 flex items-center gap-2 text-xs text-blue-100/80">
                    <span className="h-2 w-2 rounded-full bg-emerald-300" />
                    Account overview preview
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <ArrowDownLeft size={18} className="text-emerald-200" />
                    <p className="mt-4 text-[10px] text-blue-100/70">Money received</p>
                    <p className="mt-1 text-sm font-bold">$2,150.00</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <ArrowUpRight size={18} className="text-rose-200" />
                    <p className="mt-4 text-[10px] text-blue-100/70">Money sent</p>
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

        {/* Security */}
        <section id="security" className="scroll-mt-28 mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="overflow-hidden rounded-[2rem] border border-mexus-blue/15 bg-gradient-to-br from-mexus-light via-white to-sky-50 p-7 dark:border-mexus-blue/20 dark:from-mexus-blue/15 dark:via-mexus-darkCard dark:to-mexus-darkBg sm:p-10 lg:p-14">
            <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-mexus-blue">
                  Your confidence matters
                </p>
                <h2 className="max-w-xl text-3xl font-bold tracking-tight text-mexus-navy dark:text-white sm:text-4xl">
                  A thoughtful approach to account security.
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted sm:text-base">
                  Banking should feel convenient without losing sight of what matters.
                  Mexus is designed with account protection and responsible access in mind.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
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
                  <ShieldCheck size={55} strokeWidth={1.5} />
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

        {/* CTA */}
        <section className="px-5 pb-20 sm:px-8 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65 }}
            className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-mexus-navy px-7 py-14 text-center text-white shadow-2xl shadow-mexus-navy/15 sm:px-12 sm:py-20"
          >
            <div className="absolute -left-20 -top-32 h-72 w-72 rounded-full bg-mexus-blue/40 blur-3xl" />
            <div className="absolute -bottom-40 -right-10 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto mb-6 grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-white/10">
                <Sparkles size={22} />
              </span>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-200">
                Make room for better banking
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
                Your next banking experience starts here.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-blue-100/75 sm:text-base">
                Take the next step toward a simpler way to manage your everyday money.
              </p>
              <Link
                to={primaryCtaTo}
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-bold text-mexus-navy shadow-lg transition hover:-translate-y-1 hover:bg-blue-50"
              >
                {user ? "Visit your dashboard" : "Get started"}
                <ArrowRight size={17} />
              </Link>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-mexus-border bg-white dark:border-mexus-darkBorder dark:bg-mexus-darkCard">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" className="inline-flex items-center">
                <BrandLogo className="h-8 w-auto object-contain" alt="Mexus Bank" />
              </Link>
              <p className="mt-5 max-w-xs text-sm leading-7 text-mexus-muted dark:text-mexus-darkMuted">
                A clearer, more convenient way to stay connected to your everyday finances.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Explore
              </h3>
              <div className="mt-5 flex flex-col gap-3">
                <a href="#features" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">Features</a>
                <a href="#how-it-works" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">How it works</a>
                <a href="#security" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">Security</a>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Account
              </h3>
              <div className="mt-5 flex flex-col gap-3">
                <Link to="/auth" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">Open an account</Link>
                <Link to="/auth" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">Sign in</Link>
                <Link to="/dashboard" className="text-sm text-mexus-muted transition hover:text-mexus-blue dark:text-mexus-darkMuted">Dashboard</Link>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-mexus-navy dark:text-white">
                Support
              </h3>
              <div className="mt-5 flex items-center gap-2 text-sm text-mexus-muted dark:text-mexus-darkMuted">
                <Headphones size={16} className="text-mexus-blue" />
                Here to help
              </div>
              <p className="mt-3 text-xs leading-6 text-mexus-muted dark:text-mexus-darkMuted">
                Contact details can be added here when your support channel is ready.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-mexus-border pt-6 dark:border-mexus-darkBorder sm:flex-row sm:items-center sm:justify-between">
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
