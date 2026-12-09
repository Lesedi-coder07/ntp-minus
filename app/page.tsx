import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Focus, Github, HardDrive, Keyboard, Minus } from "lucide-react";
import { HeroMedia } from "@/components/landing/landing-controls";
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
    <div className={`${styles.landing} ${landingSans.variable} ${landingSerif.variable}`}>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link href="/" className={styles.wordmark}>
            <span className={styles.brandMark}><Minus size={20} aria-hidden="true" /></span>
            Notepad Minus
          </Link>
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

        <section id="shortcuts" className={`${styles.container} ${styles.shortcuts}`} aria-labelledby="shortcuts-title">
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
        <div className={styles.container}>
          <div className={styles.footerInner}>
            <div className={styles.footerBrand}>
              <Link href="/" className={styles.wordmark}>
                <span className={styles.brandMark}><Minus size={23} aria-hidden="true" /></span>
                Notepad Minus
              </Link>
              <p>A quiet, local-first notepad for quick thoughts and long drafts.</p>
            </div>
            <nav className={styles.footerNav} aria-label="Footer">
              <div>
                <h2>Product</h2>
                <ul>
                  <li><Link href="/app">Start writing</Link></li>
                  <li><a href="#features">Features</a></li>
                  <li><a href="#shortcuts">Keyboard shortcuts</a></li>
                </ul>
              </div>
              <div>
                <h2>Project</h2>
                <ul>
                  <li>
                    <a href={repository}>
                      <Github size={16} aria-hidden="true" /> GitHub <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                  <li><a href={`${repository}/issues`}>Report an issue</a></li>
                </ul>
              </div>
            </nav>
          </div>
          <div className={styles.footerCredits}>
            <span>© {new Date().getUTCFullYear()} Notepad Minus</span>
            <span>Made by David Rammutla</span>
          </div>
        </div>
        <div className={styles.footerArtwork}>
          <Image src="/footer-harbor.webp" alt="" fill sizes="100vw" />
        </div>
      </footer>
    </div>
  );
}
