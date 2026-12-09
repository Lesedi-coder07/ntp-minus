import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Focus, Github, HardDrive, Keyboard, Minus } from "lucide-react";
import { HeroMedia, LandingTheme, ThemeToggle } from "@/components/landing/landing-controls";
import styles from "./landing.module.css";

const landingSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-landing-sans",
  display: "swap",
});

const landingSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-landing-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Notepad Minus | Room to write",
  description: "A quiet, local-first notepad for quick thoughts and long drafts. Your notes stay in your browser.",
};

const repository = "https://github.com/Lesedi-coder07/ntp-minus";

const features = [
  {
    icon: HardDrive,
    title: "Local storage",
    description: "Notes save in your browser as you write.",
  },
  {
    icon: Focus,
    title: "Focus mode",
    description: "Hide the editor controls with one shortcut.",
  },
  {
    icon: Keyboard,
    title: "Keyboard shortcuts",
    description: "Create, search, and format notes from the keyboard.",
  },
];

const shortcuts = [
  { key: "K", action: "Search notes" },
  { key: "J", action: "New note" },
  { key: ".", action: "Toggle focus mode" },
];

export default function LandingPage() {
  return (
    <LandingTheme className={`${landingSans.variable} ${landingSerif.variable}`}>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link href="/" className={styles.wordmark}>
            <span className={styles.brandMark}><Minus size={20} aria-hidden="true" /></span>
            Notepad Minus
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={`${styles.container} ${styles.heroCopy}`}>
            <h1 id="hero-title" className={styles.heroTitle}>Room to <em>write.</em></h1>
            <Link href="/app" className={styles.primaryButton}>Start writing <ArrowRight size={19} aria-hidden="true" /></Link>
          </div>
          <HeroMedia />
        </section>

        <section id="features" className={styles.features} aria-labelledby="features-title">
          <div className={styles.container}>
            <h2 id="features-title" className={styles.sectionTitle}>The essentials</h2>
            <ul className={styles.featureList}>
              {features.map(({ icon: Icon, title, description }) => (
                <li className={styles.feature} key={title}>
                  <span className={styles.featureIcon}><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${styles.container} ${styles.shortcuts}`} aria-labelledby="shortcuts-title">
          <div>
            <h2 id="shortcuts-title" className={styles.sectionTitle}>Quick keys</h2>
            <p>Command on Mac. Control on Windows and Linux.</p>
          </div>
          <ul className={styles.shortcutList}>
            {shortcuts.map(({ key, action }) => (
              <li key={key}>
                {action}
                <kbd>⌘ / Ctrl + {key}</kbd>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <Link href="/" className={styles.wordmark}>
            <span className={styles.brandMark}><Minus size={18} aria-hidden="true" /></span>
            Notepad Minus
          </Link>
          <a href={repository} className={styles.secondaryLink}><Github size={17} aria-hidden="true" /> Open source on GitHub <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </footer>
    </LandingTheme>
  );
}
