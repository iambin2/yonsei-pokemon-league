/* The battle's three layouts (docs/superpowers/specs/2026-11-30-battle-layout-reform-design.md, 7; DESIGN.md "Battle", The play
   screen). The window's shape decides, its height as well as its width, as Android's window size classes and Apple's size classes do:
   a window on its side lower than 680 is short (a phone held sideways, a low laptop window; under 680 the wide layout left the stage
   250 by 150 at 1280 by 600, measured 2026-11-30), whatever its width; under 860 wide the rest is tall (a phone held upright);
   everything else is wide. The play screen's root carries the answer as data-layout and the CSS reads it there, so the code and the
   styles never decide apart */
import { useEffect, useState } from "react";

export const SHORT_HEIGHT = 680;
export const WIDE_WIDTH = 860;

export function layoutOf(width, height) {
  if (width > height && height < SHORT_HEIGHT) return "short";
  return width < WIDE_WIDTH ? "tall" : "wide";
}

const now = () => (typeof window === "undefined" ? "wide" : layoutOf(window.innerWidth, window.innerHeight));

// follows the window as it turns, is resized or split
export function useLayout() {
  const [layout, setLayout] = useState(now);
  useEffect(() => {
    const on = () => setLayout(now());
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    on();
    return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
  }, []);
  return layout;
}

// the information column's first tab: a seated player in play reads the foe's party; a watcher, a replay and a full screen the log
export const firstInfoTab = ({ seated, ended, theater }) => (seated && !ended && !theater ? "foe" : "log");

// whether the deck holds the spectator's live log band (or a finished replay's log on a short window until the result stands)
export const showCastLog = ({ cast, narrow, short, started, shownEnded, endBand, streak }) =>
  Boolean((cast && narrow && started && !shownEnded) || (short && shownEnded && !endBand && !streak));
