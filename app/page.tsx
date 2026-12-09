import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Expand, Feather, Github, Minus, Search } from "lucide-react";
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

        <section id="features" className={styles.tour} aria-label="Inside Notepad Minus">
          <div className={styles.tourInner}>
            <article className={styles.spread}>
              <div className={styles.spreadCopy}>
                <p className={styles.topic}><Feather size={17} aria-hidden="true" /> The editor</p>
                <h2 className={styles.spreadTitle}>Room for a <em>first draft.</em></h2>
                <p className={styles.description}>Catch a passing thought or settle in for a few pages. Shape your draft with headings and lists, or switch on focus mode to tuck the tools away.</p>
                <aside className={styles.marginNote}>
                  <strong>Saved as you write</strong>
                  <p>Your notes stay in this browser, ready for your next writing session.</p>
                </aside>
              </div>
              <a href="/tour/editor.webp" className={styles.plate} aria-label="View the light mode editor screenshot at full size">
                <div className={`${styles.mount} ${styles.editorMount}`}>
                  <Image src="/tour/editor.webp" width={1360} height={1040} sizes="(max-width: 800px) 90vw, 55vw" alt="A draft titled Morning on the ridge with formatting tools and a word count." />
                </div>
                <div className={styles.caption}><span>Writing view <i> / </i> Light mode</span><Expand size={15} aria-hidden="true" /></div>
              </a>
            </article>

            <article className={`${styles.spread} ${styles.searchSpread}`}>
              <div className={styles.spreadCopy}>
                <p className={styles.topic}><Search size={17} aria-hidden="true" /> Notebook search</p>
                <h2 className={styles.spreadTitle}>Find a thought <em>again.</em></h2>
                <p className={styles.description}>A half-remembered phrase is enough. Search across titles and the words inside your notes, then jump straight back into the draft.</p>
                <div className={styles.searchHint}>
                  <span><kbd>↑</kbd><kbd>↓</kbd> to browse</span>
                  <span><kbd>↵</kbd> to open</span>
                </div>
              </div>
              <a href="/tour/search.webp" className={styles.plate} aria-label="View the dark mode search screenshot at full size">
                <div className={`${styles.mount} ${styles.searchMount}`}>
                  <Image src="/tour/search.webp" width={1152} height={654} sizes="(max-width: 800px) 90vw, 55vw" alt="Searching for ridge finds three notes, including two with ridge in the body." />
                </div>
                <div className={styles.caption}><span>Search results <i> / </i> Dark mode</span><Expand size={15} aria-hidden="true" /></div>
              </a>
            </article>
          </div>
        </section>

        <section id="shortcuts" className={styles.shortcuts} aria-labelledby="shortcuts-title">
          <div className={styles.shortcutInner}>
            <div>
              <h2 id="shortcuts-title" className={styles.shortcutTitle}>At your fingertips.</h2>
              <p>Use ⌘ on Mac or Ctrl on Windows and Linux.</p>
            </div>
            <ul className={styles.shortcutList}>
              {shortcuts.map(({ key, action }) => (
                <li key={key}>
                  <span className={styles.keyPair}>
                    <span className="sr-only">Command or Control plus {key}</span>
                    <kbd aria-hidden="true">⌘ / Ctrl</kbd><kbd aria-hidden="true">{key}</kbd>
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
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
