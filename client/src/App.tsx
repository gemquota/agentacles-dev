import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, useSpaceViewer } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  Activity,
  ArrowDown,
  AudioWaveform,
  Bell,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  Clock,
  Copy,
  Database,
  Dices,
  Drum,
  Eraser,
  Film,
  Flame,
  Gauge,
  Gem,
  GitBranch,
  GitFork,
  GripVertical, Guitar,
  Hand,
  Heart,
  HeartHandshake,
  History,
  House,
  Inbox,
  Info,
  ImagePlus,
  Images,
  Layers,
  LibraryBig,
  LoaderCircle,
  Lock,
  Minus,
  Mail,
  Menu,
  MessageCircle,
  Move,
  Music,
  NotebookPen,
  Palette,
  Pause,
  PenLine,
  Piano,
  Pin,
  Play,
  Plus,
  Redo2, Ribbon,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShoppingCart,
  Scissors,
  Save,
  ScrollText,
  Send,
  ShieldCheck,
  Shuffle,
  Smartphone,
  SlidersHorizontal,
  Sparkles,
  Sticker,
  StickyNote,
  Target,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Type,
  Users,
  Undo2,
  Waves,
  Wrench,
  Zap,
  X
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type Board = ApiResponse<typeof api, "getBoard">;
type Piece = Board["pieces"][number];
type Notice = Board["notices"][number];
type Person = "nyx" | "gang";
type Kind = Piece["kind"];
type CardDesign = NonNullable<Piece["card"]>;
type CustomTool = Board["customTools"][number];
type Section = Board["sections"][number];

const NAME: Record<Person, string> = { nyx: "Nyx", gang: "Gang" };
const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)]";
const chipCls =
  "inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50";
const other = (p: Person): Person => (p === "nyx" ? "gang" : "nyx");
/* Person colours are theme tokens (2026-12-27): the worn theme sets
   the gang/nyx colour, fill and tint variables (skin light, skin
   dark and ultra dark each carry their own pair), so cards follow
   the theme instead of pinning the light tints. Reflection &
   escalation uses the same tokens — it follows the current theme
   (Nyx approved the recolour). */
const PERSON_COLOR: Record<Person, string> = { nyx: "var(--nyx-color)", gang: "var(--gang-color)" };
const PERSON_FILL: Record<Person, string> = { nyx: "var(--nyx-fill)", gang: "var(--gang-fill)" };
const PERSON_ON_FILL: Record<Person, string> = { nyx: "var(--nyx-on-fill)", gang: "var(--gang-on-fill)" };
const PERSON_TINT: Record<Person, string> = { nyx: "var(--nyx-tint)", gang: "var(--gang-tint)" };
const THERAPY_PERSON_COLOR = PERSON_COLOR;
/* Identity-card ink: the theme text colour, readable on both
   persons' tints under any worn theme. */
function personCardVars(_person: Person): React.CSSProperties {
  /* Cards wear the current theme's tokens; only the ink is pinned
     to the theme text colour so nested content stays readable on
     either person's tint in light, dark and ultra dark alike. */
  return { color: "var(--text)" };
}

const KIND_META: Record<Kind, { label: string; icon: typeof PenLine }> = {
  poem: { label: "Poem", icon: PenLine },
  song: { label: "Song", icon: Music },
  note: { label: "Note", icon: StickyNote },
  drawing: { label: "Drawing", icon: Palette },
  photo: { label: "Photo", icon: Camera },
  tune: { label: "Tune", icon: Music },
  animation: { label: "Animation", icon: Film },
  card: { label: "Card", icon: Mail },
  roast: { label: "Adversarial review", icon: Flame },
  collage: { label: "Collage", icon: Images },
  limerick: { label: "Limerick", icon: ScrollText },
  book: { label: "Mini book", icon: BookOpen },
};

const PATTERN_LABEL: Record<Board["settings"]["pattern"], string> = {
  glow: "Glow", dots: "Dots", stripes: "Stripes", plain: "Plain",
};

/* Themes & fonts (Development): a theme is five colours plus heading
   and body fonts and a background pattern, saved on the shared
   settings so both sides wear it at once. Either person can apply a
   preset, create their own theme, and change the fonts; only the
   maker edits or deletes their own themes. The therapy section pins
   its original colours and font and ignores all of this. */
type ThemeData = NonNullable<Board["settings"]["themeData"]>;
type ThemeColors = ThemeData["colors"];
type HeadingFont = Board["settings"]["headingFont"];
type BodyFont = Board["settings"]["bodyFont"];

const HEADING_FONTS: Array<{ id: HeadingFont; label: string; family: string }> = [
  { id: "caveat", label: "Caveat · handwritten", family: '"Caveat", "Segoe Script", cursive' },
  { id: "patrick", label: "Patrick Hand · playful", family: '"Patrick Hand", "Comic Sans MS", cursive' },
  { id: "playfair", label: "Playfair Display · elegant", family: '"Playfair Display", Georgia, serif' },
  { id: "lora", label: "Lora · storybook serif", family: '"Lora", Georgia, serif' },
  { id: "quicksand", label: "Quicksand · rounded", family: '"Quicksand", ui-rounded, sans-serif' },
  { id: "bebas", label: "Bebas Neue · bold poster", family: '"Bebas Neue", Impact, sans-serif' },
];
const BODY_FONTS: Array<{ id: BodyFont; label: string; family: string }> = [
  { id: "system", label: "System · clean", family: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif' },
  { id: "nunito", label: "Nunito Sans · soft", family: '"Nunito Sans", ui-sans-serif, system-ui, sans-serif' },
  { id: "quicksand", label: "Quicksand · rounded", family: '"Quicksand", ui-rounded, sans-serif' },
  { id: "lora", label: "Lora · storybook serif", family: '"Lora", Georgia, serif' },
  { id: "atkinson", label: "Atkinson · easy to read", family: '"Atkinson Hyperlegible", ui-sans-serif, system-ui, sans-serif' },
];
const headingFamily = (id: HeadingFont) =>
  HEADING_FONTS.find((f) => f.id === id)?.family ?? HEADING_FONTS[0]?.family;
const bodyFamily = (id: BodyFont) =>
  BODY_FONTS.find((f) => f.id === id)?.family ?? BODY_FONTS[0]?.family;

const THEME_PRESETS: Array<{ name: string; data: ThemeData }> = [
  {
    /* The default look: bluish light grey (Gang) and pastel yellow
       (Nyx). Second is the deepened butter #8A6D1F, not the pale
       #C9A227, so white words on second-colour buttons stay AA. */
    name: "Gang & Nyx skin",
    data: {
      colors: {
        bg: "#EDF1F5", surface: "#F7F9FB", surface2: "#E3EAF1", accent: "#4A6FA5", second: "#8A6D1F",
        text: "#2B3440", dim: "#43536A", border: "#B9C7D6",
        gangTint: "#DCE5EE", nyxTint: "#FBF0BE", gangColor: "#4A6FA5", nyxColor: "#7A5C00",
        gangFill: "#4A6FA5", nyxFill: "#F2D675", gangOnFill: "#FFFFFF", nyxOnFill: "#2B3440",
        danger: "#B3261E", highlight: "#7A5C00",
      },
      headingFont: "caveat", bodyFont: "system", pattern: "glow",
    },
  },
  {
    /* Dark mode in the same skin colours (Dayne, 2026-12-27):
       deep bluish-slate ground, Gang card dark bluish-grey, Nyx
       card dark warm butter, slate-blue lightened and pastel
       yellow as the pair. Text/dim clear AA on both tints. */
    name: "Gang & Nyx skin dark",
    data: {
      colors: {
        bg: "#141B24", surface: "#1C2633", surface2: "#232F3E", accent: "#7FA6D9", second: "#F2D675",
        text: "#E8EEF4", dim: "#A9B8C6", border: "#3A4A5C",
        gangTint: "#263646", nyxTint: "#3A3320", gangColor: "#9DBFE8", nyxColor: "#F2D675",
        gangFill: "#7FA6D9", nyxFill: "#F2D675", gangOnFill: "#141B24", nyxOnFill: "#141B24",
        danger: "#FF9E9E", highlight: "#F2D675",
      },
      headingFont: "caveat", bodyFont: "system", pattern: "glow",
    },
  },
  {
    /* Ultra dark (Dayne, 2026-12-27): near-black neutrals with a
       single red signal, used sparingly — active menu indicator,
       Resonance fill, turn glow and unread badge only. The
       accent/second pair stays neutral grey so buttons, headings
       and cards never wear the red; Gang/Nyx cards differ by
       neutral shade and label, not colour. */
    name: "Ultra dark",
    data: {
      colors: {
        bg: "#050505", surface: "#0B0B0B", surface2: "#111111", accent: "#D8D8D8", second: "#8A8A8A",
        text: "#EDEDED", dim: "#9A9A9A", border: "#262626",
        gangTint: "#111111", nyxTint: "#161616", gangColor: "#BDBDBD", nyxColor: "#EDEDED",
        gangFill: "#2A2A2A", nyxFill: "#3A3A3A", gangOnFill: "#EDEDED", nyxOnFill: "#EDEDED",
        danger: "#E01E2B", highlight: "#EDEDED", signal: "#E01E2B",
      },
      headingFont: "caveat", bodyFont: "system", pattern: "plain",
    },
  },
  {
    name: "Midnight hearts",
    data: {
      colors: { bg: "#070203", surface: "#160509", accent: "#ff2e88", second: "#e01e2b", text: "#fff0f6" },
      headingFont: "caveat", bodyFont: "system", pattern: "glow",
    },
  },
  {
    name: "Velvet plum",
    data: {
      colors: { bg: "#12061f", surface: "#1e0b33", accent: "#c084fc", second: "#f472b6", text: "#f5efff" },
      headingFont: "playfair", bodyFont: "lora", pattern: "glow",
    },
  },
  {
    name: "Ocean night",
    data: {
      colors: { bg: "#02141f", surface: "#062636", accent: "#22d3ee", second: "#2dd4bf", text: "#e6fbff" },
      headingFont: "quicksand", bodyFont: "nunito", pattern: "dots",
    },
  },
  {
    name: "Forest dusk",
    data: {
      colors: { bg: "#07130b", surface: "#0e2415", accent: "#4ade80", second: "#facc15", text: "#eefce8" },
      headingFont: "patrick", bodyFont: "nunito", pattern: "dots",
    },
  },
  {
    name: "Sunset sorbet",
    data: {
      colors: { bg: "#1a0714", surface: "#2b0d22", accent: "#fb923c", second: "#f43f5e", text: "#fff3e6" },
      headingFont: "caveat", bodyFont: "quicksand", pattern: "glow",
    },
  },
  {
    name: "Royal ink",
    data: {
      colors: { bg: "#050816", surface: "#0d1230", accent: "#818cf8", second: "#e879f9", text: "#eef0ff" },
      headingFont: "bebas", bodyFont: "atkinson", pattern: "stripes",
    },
  },
  {
    name: "Cherry cola",
    data: {
      colors: { bg: "#170505", surface: "#2a0a0a", accent: "#ef4444", second: "#f97316", text: "#fff1f1" },
      headingFont: "patrick", bodyFont: "system", pattern: "glow",
    },
  },
  {
    name: "Mint choc",
    data: {
      colors: { bg: "#0b1512", surface: "#12241e", accent: "#34d399", second: "#f59e0b", text: "#ecfdf5" },
      headingFont: "quicksand", bodyFont: "atkinson", pattern: "dots",
    },
  },
];

function hexChannels(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16) || 0,
    parseInt(hex.slice(3, 5), 16) || 0,
    parseInt(hex.slice(5, 7), 16) || 0,
  ];
}
function blendHex(a: string, b: string, amount: number): string {
  const ca = hexChannels(a);
  const cb = hexChannels(b);
  const mixed = ca.map((value, i) =>
    Math.round(value + ((cb[i] ?? value) - value) * amount),
  );
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexChannels(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}
function colourLuminance(hex: string): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = hexChannels(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function colourContrast(a: string, b: string): number {
  const la = colourLuminance(a);
  const lb = colourLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/* The colours the Space is wearing: the applied theme's snapshot, or
   the Gang & Nyx skin scheme (with the chosen accent) before any
   theme is applied. Dim, border and the raised surface are derived
   so a created theme only needs five colours. */
const SKIN_DARK_COLORS: ThemeColors = {
  bg: "#141B24", surface: "#1C2633", surface2: "#232F3E", accent: "#7FA6D9", second: "#F2D675",
  text: "#E8EEF4", dim: "#A9B8C6", border: "#3A4A5C",
  gangTint: "#263646", nyxTint: "#3A3320", gangColor: "#9DBFE8", nyxColor: "#F2D675",
  gangFill: "#7FA6D9", nyxFill: "#F2D675", gangOnFill: "#141B24", nyxOnFill: "#141B24",
  danger: "#FF9E9E", highlight: "#F2D675",
};
function themeColors(settings: Board["settings"]): ThemeColors {
  if (settings.themeData) return settings.themeData.colors;
  /* No theme snapshot yet: the current default is Gang & Nyx skin
     dark (Dayne, 2026-12-27); the light skin is a preset away. */
  return SKIN_DARK_COLORS;
}
function onColour(bg: string): string {
  return colourContrast("#ffffff", bg) >= colourContrast("#141B24", bg) ? "#ffffff" : "#141B24";
}
function themeVars(settings: Board["settings"]): React.CSSProperties {
  const colors = themeColors(settings);
  const gangFill = colors.gangFill ?? colors.accent;
  const nyxFill = colors.nyxFill ?? colors.second;
  const badgeBg = colors.signal ?? colors.second;
  return {
    "--bg": colors.bg,
    "--surface": colors.surface,
    "--surface-2": colors.surface2 ?? blendHex(colors.surface, colors.accent, 0.16),
    /* Top-bar buttons (Dayne, 2026-12-27): a step darker and
       lower-contrast than the bar's surface-2 ground in every
       theme, so the glyphs (theme text colour) stay legible
       over the Resonance fill. Light themes darken less. */
    "--topbar-btn": blendHex(
      colors.surface2 ?? blendHex(colors.surface, colors.accent, 0.16),
      "#000000",
      colourLuminance(colors.bg) > 0.35 ? 0.12 : 0.22,
    ),
    "--text": colors.text,
    "--dim": colors.dim ?? blendHex(colors.text, colors.accent, 0.38),
    "--border": colors.border ?? blendHex(colors.bg, colors.accent, 0.45),
    "--accent": colors.accent,
    "--accent-red": colors.second,
    "--gang-tint": colors.gangTint ?? blendHex(colors.surface, colors.accent, 0.28),
    "--nyx-tint": colors.nyxTint ?? blendHex(colors.surface, colors.second, 0.28),
    "--gang-color": colors.gangColor ?? colors.accent,
    "--nyx-color": colors.nyxColor ?? colors.second,
    "--gang-fill": gangFill,
    "--nyx-fill": nyxFill,
    "--gang-on-fill": colors.gangOnFill ?? onColour(gangFill),
    "--nyx-on-fill": colors.nyxOnFill ?? onColour(nyxFill),
    /* The sparing signal colour (ultra dark's single red): active
       menu indicator, Resonance fill, turn glow, unread badge.
       Themes without one signal with their accent pair as before. */
    "--signal": colors.signal ?? colors.accent,
    "--meter-fill": colors.signal ?? `linear-gradient(90deg, ${colors.accent}, ${colors.second})`,
    "--badge-bg": badgeBg,
    "--badge-text": onColour(badgeBg),
    "--on-accent": onColour(colors.accent),
    /* Semantic colours that must read on the worn background:
       errors and status highlights flip with light/dark themes
       unless the theme pins its own (ultra dark pins both). */
    "--danger": colors.danger ?? (colourLuminance(colors.bg) > 0.35 ? "#B3261E" : "#ff7aa8"),
    "--highlight": colors.highlight ?? (colourLuminance(colors.bg) > 0.35 ? "#7A5C00" : "#F2D675"),
    "--font-heading": headingFamily(settings.headingFont),
    "--font-body": bodyFamily(settings.bodyFont),
    colorScheme: colourLuminance(colors.bg) > 0.35 ? "light" : "dark",
    backgroundColor: colors.bg,
    fontFamily: bodyFamily(settings.bodyFont),
  } as React.CSSProperties;
}

function patternStyle(
  pattern: Board["settings"]["pattern"],
  colors: ThemeColors,
): React.CSSProperties {
  if (pattern === "dots") {
    return {
      backgroundImage:
        `radial-gradient(circle, ${hexAlpha(colors.accent, 0.2)} 2px, transparent 2.5px), radial-gradient(circle, ${hexAlpha(colors.second, 0.16)} 2px, transparent 2.5px)`,
      backgroundSize: "44px 44px, 44px 44px",
      backgroundPosition: "0 0, 22px 22px",
    };
  }
  if (pattern === "stripes") {
    return {
      backgroundImage:
        `repeating-linear-gradient(135deg, ${hexAlpha(colors.accent, 0.1)} 0 14px, transparent 14px 42px, ${hexAlpha(colors.second, 0.1)} 42px 56px, transparent 56px 84px)`,
    };
  }
  if (pattern === "glow") {
    /* Pale blue / pale yellow wash on light themes; full glow on dark. */
    const scale = colourLuminance(colors.bg) > 0.35 ? 0.45 : 1;
    return {
      backgroundImage:
        `radial-gradient(ellipse 90% 340px at 50% -80px, ${hexAlpha(colors.second, 0.35 * scale)}, transparent 70%), radial-gradient(ellipse 70% 300px at 85% 0%, ${hexAlpha(colors.accent, 0.22 * scale)}, transparent 70%)`,
    };
  }
  return {};
}

/* ---------------- audio ----------------
   Polyphonic tune steps: each entry in tuneNotes is one step, and a step
   can hold several notes at once — "C4" (legacy single piano note),
   "piano:C4+E4+G4" (a chord), "guitar:E2+G2+B2" (a strum),
   "drums:kick+hat" (hits together). Switching instrument between steps
   layers them, and playback sounds every note in a step together. */

type Instrument = "piano" | "guitar" | "drums" | "synth" | "bass";
const INSTRUMENTS: Array<{ id: Instrument; label: string }> = [
  { id: "piano", label: "Piano" },
  { id: "guitar", label: "Guitar" },
  { id: "drums", label: "Drums" },
  { id: "synth", label: "Synth" },
  { id: "bass", label: "Bass" },
];
const DRUM_PADS: Array<{ id: string; label: string }> = [
  { id: "kick", label: "Kick" },
  { id: "snare", label: "Snare" },
  { id: "hat", label: "Hi-hat" },
  { id: "openhat", label: "Open hat" },
  { id: "clap", label: "Clap" },
  { id: "tom", label: "Tom" },
  { id: "crash", label: "Crash" },
  { id: "shaker", label: "Shaker" },
];
const DRUM_LABEL: Record<string, string> = Object.fromEntries(
  DRUM_PADS.map((pad) => [pad.id, pad.label]),
);

/* The keyboard shows two octaves at once (C..B twice, plus the top C);
   the < > buttons shift the whole window an octave at a time. The
   window's lowest octave clamps to 2..4 so every key stays inside the
   C2..C6 range the server accepts — notes outside the window are
   untouched, just not shown until you shift back. */
const MIN_KEYBOARD_OCTAVE = 2;
const MAX_KEYBOARD_OCTAVE = 4;
const WHITE_NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"];
function keyboardWhiteKeys(baseOctave: number): string[] {
  const keys: string[] = [];
  for (const octave of [baseOctave, baseOctave + 1]) {
    for (const name of WHITE_NOTE_NAMES) keys.push(`${name}${octave}`);
  }
  keys.push(`C${baseOctave + 2}`);
  return keys;
}
function keyboardBlackKeys(baseOctave: number): Array<{ note: string; afterWhite: number }> {
  const keys: Array<{ note: string; afterWhite: number }> = [];
  for (let octaveIndex = 0; octaveIndex < 2; octaveIndex++) {
    const octave = baseOctave + octaveIndex;
    const offset = octaveIndex * 7;
    keys.push(
      { note: `C#${octave}`, afterWhite: offset },
      { note: `D#${octave}`, afterWhite: offset + 1 },
      { note: `F#${octave}`, afterWhite: offset + 3 },
      { note: `G#${octave}`, afterWhite: offset + 4 },
      { note: `A#${octave}`, afterWhite: offset + 5 },
    );
  }
  return keys;
}
const CHROMATIC = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function noteToMidi(note: string): number | null {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) return null;
  const semitone = CHROMATIC.indexOf(`${match[1]}${match[2]}`);
  if (semitone < 0) return null;
  return (Number(match[3]) + 1) * 12 + semitone;
}
function midiToNote(midi: number): string {
  const name = CHROMATIC[((midi % 12) + 12) % 12] ?? "C";
  return `${name}${Math.floor(midi / 12) - 1}`;
}
function noteFreq(note: string): number | null {
  const midi = noteToMidi(note);
  return midi === null ? null : 440 * Math.pow(2, (midi - 69) / 12);
}
function transpose(note: string, semitones: number): string {
  const midi = noteToMidi(note);
  return midi === null ? note : midiToNote(midi + semitones);
}

/* Step encoding (Gang, 2026-12-26 — rests + piano roll):
   - "rest"                       a silent step (a gap in the piano roll)
   - "C4" / "piano:C4+E4" / "guitar:E2" / "drums:kick+hat"
                                  the original forms, unchanged
   - "mix:piano:C4*8+~E4;guitar:G2*4;drums:kick"
                                  a piano-roll slice: several instruments
                                  sounding in the same step, "~" = a note
                                  tied over from an earlier step (still
                                  sounding, not re-struck), "*N" = the
                                  note's full length in 16th notes, so a
                                  long note sustains across later steps
                                  while shorter notes come and go.
   Old pieces and drafts parse exactly as before. */
const REST_STEP = "rest";
type StepNote = {
  instrument: Instrument;
  /** Which row of that instrument (1 = first; "piano#2" = second piano). */
  trackNo: number;
  note: string;
  tied: boolean;
  /** Full length in 16ths when the token carries one, else null. */
  len16: number | null;
};
function parseStepDetailed(step: string): { rest: boolean; notes: StepNote[] } {
  const trimmed = step.trim();
  if (trimmed.toLowerCase() === REST_STEP) return { rest: true, notes: [] };
  const groups: Array<{ instrument: Instrument; trackNo: number; tokens: string }> = [];
  const splitHead = (head: string): { instrument: Instrument; trackNo: number } | null => {
    const match = /^([a-z]+)(?:#(\d{1,2}))?$/.exec(head.trim().toLowerCase());
    if (!match) return null;
    const instrument = match[1] as Instrument;
    if (!INSTRUMENTS.some((i) => i.id === instrument)) return null;
    return { instrument, trackNo: match[2] ? Number(match[2]) : 1 };
  };
  if (trimmed.startsWith("mix:")) {
    for (const group of trimmed.slice(4).split(";")) {
      const colon = group.indexOf(":");
      if (colon <= 0) continue;
      const head = splitHead(group.slice(0, colon));
      if (head) groups.push({ ...head, tokens: group.slice(colon + 1) });
    }
  } else {
    const colon = trimmed.indexOf(":");
    const head = colon > 0 ? splitHead(trimmed.slice(0, colon)) : null;
    if (head) {
      groups.push({ ...head, tokens: trimmed.slice(colon + 1) });
    } else {
      groups.push({ instrument: "piano", trackNo: 1, tokens: trimmed });
    }
  }
  const notes: StepNote[] = [];
  for (const group of groups) {
    for (const token of group.tokens.split("+").filter(Boolean)) {
      const match = /^(~?)(.+?)(?:\*(\d+))?$/.exec(token.trim());
      if (!match) continue;
      notes.push({
        instrument: group.instrument,
        trackNo: group.trackNo,
        note: match[2] ?? "",
        tied: match[1] === "~",
        len16: match[3] ? Number(match[3]) : null,
      });
    }
  }
  return { rest: false, notes };
}
function encodeStep(instrument: Instrument, notes: string[]): string {
  if (instrument === "piano" && notes.length === 1) return notes[0] ?? "";
  return `${instrument}:${notes.join("+")}`;
}
function stepLabel(step: string): string {
  const { rest, notes } = parseStepDetailed(step);
  if (rest) return "Rest";
  const byTrack = new Map<string, { instrument: Instrument; trackNo: number; names: string[] }>();
  for (const n of notes) {
    const name = n.instrument === "drums" ? DRUM_LABEL[n.note] ?? n.note : n.note;
    const key = `${n.instrument}#${n.trackNo}`;
    const entry = byTrack.get(key) ?? { instrument: n.instrument, trackNo: n.trackNo, names: [] };
    entry.names.push(n.tied ? `${name}~` : name);
    byTrack.set(key, entry);
  }
  return [...byTrack.values()]
    .map(({ instrument, trackNo, names }) => {
      const joined = names.join("+");
      if (instrument === "piano" && trackNo === 1) return joined;
      const label = INSTRUMENTS.find((i) => i.id === instrument)?.label ?? instrument;
      return `${label}${trackNo > 1 ? ` ${trackNo}` : ""} ${joined}`;
    })
    .join(" · ");
}
function countTuneNotes(steps: string[]): number {
  // Rests and tied-over notes are not new notes.
  return steps.reduce(
    (sum, step) => sum + parseStepDetailed(step).notes.filter((n) => !n.tied).length,
    0,
  );
}

/* ---------------- per-instrument sequences ----------------
   Gang, 2026-12-26: every instrument gets its OWN sequence, shown
   as one row per instrument. Rows are added dynamically — the
   +🎸 popup adds any instrument (including another copy of one
   already there: Piano, Piano 2, …), and notes arriving from the
   sequence bank / chord ideas / a loaded tune create their rows
   too. A row can be deleted, its steps selected and copied, the
   selection (or whole row, or a banked sequence) pasted or used
   to fill the rest of a row by repeating, and a row or selection
   saved to the shared sequence bank.

   Tracks are the editing source of truth (saved in the draft);
   for playback/posting they compile to the existing step timeline
   — parallel rows sounding together become "mix:" slices, with
   duplicate instruments kept apart as "piano#2" groups. Old tunes
   rebuild into one row per instrument present. */
type TuneTrackStep = {
  /** Notes sounding together in this step; empty when rest. */
  notes: string[];
  duration: number;
  rest?: boolean;
};
type TuneTrack = {
  id: string;
  instrument: Instrument;
  /** Row number within its instrument (1, 2, …) — stable across deletes. */
  no: number;
  steps: TuneTrackStep[];
};
const MAX_TUNE_TRACKS = 12;
let tuneTrackSeq = 1;
function newTuneTrack(instrument: Instrument, tracks: TuneTrack[], steps: TuneTrackStep[] = []): TuneTrack {
  const no = tracks
    .filter((t) => t.instrument === instrument)
    .reduce((max, t) => Math.max(max, t.no), 0) + 1;
  return {
    id: `track-${instrument}-${no}-${tuneTrackSeq++}-${Math.random().toString(36).slice(2, 7)}`,
    instrument,
    no,
    steps,
  };
}
function defaultTuneTracks(): TuneTrack[] {
  return [{ id: "track-piano-1", instrument: "piano", no: 1, steps: [] }];
}
function trackLabel(track: TuneTrack): string {
  const label = INSTRUMENTS.find((i) => i.id === track.instrument)?.label ?? track.instrument;
  return track.no > 1 ? `${label} ${track.no}` : label;
}
function trackBeats(track: TuneTrack): number {
  return track.steps.reduce((sum, step) => sum + step.duration, 0);
}
function trackNoteCount(track: TuneTrack): number {
  return track.steps.reduce((sum, step) => sum + (step.rest ? 0 : step.notes.length), 0);
}
function cloneTrackSteps(steps: TuneTrackStep[]): TuneTrackStep[] {
  return steps.map((step) => ({ notes: [...step.notes], duration: step.duration, rest: step.rest }));
}

/** Parallel rows -> one step timeline (mix slices, tied sustains). */
function compileTuneTracks(tracks: TuneTrack[]): { steps: string[]; durations: number[] } {
  type Event = {
    key: string; instrument: Instrument; no: number; note: string;
    start16: number; len16: number;
  };
  const events: Event[] = [];
  let total16 = 0;
  for (const track of tracks) {
    let cursor16 = 0;
    for (const step of track.steps) {
      const len16 = Math.max(1, Math.round(step.duration * 4));
      if (!step.rest) {
        for (const note of step.notes) {
          events.push({
            key: `${track.instrument}#${track.no}`,
            instrument: track.instrument, no: track.no, note,
            start16: cursor16, len16,
          });
        }
      }
      cursor16 += len16;
    }
    total16 = Math.max(total16, cursor16);
  }
  if (total16 <= 0) return { steps: [], durations: [] };
  const boundaries = new Set<number>([0, total16]);
  for (const e of events) {
    boundaries.add(e.start16);
    if (e.instrument !== "drums") boundaries.add(Math.min(total16, e.start16 + e.len16));
  }
  const sorted = [...boundaries].sort((a, b) => a - b);
  const steps: string[] = [];
  const durations: number[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    const sliceStart = sorted[i] ?? 0;
    const sliceEnd = sorted[i + 1] ?? sliceStart;
    if (sliceEnd <= sliceStart) continue;
    const groups = new Map<string, { instrument: Instrument; no: number; tokens: string[] }>();
    for (const e of events) {
      const sounding = e.instrument === "drums"
        ? e.start16 === sliceStart
        : e.start16 < sliceEnd && e.start16 + e.len16 > sliceStart;
      if (!sounding) continue;
      const tied = e.instrument !== "drums" && e.start16 < sliceStart;
      const lengthMark =
        !tied && e.instrument !== "drums" && e.len16 !== sliceEnd - sliceStart
          ? `*${e.len16}` : "";
      const group = groups.get(e.key) ?? { instrument: e.instrument, no: e.no, tokens: [] };
      group.tokens.push(`${tied ? "~" : ""}${e.note}${lengthMark}`);
      groups.set(e.key, group);
    }
    let step: string;
    if (groups.size === 0) {
      step = REST_STEP;
    } else if (groups.size === 1) {
      const [group] = [...groups.values()];
      step = group && group.instrument === "piano" && group.no === 1 &&
          group.tokens.length === 1 && !group.tokens[0]?.includes("~") &&
          !group.tokens[0]?.includes("*")
        ? group.tokens[0] ?? REST_STEP
        : group
          ? `${group.instrument}${group.no > 1 ? `#${group.no}` : ""}:${group.tokens.join("+")}`
          : REST_STEP;
    } else {
      step = `mix:${[...groups.values()]
        .map((g) => `${g.instrument}${g.no > 1 ? `#${g.no}` : ""}:${g.tokens.join("+")}`)
        .join(";")}`;
    }
    const prev = steps[steps.length - 1];
    const mergeable = prev === step &&
      (step === REST_STEP || parseStepDetailed(step).notes.every((n) => n.tied));
    if (mergeable) {
      durations[durations.length - 1] =
        (durations[durations.length - 1] ?? 0) + (sliceEnd - sliceStart) / 4;
    } else {
      steps.push(step);
      durations.push((sliceEnd - sliceStart) / 4);
    }
  }
  return { steps, durations };
}

/** Step timeline -> rows: one per instrument row present in the
    steps (legacy tunes get one row per instrument), gaps become
    rests in that row so timing is preserved. */
function stepsToTuneTracks(steps: string[], durations: number[]): TuneTrack[] {
  type Event = { instrument: Instrument; no: number; note: string; start16: number; len16: number };
  const byKey = new Map<string, { instrument: Instrument; no: number; events: Event[] }>();
  let cursor16 = 0;
  steps.forEach((step, i) => {
    const step16 = Math.max(1, Math.round((durations[i] ?? 1) * 4));
    const { rest, notes } = parseStepDetailed(step);
    if (!rest) {
      for (const n of notes) {
        if (n.tied) continue;
        const key = `${n.instrument}#${n.trackNo}`;
        const entry = byKey.get(key) ?? { instrument: n.instrument, no: n.trackNo, events: [] };
        entry.events.push({
          instrument: n.instrument, no: n.trackNo, note: n.note,
          start16: cursor16, len16: Math.max(1, n.len16 ?? step16),
        });
        byKey.set(key, entry);
      }
    }
    cursor16 += step16;
  });
  const total16 = cursor16;
  if (byKey.size === 0) return defaultTuneTracks();
  const tracks: TuneTrack[] = [...byKey.values()]
    .sort((a, b) =>
      INSTRUMENTS.findIndex((i) => i.id === a.instrument) -
        INSTRUMENTS.findIndex((i) => i.id === b.instrument) || a.no - b.no)
    .map(({ instrument, no, events }) => {
      const trackSteps: TuneTrackStep[] = [];
      let cursor = 0;
      const starts = [...new Set(events.map((e) => e.start16))].sort((a, b) => a - b);
      starts.forEach((start, index) => {
        if (start > cursor) {
          trackSteps.push({ notes: [], duration: (start - cursor) / 4, rest: true });
          cursor = start;
        }
        const here = events.filter((e) => e.start16 === start);
        const nextStart = starts[index + 1];
        const longest = Math.max(...here.map((e) => e.len16));
        // A step runs until this row's next step (or its longest
        // note, for the last one) so starts stay exactly in place.
        const len16 = nextStart !== undefined
          ? Math.max(1, nextStart - start)
          : Math.max(1, longest);
        trackSteps.push({ notes: here.map((e) => e.note), duration: len16 / 4 });
        cursor = start + len16;
      });
      return {
        id: `track-${instrument}-${no}-${tuneTrackSeq++}`,
        instrument, no, steps: trackSteps,
      };
    });
  // Trailing silence in the timeline stays as a rest on the first row.
  const longest16 = Math.max(...tracks.map((t) => Math.round(trackBeats(t) * 4)));
  if (total16 > longest16 && tracks[0]) {
    tracks[0].steps.push({ notes: [], duration: (total16 - longest16) / 4, rest: true });
  }
  return tracks;
}

/** Draft tracks are untrusted JSON — keep only well-formed rows. */
function sanitiseTuneTracks(raw: unknown): TuneTrack[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TUNE_TRACKS) return null;
  const tracks: TuneTrack[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const t = item as Record<string, unknown>;
    const instrument = t.instrument as Instrument;
    if (!INSTRUMENTS.some((i) => i.id === instrument)) return null;
    if (typeof t.no !== "number" || t.no < 1 || t.no > 24) return null;
    if (!Array.isArray(t.steps) || t.steps.length > 512) return null;
    const steps: TuneTrackStep[] = [];
    for (const rawStep of t.steps) {
      if (!rawStep || typeof rawStep !== "object") return null;
      const st = rawStep as Record<string, unknown>;
      if (!Array.isArray(st.notes) || st.notes.some((n) => typeof n !== "string")) return null;
      if (typeof st.duration !== "number" || !(st.duration > 0) || st.duration > 96) return null;
      steps.push({
        notes: st.notes as string[],
        duration: st.duration,
        rest: st.rest === true || (st.notes as string[]).length === 0,
      });
    }
    tracks.push({
      id: typeof t.id === "string" && t.id ? t.id : `track-${instrument}-${t.no}-${tuneTrackSeq++}`,
      instrument, no: t.no, steps,
    });
  }
  return tracks.length > 0 ? tracks : null;
}

/** One row/selection as bankable step strings + durations. */
function trackStepsToBank(
  instrument: Instrument,
  steps: TuneTrackStep[],
): { steps: string[]; durations: number[] } {
  return {
    steps: steps.map((step) =>
      step.rest || step.notes.length === 0
        ? REST_STEP
        : encodeStep(instrument, step.notes)),
    durations: steps.map((step) => step.duration),
  };
}
/** Banked step strings back to row steps for that instrument. */
function bankToTrackSteps(steps: string[], durations: number[]): TuneTrackStep[] {
  return steps.map((step, i) => {
    const { rest, notes } = parseStepDetailed(step);
    return {
      notes: rest ? [] : notes.filter((n) => !n.tied).map((n) => n.note),
      duration: durations[i] ?? 1,
      rest,
    };
  });
}

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
function ensureAudio(): AudioContext {
  audioCtx ??= new AudioContext();
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}
function getNoise(ctx: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function playTone(note: string, when = 0, dur = 0.55, instrument: Instrument = "piano") {
  const freq = noteFreq(note);
  if (!freq) return;
  const ctx = ensureAudio();
  const t = ctx.currentTime + when;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  const osc = ctx.createOscillator();
  osc.frequency.value = freq;

  if (instrument === "guitar") {
    // Plucked string: bright attack that dulls as it rings out.
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + Math.min(dur, 1.2));
    osc.type = "sawtooth";
    osc.connect(filter).connect(gain);
    const ring = Math.max(dur, 0.7);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    osc.start(t);
    osc.stop(t + ring + 0.05);
    return;
  }
  if (instrument === "synth") {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    osc.type = "sawtooth";
    osc.connect(filter).connect(gain);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    gain.gain.setValueAtTime(0.16, t + Math.max(0.03, dur - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return;
  }
  if (instrument === "bass") {
    osc.type = "sine";
    const harm = ctx.createOscillator();
    harm.type = "triangle";
    harm.frequency.value = freq * 2;
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.25;
    osc.connect(gain);
    harm.connect(harmGain).connect(gain);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.34, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.4));
    osc.start(t);
    harm.start(t);
    osc.stop(t + Math.max(dur, 0.4) + 0.05);
    harm.stop(t + Math.max(dur, 0.4) + 0.05);
    return;
  }
  // Piano: triangle body with a soft harmonic on top.
  osc.type = "triangle";
  const harm = ctx.createOscillator();
  harm.type = "sine";
  harm.frequency.value = freq * 2;
  const harmGain = ctx.createGain();
  harmGain.gain.value = 0.18;
  osc.connect(gain);
  harm.connect(harmGain).connect(gain);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.3, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.5));
  osc.start(t);
  harm.start(t);
  osc.stop(t + Math.max(dur, 0.5) + 0.05);
  harm.stop(t + Math.max(dur, 0.5) + 0.05);
}

function playDrum(pad: string, when = 0) {
  const ctx = ensureAudio();
  const t = ctx.currentTime + when;
  const noise = (dur: number, type: BiquadFilterType, freq: number, peak: number, at = t) => {
    const src = ctx.createBufferSource();
    src.buffer = getNoise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(at);
    src.stop(at + dur + 0.02);
  };
  const tone = (from: number, to: number, dur: number, peak: number) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  switch (pad) {
    case "kick": tone(150, 45, 0.28, 0.55); break;
    case "snare": noise(0.16, "bandpass", 1800, 0.32); tone(190, 120, 0.09, 0.14); break;
    case "hat": noise(0.05, "highpass", 7500, 0.16); break;
    case "openhat": noise(0.35, "highpass", 7500, 0.15); break;
    case "clap":
      noise(0.05, "bandpass", 1200, 0.26, t);
      noise(0.05, "bandpass", 1200, 0.26, t + 0.03);
      noise(0.16, "bandpass", 1200, 0.3, t + 0.06);
      break;
    case "tom": tone(165, 82, 0.32, 0.36); break;
    case "crash": noise(0.9, "highpass", 5500, 0.2); break;
    case "shaker": noise(0.09, "highpass", 6500, 0.12); break;
    default: break;
  }
}

/** Every note starting in a step sounds together (guitar strums a hair
    apart). Rests are silent; tied notes keep sounding from their start
    step, whose "*N" length sets how long they sustain. */
function playStep(step: string, when = 0, dur = 0.55, beatSecs = 0.55) {
  const { rest, notes } = parseStepDetailed(step);
  if (rest) return;
  let strumIndex = 0;
  for (const n of notes) {
    if (n.tied) continue;
    if (n.instrument === "drums") {
      playDrum(n.note, when);
    } else {
      const noteDur =
        n.len16 !== null
          ? Math.max(0.12, (n.len16 / 4) * beatSecs * 0.97)
          : dur;
      playTone(
        n.note,
        when + (n.instrument === "guitar" ? strumIndex * 0.014 : 0),
        noteDur,
        n.instrument,
      );
    }
    strumIndex += 1;
  }
}
function playSequence(steps: string[], tempo = 110, durations?: number[]) {
  const beat = 60 / tempo; // tempo is BPM: seconds per beat
  let cursor = 0;
  steps.forEach((step, i) => {
    const beats = durations?.[i] ?? 1;
    playStep(step, cursor, Math.max(0.15, beats * beat * 0.95), beat);
    cursor += beats * beat;
  });
  return cursor * 1000;
}

/* Tune-maker scales: tempo presets for the dropdown (the BPM scale slider
   can land anywhere between), note durations in beats for the duration
   dropdown + scale, and 4-beat bars the tune is written across. */
const TEMPO_PRESETS: Array<{ name: string; bpm: number }> = [
  { name: "Largo", bpm: 50 },
  { name: "Andante", bpm: 76 },
  { name: "Moderato", bpm: 108 },
  { name: "Allegro", bpm: 132 },
  { name: "Vivace", bpm: 160 },
  { name: "Presto", bpm: 184 },
];
const NOTE_DURATIONS: Array<{ name: string; beats: number; symbol: string }> = [
  { name: "Sixteenth note", beats: 0.25, symbol: "1/16" },
  { name: "Eighth note", beats: 0.5, symbol: "1/8" },
  { name: "Quarter note", beats: 1, symbol: "¼" },
  { name: "Dotted quarter note", beats: 1.5, symbol: "3/8" },
  { name: "Half note", beats: 2, symbol: "½" },
  { name: "Dotted half note", beats: 3, symbol: "¾" },
  { name: "Whole note", beats: 4, symbol: "1" },
];
const BEATS_PER_BAR = 4;
const MAX_TUNE_BARS = 16;

function formatBeats(beats: number): string {
  const whole = Math.floor(beats);
  const frac = beats - whole;
  const fracText = frac === 0.25 ? "¼" : frac === 0.5 ? "½" : frac === 0.75 ? "¾" : "";
  if (whole === 0) return fracText || "0";
  return fracText ? `${whole}${fracText}` : `${whole}`;
}
function beatWord(beats: number): string {
  return beats <= 1 ? `${formatBeats(beats)} beat` : `${formatBeats(beats)} beats`;
}
function totalBeats(durations: number[]): number {
  return durations.reduce((sum, d) => sum + d, 0);
}
/** Notes grouped into their bars, by the beat each note starts on. */
function groupIntoBars(
  notes: string[],
  durations: number[],
  bars: number,
  beatsPerBar: number = BEATS_PER_BAR,
): Array<Array<{ note: string; beats: number; index: number }>> {
  const grouped: Array<Array<{ note: string; beats: number; index: number }>> = Array.from(
    { length: Math.max(1, bars) },
    () => [],
  );
  let cursor = 0;
  notes.forEach((note, index) => {
    const beats = durations[index] ?? 1;
    const bar = Math.min(grouped.length - 1, Math.floor(cursor / beatsPerBar));
    grouped[bar]?.push({ note, beats, index });
    cursor += beats;
  });
  return grouped;
}
/** "C4+E4 · Drums Kick+Hat | G4 (2 beats)" — bars separated by bar lines. */
function tuneSummary(
  notes: string[],
  durations: number[],
  bars: number,
  beatsPerBar: number = BEATS_PER_BAR,
): string {
  return groupIntoBars(notes, durations, bars, beatsPerBar)
    .filter((bar) => bar.length > 0)
    .map((bar) =>
      bar
        .map(({ note, beats }) =>
          beats === 1 ? stepLabel(note) : `${stepLabel(note)} (${beatWord(beats)})`,
        )
        .join(" · "),
    )
    .join("  |  ");
}

/* ---------------- piano roll ----------------
   The roll edits the same tune the step sequencer shows: steps are
   flattened to note events (start/length in 16ths) on open, and every
   edit is written back as steps — gaps become rests, overlapping or
   sustained notes become tied "mix:" slices. One source of truth. */
type RollEvent = {
  id: number;
  instrument: Instrument;
  /** Instrument row this note belongs to (Piano 2 = piano, 2). */
  trackNo: number;
  note: string;
  start16: number;
  len16: number;
};
let rollEventSeq = 1;
const ROLL_MIN_MIDI = 36; // C2
const ROLL_MAX_MIDI = 84; // C6
const ROLL_ROW_H = 26;
const ROLL_LABEL_W = 58;
const ROLL_COLORS: Record<Instrument, string> = {
  piano: "#4A6FA5",
  guitar: "#C9A227",
  drums: "#F2D675",
  synth: "#5B6B7C",
  bass: "#35507A",
};

function stepsToRollEvents(steps: string[], durations: number[]): RollEvent[] {
  const events: RollEvent[] = [];
  let cursor16 = 0;
  steps.forEach((step, i) => {
    const step16 = Math.max(1, Math.round((durations[i] ?? 1) * 4));
    const { rest, notes } = parseStepDetailed(step);
    if (!rest) {
      for (const n of notes) {
        if (n.tied) continue;
        events.push({
          id: rollEventSeq++,
          instrument: n.instrument,
          trackNo: n.trackNo,
          note: n.note,
          start16: cursor16,
          // A drum hit is a moment, however long its step was.
          len16: n.instrument === "drums" ? 1 : Math.max(1, n.len16 ?? step16),
        });
      }
    }
    cursor16 += step16;
  });
  return events;
}

function rollEventsToSteps(
  events: RollEvent[],
  total16: number,
): { steps: string[]; durations: number[] } {
  const end16 = events.reduce((max, e) => Math.max(max, e.start16 + e.len16), 0);
  const total = Math.max(total16, end16);
  if (total <= 0) return { steps: [], durations: [] };
  const boundaries = new Set<number>([0, total]);
  for (const e of events) {
    boundaries.add(Math.min(total, Math.max(0, e.start16)));
    if (e.instrument !== "drums") {
      boundaries.add(Math.min(total, Math.max(0, e.start16 + e.len16)));
    }
  }
  const sorted = [...boundaries].sort((a, b) => a - b);
  const steps: string[] = [];
  const durations: number[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    const sliceStart = sorted[i] ?? 0;
    const sliceEnd = sorted[i + 1] ?? sliceStart;
    if (sliceEnd <= sliceStart) continue;
    const groups = new Map<string, { instrument: Instrument; trackNo: number; tokens: string[] }>();
    const addToken = (instrument: Instrument, trackNo: number, token: string) => {
      const key = `${instrument}#${trackNo}`;
      const group = groups.get(key) ?? { instrument, trackNo, tokens: [] };
      group.tokens.push(token);
      groups.set(key, group);
    };
    for (const e of events) {
      if (e.instrument === "drums") {
        if (e.start16 === sliceStart) addToken("drums", e.trackNo, e.note);
      } else if (e.start16 < sliceEnd && e.start16 + e.len16 > sliceStart) {
        const tied = e.start16 < sliceStart;
        const lengthMark =
          !tied && e.len16 !== sliceEnd - sliceStart ? `*${e.len16}` : "";
        addToken(e.instrument, e.trackNo, `${tied ? "~" : ""}${e.note}${lengthMark}`);
      }
    }
    let step: string;
    if (groups.size === 0) {
      step = REST_STEP;
    } else if (groups.size === 1) {
      const [group] = [...groups.values()];
      const tokens = group?.tokens ?? [];
      step =
        group?.instrument === "piano" && group.trackNo === 1 && tokens.length === 1 &&
          !tokens[0]?.includes("~") && !tokens[0]?.includes("*")
          ? tokens[0] ?? REST_STEP
          : group
            ? `${group.instrument}${group.trackNo > 1 ? `#${group.trackNo}` : ""}:${tokens.join("+")}`
            : REST_STEP;
    } else {
      step = `mix:${[...groups.values()]
        .map((g) => `${g.instrument}${g.trackNo > 1 ? `#${g.trackNo}` : ""}:${g.tokens.join("+")}`)
        .join(";")}`;
    }
    // Merge neighbouring rests / fully-tied slices into one longer step;
    // repeated struck notes never merge.
    const prev = steps[steps.length - 1];
    const mergeable =
      prev === step &&
      (step === REST_STEP ||
        parseStepDetailed(step).notes.every((n) => n.tied));
    if (mergeable) {
      durations[durations.length - 1] =
        (durations[durations.length - 1] ?? 0) + (sliceEnd - sliceStart) / 4;
    } else {
      steps.push(step);
      durations.push((sliceEnd - sliceStart) / 4);
    }
  }
  return { steps, durations };
}

function PianoRollModal({
  steps,
  durations,
  capacityBeats,
  beatsPerBar,
  tempo,
  instrument,
  trackNo = 1,
  defaultLen16,
  baseOctave,
  setBaseOctave,
  onChange,
  onClose,
}: {
  steps: string[];
  durations: number[];
  capacityBeats: number;
  beatsPerBar: number;
  tempo: number;
  instrument: Instrument;
  /** Row new notes land on (the active instrument row). */
  trackNo?: number;
  defaultLen16: number;
  baseOctave: number;
  setBaseOctave: (octave: number) => void;
  onChange: (steps: string[], durations: number[]) => void;
  onClose: () => void;
}) {
  const capacity16 = Math.max(16, Math.round(capacityBeats * 4));
  const [events, setEvents] = useState<RollEvent[]>(() =>
    stepsToRollEvents(steps, durations),
  );
  const [total16, setTotal16] = useState(() =>
    Math.round(totalBeats(durations) * 4),
  );
  const [selected, setSelected] = useState<number[]>([]);
  const [cellW, setCellW] = useState(28);
  const [mode, setMode] = useState<"select" | "scroll">("select");
  const [marquee, setMarquee] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [showDrums] = useState(
    () =>
      instrument === "drums" ||
      steps.some((s) =>
        parseStepDetailed(s).notes.some((n) => n.instrument === "drums"),
      ),
  );
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const totalRef = useRef(total16);
  totalRef.current = total16;

  type Drag = {
    kind: "move" | "resize" | "marquee" | "tap";
    pointerId: number;
    startX: number;
    startY: number;
    orig: RollEvent[];
    ids: number[];
    moved: boolean;
    additive: boolean;
  };
  const dragRef = useRef<Drag | null>(null);

  const pitchedRows = ROLL_MAX_MIDI - ROLL_MIN_MIDI + 1;
  const rows: Array<{
    key: string;
    label: string;
    midi: number | null;
    drum: string | null;
    black: boolean;
  }> = [];
  for (let midi = ROLL_MAX_MIDI; midi >= ROLL_MIN_MIDI; midi--) {
    const note = midiToNote(midi);
    rows.push({
      key: note,
      label: note,
      midi,
      drum: null,
      black: note.includes("#"),
    });
  }
  if (showDrums) {
    for (const pad of DRUM_PADS) {
      rows.push({
        key: `drum-${pad.id}`,
        label: pad.label,
        midi: null,
        drum: pad.id,
        black: false,
      });
    }
  }
  const gridW = capacity16 * cellW;
  const gridH = rows.length * ROLL_ROW_H;

  const rowOfEvent = (e: RollEvent): number => {
    if (e.instrument === "drums") {
      const index = DRUM_PADS.findIndex((p) => p.id === e.note);
      return pitchedRows + Math.max(0, index);
    }
    const midi = noteToMidi(e.note) ?? 60;
    return ROLL_MAX_MIDI - midi;
  };

  /** Local preview during a drag; commit writes back to the tune. */
  const applyEvents = (next: RollEvent[], commit: boolean) => {
    setEvents(next);
    eventsRef.current = next;
    if (commit) {
      const end = next.reduce((max, e) => Math.max(max, e.start16 + e.len16), 0);
      const nextTotal = Math.max(totalRef.current, end);
      setTotal16(nextTotal);
      totalRef.current = nextTotal;
      const converted = rollEventsToSteps(next, nextTotal);
      onChange(converted.steps, converted.durations);
    }
  };

  const gridPoint = (clientX: number, clientY: number) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const previewEvent = (e: RollEvent) => {
    if (e.instrument === "drums") playDrum(e.note);
    else playTone(e.note, 0, Math.max(0.15, (e.len16 / 4) * (60 / tempo)), e.instrument);
  };

  const addNoteAt = (x: number, y: number) => {
    const start16 = Math.min(
      capacity16 - 1,
      Math.max(0, Math.floor(x / cellW)),
    );
    const rowIndex = Math.min(
      rows.length - 1,
      Math.max(0, Math.floor(y / ROLL_ROW_H)),
    );
    const row = rows[rowIndex];
    if (!row) return;
    const isDrum = row.drum !== null;
    const noteInstrument: Instrument = isDrum
      ? "drums"
      : instrument === "drums"
        ? "piano"
        : instrument;
    const noteTrackNo =
      noteInstrument === instrument ? trackNo : 1;
    const note = isDrum ? row.drum ?? "kick" : row.label;
    const existing = eventsRef.current.find(
      (e) =>
        e.instrument === noteInstrument &&
        e.trackNo === noteTrackNo &&
        e.note === note &&
        e.start16 === start16,
    );
    if (existing) {
      setSelected([existing.id]);
      previewEvent(existing);
      return;
    }
    const len16 = isDrum
      ? 1
      : Math.min(Math.max(1, defaultLen16), capacity16 - start16);
    const created: RollEvent = {
      id: rollEventSeq++,
      instrument: noteInstrument,
      trackNo: noteTrackNo,
      note,
      start16,
      len16,
    };
    applyEvents([...eventsRef.current, created], true);
    setSelected([created.id]);
    previewEvent(created);
  };

  const clampMove = (orig: RollEvent[], ids: number[], d16: number, dRows: number) => {
    const moving = orig.filter((e) => ids.includes(e.id));
    if (moving.length === 0) return { d16: 0, dRows: 0 };
    const minStart = Math.min(...moving.map((e) => e.start16));
    const maxEnd = Math.max(...moving.map((e) => e.start16 + e.len16));
    const clamped16 = Math.min(
      capacity16 - maxEnd,
      Math.max(-minStart, d16),
    );
    let minRows = -Infinity;
    let maxRows = Infinity;
    for (const e of moving) {
      const row = rowOfEvent(e);
      if (e.instrument === "drums") {
        minRows = Math.max(minRows, pitchedRows - row);
        maxRows = Math.min(maxRows, pitchedRows + DRUM_PADS.length - 1 - row);
      } else {
        minRows = Math.max(minRows, -row);
        maxRows = Math.min(maxRows, pitchedRows - 1 - row);
      }
    }
    const clampedRows = Math.min(maxRows, Math.max(minRows, dRows));
    return { d16: clamped16, dRows: clampedRows };
  };

  const movedEvents = (drag: Drag, x: number, y: number): RollEvent[] => {
    const rawD16 = Math.round((x - drag.startX) / cellW);
    const rawDRows = Math.round((y - drag.startY) / ROLL_ROW_H);
    const { d16, dRows } = clampMove(drag.orig, drag.ids, rawD16, rawDRows);
    drag.moved = drag.moved || d16 !== 0 || dRows !== 0;
    return drag.orig.map((e) => {
      if (!drag.ids.includes(e.id)) return e;
      if (e.instrument === "drums") {
        const index = DRUM_PADS.findIndex((p) => p.id === e.note);
        const nextPad = DRUM_PADS[Math.max(0, Math.min(DRUM_PADS.length - 1, index + dRows))];
        return { ...e, start16: e.start16 + d16, note: nextPad?.id ?? e.note };
      }
      const midi = (noteToMidi(e.note) ?? 60) - dRows;
      return { ...e, start16: e.start16 + d16, note: midiToNote(midi) };
    });
  };

  const resizedEvents = (drag: Drag, x: number): RollEvent[] => {
    const moving = drag.orig.filter((e) => drag.ids.includes(e.id));
    if (moving.length === 0) return drag.orig;
    const rawD = Math.round((x - drag.startX) / cellW);
    const minLen = Math.min(...moving.map((e) => e.len16));
    const maxEnd = Math.max(...moving.map((e) => e.start16 + e.len16));
    const d = Math.min(capacity16 - maxEnd, Math.max(1 - minLen, rawD));
    drag.moved = drag.moved || d !== 0;
    return drag.orig.map((e) =>
      drag.ids.includes(e.id) ? { ...e, len16: Math.max(1, e.len16 + d) } : e,
    );
  };

  const onGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== undefined && e.button !== 0) return;
    const { x, y } = gridPoint(e.clientX, e.clientY);
    if (mode === "scroll") {
      // Let the grid scroll natively; a still tap still adds a note.
      dragRef.current = {
        kind: "tap",
        pointerId: e.pointerId,
        startX: x,
        startY: y,
        orig: eventsRef.current,
        ids: [],
        moved: false,
        additive: e.shiftKey,
      };
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: "marquee",
      pointerId: e.pointerId,
      startX: x,
      startY: y,
      orig: eventsRef.current,
      ids: [],
      moved: false,
      additive: e.shiftKey || e.metaKey,
    };
    setMarquee({ x1: x, y1: y, x2: x, y2: y });
  };

  const onGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const { x, y } = gridPoint(e.clientX, e.clientY);
    if (drag.kind === "marquee") {
      if (Math.abs(x - drag.startX) > 6 || Math.abs(y - drag.startY) > 6) {
        drag.moved = true;
      }
      setMarquee({ x1: drag.startX, y1: drag.startY, x2: x, y2: y });
    } else if (drag.kind === "tap") {
      if (Math.abs(x - drag.startX) > 8 || Math.abs(y - drag.startY) > 8) {
        drag.moved = true;
      }
    }
  };

  const onGridPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    const { x, y } = gridPoint(e.clientX, e.clientY);
    if (drag.kind === "tap") {
      if (!drag.moved) addNoteAt(x, y);
      return;
    }
    if (drag.kind !== "marquee") return;
    setMarquee(null);
    if (!drag.moved) {
      addNoteAt(x, y);
      return;
    }
    const left = Math.min(drag.startX, x);
    const right = Math.max(drag.startX, x);
    const top = Math.min(drag.startY, y);
    const bottom = Math.max(drag.startY, y);
    const hit = eventsRef.current
      .filter((ev) => {
        const evLeft = ev.start16 * cellW;
        const evRight = (ev.start16 + ev.len16) * cellW;
        const evTop = rowOfEvent(ev) * ROLL_ROW_H;
        const evBottom = evTop + ROLL_ROW_H;
        return evLeft < right && evRight > left && evTop < bottom && evBottom > top;
      })
      .map((ev) => ev.id);
    setSelected(
      drag.additive
        ? [...new Set([...selectedRef.current, ...hit])]
        : hit,
    );
  };

  const beginNoteDrag = (
    e: React.PointerEvent<HTMLElement>,
    event: RollEvent,
    kind: "move" | "resize",
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (e.button !== undefined && e.button !== 0) return;
    const additive = e.shiftKey || e.metaKey;
    let ids: number[];
    if (additive && kind === "move") {
      if (selectedRef.current.includes(event.id)) {
        setSelected(selectedRef.current.filter((id) => id !== event.id));
        return;
      }
      ids = [...selectedRef.current, event.id];
      setSelected(ids);
    } else if (selectedRef.current.includes(event.id)) {
      ids = selectedRef.current;
    } else {
      ids = [event.id];
      setSelected(ids);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = gridPoint(e.clientX, e.clientY);
    dragRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: x,
      startY: y,
      orig: eventsRef.current,
      ids,
      moved: false,
      additive,
    };
  };

  const onNotePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.kind !== "move" && drag.kind !== "resize") return;
    const { x, y } = gridPoint(e.clientX, e.clientY);
    applyEvents(
      drag.kind === "move" ? movedEvents(drag, x, y) : resizedEvents(drag, x),
      false,
    );
  };

  const onNotePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (drag.moved) {
      applyEvents(eventsRef.current, true);
      const first = eventsRef.current.find((ev) => drag.ids.includes(ev.id));
      if (first) previewEvent(first);
    }
  };

  const onDragCancel = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setMarquee(null);
    if (drag && (drag.kind === "move" || drag.kind === "resize")) {
      applyEvents(drag.orig, false);
    }
  };

  const deleteSelected = () => {
    if (selectedRef.current.length === 0) return;
    applyEvents(
      eventsRef.current.filter((e) => !selectedRef.current.includes(e.id)),
      true,
    );
    setSelected([]);
  };

  const nudgeSelected = (d16: number, dRows: number, resize: boolean) => {
    const ids = selectedRef.current;
    if (ids.length === 0) return;
    const drag: Drag = {
      kind: resize ? "resize" : "move",
      pointerId: -1,
      startX: 0,
      startY: 0,
      orig: eventsRef.current,
      ids,
      moved: false,
      additive: false,
    };
    const next = resize
      ? resizedEvents(drag, d16 * cellW)
      : movedEvents(drag, d16 * cellW, dRows * ROLL_ROW_H);
    applyEvents(next, true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedRef.current.length > 0) setSelected([]);
        else onClose();
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedRef.current.length > 0
      ) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key.startsWith("Arrow") && selectedRef.current.length > 0) {
        e.preventDefault();
        if (e.key === "ArrowLeft") nudgeSelected(-1, 0, e.shiftKey);
        else if (e.key === "ArrowRight") nudgeSelected(1, 0, e.shiftKey);
        else if (e.key === "ArrowUp") nudgeSelected(0, -1, false);
        else if (e.key === "ArrowDown") nudgeSelected(0, 1, false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cellW, capacity16]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const scrollToOctave = (octave: number) => {
    const topMidi = (octave + 3) * 12; // C of the window's top octave + 1
    const row = Math.max(0, ROLL_MAX_MIDI - Math.min(ROLL_MAX_MIDI, topMidi));
    if (scrollRef.current) {
      scrollRef.current.scrollTop = Math.max(0, row * ROLL_ROW_H - 8);
    }
  };

  useEffect(() => {
    scrollToOctave(baseOctave);
    // Only on open: later octave shifts scroll from the buttons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shiftOctave = (delta: number) => {
    const next = Math.min(
      MAX_KEYBOARD_OCTAVE,
      Math.max(MIN_KEYBOARD_OCTAVE, baseOctave + delta),
    );
    setBaseOctave(next);
    scrollToOctave(next);
  };

  const playRoll = () => {
    const converted = rollEventsToSteps(eventsRef.current, totalRef.current);
    if (converted.steps.length === 0) return;
    setPlaying(true);
    const ms = playSequence(converted.steps, tempo, converted.durations);
    window.setTimeout(() => setPlaying(false), ms + 200);
  };

  const barCount = Math.max(1, Math.round(capacityBeats / beatsPerBar));
  const toolBtn =
    "inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm font-semibold text-[var(--text)] disabled:opacity-85 disabled:saturate-50";

  // Portal to <body> so the modal sits above the floating Save/Help
  // buttons instead of inside the tune maker's stacking context.
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black/85 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Piano roll editor"
    >
      <div className="mx-auto flex h-full max-w-6xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold leading-none">
            <Piano size={22} className="text-[var(--accent)]" /> Piano roll
          </h3>
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Piano roll octave range"
          >
            <button
              type="button"
              aria-label="Shift piano roll octave range down"
              disabled={baseOctave <= MIN_KEYBOARD_OCTAVE}
              onClick={() => shiftOctave(-1)}
              className={toolBtn}
            >
              <ChevronLeft size={16} />
            </button>
            <span
              className="min-w-[4.6rem] text-center text-sm font-bold"
              aria-live="polite"
            >
              C{baseOctave}–C{baseOctave + 2}
            </span>
            <button
              type="button"
              aria-label="Shift piano roll octave range up"
              disabled={baseOctave >= MAX_KEYBOARD_OCTAVE}
              onClick={() => shiftOctave(1)}
              className={toolBtn}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Piano roll zoom">
            <button
              type="button"
              aria-label="Zoom piano roll out"
              disabled={cellW <= 16}
              onClick={() => setCellW((w) => Math.max(16, w - 6))}
              className={toolBtn}
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              aria-label="Zoom piano roll in"
              disabled={cellW >= 46}
              onClick={() => setCellW((w) => Math.min(46, w + 6))}
              className={toolBtn}
            >
              <Plus size={15} />
            </button>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Piano roll drag mode">
            <button
              type="button"
              aria-pressed={mode === "select"}
              aria-label="Select mode — drag empty grid to highlight notes"
              onClick={() => setMode("select")}
              className={toolBtn}
              style={
                mode === "select"
                  ? { background: "linear-gradient(90deg, var(--accent), var(--accent-red))", color: "var(--on-accent)" }
                  : undefined
              }
            >
              <Move size={15} /> Select
            </button>
            <button
              type="button"
              aria-pressed={mode === "scroll"}
              aria-label="Scroll mode — drag empty grid to scroll"
              onClick={() => setMode("scroll")}
              className={toolBtn}
              style={
                mode === "scroll"
                  ? { background: "linear-gradient(90deg, var(--accent-red), var(--accent))", color: "var(--on-accent)" }
                  : undefined
              }
            >
              <Hand size={15} /> Scroll
            </button>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Play tune from piano roll"
              disabled={events.length === 0 || playing}
              onClick={playRoll}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--accent-red)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
            >
              <Play size={15} /> {playing ? "Playing…" : "Play"}
            </button>
            <button
              type="button"
              aria-label="Delete selected notes"
              disabled={selected.length === 0}
              onClick={deleteSelected}
              className={toolBtn}
            >
              <Trash2 size={15} /> Delete
              {selected.length > 0 ? ` ${selected.length}` : ""}
            </button>
            <button
              type="button"
              aria-label="Close piano roll"
              onClick={onClose}
              className={toolBtn}
            >
              <X size={16} /> Done
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-xs text-[var(--dim)] sm:text-sm" aria-live="polite">
          {selected.length > 0
            ? `${selected.length} ${selected.length === 1 ? "note" : "notes"} selected — drag any selected note to move them together, drag a right-edge handle to resize them together.`
            : "Tap empty grid to add a note. Drag a note to move it, drag its right edge to make it longer. In Select mode, drag empty grid to highlight a group. Everything snaps to 16ths; gaps are rests."}
        </p>

        <div
          ref={scrollRef}
          className="mt-2 min-h-0 flex-1 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-2)]"
          aria-label="Piano roll grid, scrollable"
        >
          <div style={{ width: ROLL_LABEL_W + gridW }}>
            {/* Bar ruler */}
            <div className="sticky top-0 z-30 flex h-7 bg-[var(--surface)]">
              <div
                className="sticky left-0 z-40 flex shrink-0 items-center justify-center border-b border-r border-[var(--border)] bg-[var(--surface)] text-[10px] font-bold text-[var(--dim)]"
                style={{ width: ROLL_LABEL_W }}
              >
                note · bar
              </div>
              <div className="relative shrink-0 border-b border-[var(--border)]" style={{ width: gridW }}>
                {Array.from({ length: barCount }, (_, bar) => (
                  <span
                    key={bar}
                    className="absolute top-1 text-[11px] font-bold text-[var(--dim)]"
                    style={{ left: bar * beatsPerBar * 4 * cellW + 4 }}
                  >
                    {bar + 1}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex">
              {/* Note keys down the left edge */}
              <div
                className="sticky left-0 z-20 shrink-0 bg-[var(--surface)]"
                style={{ width: ROLL_LABEL_W }}
                aria-label="Piano keys"
              >
                {rows.map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    aria-label={
                      row.drum
                        ? `Preview drum ${row.label}`
                        : `Preview note ${row.label}`
                    }
                    onClick={() => {
                      if (row.drum) playDrum(row.drum);
                      else
                        playTone(
                          row.label,
                          0,
                          0.5,
                          instrument === "drums" ? "piano" : instrument,
                        );
                    }}
                    className="flex w-full items-center justify-between border-b border-r border-[var(--border)] px-1.5 text-[11px] font-bold"
                    style={{
                      height: ROLL_ROW_H,
                      minHeight: ROLL_ROW_H,
                      background: row.drum
                        ? "#FBF0BE"
                        : row.black
                          ? "#2B3440"
                          : "#F7F9FB",
                      color: row.drum
                        ? "#7A5C00"
                        : row.black
                          ? "#F2D675"
                          : "#2B3440",
                    }}
                  >
                    <span className="truncate">{row.label}</span>
                    {!row.drum && row.label.startsWith("C") && !row.black ? (
                      <span aria-hidden="true">●</span>
                    ) : null}
                  </button>
                ))}
              </div>

              {/* The grid */}
              <div
                ref={gridRef}
                data-piano-roll-grid=""
                data-cell-w={cellW}
                data-row-h={ROLL_ROW_H}
                role="application"
                aria-label={`Piano roll grid, ${capacity16} sixteenth-note columns. Tap to add a note, drag notes to move them.`}
                className={`relative shrink-0 select-none ${mode === "select" ? "touch-none" : ""}`}
                style={{
                  width: gridW,
                  height: gridH,
                  backgroundImage: [
                    `repeating-linear-gradient(90deg, rgba(74,111,165,0.5) 0 2px, transparent 2px ${cellW * beatsPerBar * 4}px)`,
                    `repeating-linear-gradient(90deg, rgba(43,52,64,0.22) 0 1px, transparent 1px ${cellW * 4}px)`,
                    `repeating-linear-gradient(90deg, rgba(43,52,64,0.09) 0 1px, transparent 1px ${cellW}px)`,
                    `repeating-linear-gradient(0deg, rgba(43,52,64,0.12) 0 1px, transparent 1px ${ROLL_ROW_H}px)`,
                  ].join(", "),
                }}
                onPointerDown={onGridPointerDown}
                onPointerMove={onGridPointerMove}
                onPointerUp={onGridPointerUp}
                onPointerCancel={onDragCancel}
              >
                {rows.map((row, i) =>
                  row.black || row.drum ? (
                    <div
                      key={row.key}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 w-full"
                      style={{
                        top: i * ROLL_ROW_H,
                        height: ROLL_ROW_H,
                        background: row.drum
                          ? "rgba(242,214,117,0.35)"
                          : "rgba(43,52,64,0.08)",
                      }}
                    />
                  ) : null,
                )}
                {events.map((event) => {
                  const isSelected = selected.includes(event.id);
                  const width = Math.max(14, event.len16 * cellW - 2);
                  const label =
                    event.instrument === "drums"
                      ? DRUM_LABEL[event.note] ?? event.note
                      : event.note;
                  return (
                    <div
                      key={event.id}
                      role="button"
                      tabIndex={0}
                      data-roll-note=""
                      data-note={event.note}
                      data-instrument={event.instrument}
                      data-track-no={event.trackNo}
                      data-start16={event.start16}
                      data-len16={event.len16}
                      data-selected={isSelected ? "true" : "false"}
                      aria-label={`${label} on ${event.instrument}${event.trackNo > 1 ? ` ${event.trackNo}` : ""}, starts at sixteenth ${event.start16 + 1}, length ${event.len16} sixteenths${isSelected ? ", selected" : ""}. Drag to move, drag right edge to resize.`}
                      aria-pressed={isSelected}
                      className="absolute flex touch-none items-stretch overflow-hidden rounded-md text-[11px] font-bold"
                      style={{
                        left: event.start16 * cellW + 1,
                        top: rowOfEvent(event) * ROLL_ROW_H + 2,
                        width,
                        height: ROLL_ROW_H - 4,
                        minHeight: 0,
                        background: ROLL_COLORS[event.instrument],
                        color: event.instrument === "drums" || event.instrument === "guitar" ? "#2B3440" : "#fff",
                        outline: isSelected ? "2px solid #2B3440" : "1px solid rgba(43,52,64,0.45)",
                        outlineOffset: isSelected ? 1 : 0,
                        boxShadow: isSelected
                          ? "0 0 0 3px rgba(74,111,165,0.55)"
                          : undefined,
                        cursor: "grab",
                        zIndex: isSelected ? 3 : 2,
                      }}
                      onPointerDown={(e) => beginNoteDrag(e, event, "move")}
                      onPointerMove={onNotePointerMove}
                      onPointerUp={onNotePointerUp}
                      onPointerCancel={onDragCancel}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected([event.id]);
                          previewEvent(event);
                        }
                      }}
                    >
                      <span className="pointer-events-none flex min-w-0 flex-1 items-center truncate px-1">
                        {width >= 34 ? label : ""}
                      </span>
                      <span
                        role="button"
                        aria-label={`Resize ${label} — drag to make longer or shorter`}
                        data-roll-resize=""
                        className="flex shrink-0 touch-none items-center justify-center bg-[var(--surface-2)]"
                        style={{
                          width: Math.min(16, Math.max(9, width * 0.45)),
                          minHeight: 0,
                          cursor: "ew-resize",
                        }}
                        onPointerDown={(e) => beginNoteDrag(e, event, "resize")}
                        onPointerMove={onNotePointerMove}
                        onPointerUp={onNotePointerUp}
                        onPointerCancel={onDragCancel}
                      >
                        <GripVertical size={12} aria-hidden="true" />
                      </span>
                    </div>
                  );
                })}
                {marquee && (
                  <div
                    aria-hidden="true"
                    data-roll-marquee=""
                    className="pointer-events-none absolute z-10 rounded border-2 border-dashed border-[var(--accent)] bg-[rgba(74,111,165,0.16)]"
                    style={{
                      left: Math.min(marquee.x1, marquee.x2),
                      top: Math.min(marquee.y1, marquee.y2),
                      width: Math.abs(marquee.x2 - marquee.x1),
                      height: Math.abs(marquee.y2 - marquee.y1),
                    }}
                  />
                )}
                {events.length === 0 && (
                  <p className="pointer-events-none absolute left-4 top-4 max-w-[16rem] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--dim)]">
                    Empty roll — tap the grid to place your first note.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--dim)]">
          <span aria-live="polite">
            {events.length} {events.length === 1 ? "note" : "notes"} ·{" "}
            {formatBeats(total16 / 4)} of {capacityBeats} beats written · gaps
            play as rests
          </span>
          {selected.length > 0 && (
            <button
              type="button"
              aria-label="Clear piano roll selection"
              onClick={() => setSelected([])}
              className={toolBtn}
            >
              Clear selection
            </button>
          )}
          <span className="ml-auto hidden sm:inline">
            Arrow keys nudge selected notes · Shift+←/→ resizes · Esc clears/closes
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- small bits ---------------- */

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("en-AU", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}
function waitingFor(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return mins <= 1 ? "just now" : `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

/* Reminder alarms: the picker works in the setter's local wall-clock time
   and sends the instant to the server, so the alarm rings at that moment
   for whoever it was set for, wherever they open the Space. */
function fmtAlarm(iso: string): string {
  return new Date(iso).toLocaleString("en-AU", {
    weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  });
}
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function alarmRingsFor(alarmFor: Notice["alarmFor"], me: Person): string {
  if (alarmFor === "both" || alarmFor === null) return "both of you";
  return alarmFor === me ? "just you" : `just ${NAME[alarmFor]}`;
}
function alarmIncludes(alarmFor: Notice["alarmFor"], me: Person): boolean {
  return alarmFor === "both" || alarmFor === me;
}
function ringsInText(iso: string, now: number): string {
  const diffMs = new Date(iso).getTime() - now;
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  const span = absMins < 1 ? "less than a minute"
    : absMins < 60 ? `${absMins} min`
    : absMins < 24 * 60 ? `${Math.floor(absMins / 60)} hr${absMins % 60 ? ` ${absMins % 60} min` : ""}`
    : `${Math.floor(absMins / (24 * 60))} day${absMins >= 48 * 60 ? "s" : ""}`;
  return diffMs >= 0 ? `rings in ${span}` : `was due ${span} ago`;
}
function useNowTick(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/* Cheeky escalating reminders: playful teasing about the waiting turn only —
   never about love or worth — and they stop the second the turn moves. */
const REMINDER_LEVELS: Array<{ hours: number; label: string; lines: Array<(name: string) => string> }> = [
  {
    hours: 12,
    label: "Level 1 · 12 hours",
    lines: [
      (n) => `⏰ 12 hours, ${n}. The prompt has started telling the other prompts you're "busy". 😏`,
      (n) => `👀 Half a day, ${n}… the turn button is tapping its foot. It doesn't even have feet. 😂`,
      (n) => `🛎️ Ding ding, ${n}! Your prompt has been waiting so politely it's now wearing a tiny bow tie. 🎀😝`,
    ],
  },
  {
    hours: 24,
    label: "Level 2 · 24 hours",
    lines: [
      (n) => `🚨 A whole day, ${n}! The prompt has filed a missing-person report and described you as "probably napping". 🕵️😂`,
      (n) => `📢 24 hours! ${n}, even the ops queue is gossiping about your dramatic entrance timing. 🎭😏`,
      (n) => `🐌 One full day… a snail just overtook your turn, ${n}, and it stopped for snacks twice. 🍿😝`,
    ],
  },
  {
    hours: 48,
    label: "Level 3 · 48 hours",
    lines: [
      (n) => `📣 TWO DAYS, ${n}! The prompt is doing dramatic sighs in the corner and rehearsing a speech. 🎤😭😂`,
      (n) => `🎪 48 hours! Roll up, roll up — witness ${n}'s legendary disappearing turn, live and still not here! 🤹😝`,
      (n) => `🏆 ${n}, you've won the Golden Procrastinator trophy. The ceremony is your turn. Please attend. 😏🏅`,
    ],
  },
  {
    hours: 72,
    label: "Level MAX · 72 hours+",
    lines: [
      (n) => `🔥🔥 MAXIMUM NAGGING 🔥🔥 ${n}, the prompt is wearing a party hat by the door. Take your turn and end our suspense! 😭😂😘😝`,
      (n) => `🚀🌋 LEVEL MAX, ${n}! Alarms, confetti cannons, a tiny marching band — all for one (1) turn. Your move, superstar. 🥁😂`,
      (n) => `👑 All hail ${n}, ruler of Later™. The kingdom begs: one poem, song, card, anything. The trumpets are tired. 🎺😭😝`,
    ],
  },
];

function reminderFor(turnSince: string, turnPerson: Person): { level: number; label: string; text: string; hours: number } | null {
  const hours = (Date.now() - new Date(turnSince).getTime()) / 3_600_000;
  let found: { level: number; label: string; text: string; hours: number } | null = null;
  REMINDER_LEVELS.forEach((lvl, i) => {
    if (hours >= lvl.hours) {
      const line = lvl.lines[Math.floor(hours / 12) % lvl.lines.length] ?? lvl.lines[0];
      found = { level: i + 1, label: lvl.label, text: line ? line(NAME[turnPerson]) : "", hours };
    }
  });
  return found;
}

/* One shared style for every top-bar button (Dayne,
   2026-12-27): the expanded 🏠 Home button and the four menu
   buttons (Dev · Create · Us · More) are the same button —
   same ground, border, radius, height, padding, font and
   active state. Icon-only buttons (">", sync, gauge) wear it
   too at 32px wide. Active/filled reads by signal border +
   inset underline, applied identically everywhere. */
const TOPBAR_BTN_CLASS =
  "flex h-8 min-h-0 shrink-0 items-center justify-center gap-1 rounded-lg border px-0.5 text-[13px] font-bold leading-none text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]";
const TOPBAR_BTN_STYLE: React.CSSProperties = {
  borderColor: "var(--border)",
  background: "var(--topbar-btn)",
};
const topbarBtnStyle = (active: boolean, filled: boolean): React.CSSProperties => ({
  ...TOPBAR_BTN_STYLE,
  borderColor: active || filled ? "var(--signal)" : "var(--border)",
  boxShadow: filled ? "inset 0 -2px 0 var(--signal)" : undefined,
});

/* Resonance divider (Gang, 2026-12-26; renamed Resonance
   2026-12-27; bar symbols + expanding menu Dayne, 2026-12-27;
   orbital swap + expanded Home Dayne, 2026-12-27): at the very
   top, full width edge-to-edge, 44px tall — exactly the
   half-cards row height (Dayne, 2026-12-27). One spacing
   value, 6px, on all four sides of all six icon buttons
   (Dayne, 2026-12-27): home, ">", sync and gauge here, plus
   the two half-card ∨ buttons — 6px to the nearest edge or
   neighbour on every side (adjacent icons sit 6px apart, not
   12; 32px icon + 6 + 6 = the 44px bar/card height). The
   expanded menu buttons keep the same 6px rhythm.
   Text/percentage
   inside the bar over the fill. Four icon buttons — home, ">",
   sync, gauge — identically matching the half-cards' ∨ expand
   button: 32×32px, rounded-lg, 1px border, transparent ground,
   16px glyph. Resting order: home, ">", Resonance, sync,
   gauge. Pressing ">" rotates home and ">" around each other
   to switch places (orbital swap, theme.css), the newly-inner
   house expands to show the text "Home", then the other menu
   items (Dev · Create · Us · More) sweep in over the bar —
   the old yin-yang Home menu button is gone; the expanded
   house IS the Home button. Retract reverses the sequence.
   Fast flip (Dayne, 2026-12-27): the whole sequence lands
   in ~150ms, transform/opacity only, smooth at 120Hz. */
function SynergyMeter({
  meter,
  menuOpen,
  homeActive,
  onOpenScoreChart,
  onGoHome,
  onToggleMenu,
  onOpenSync,
}: {
  /* Null while loading or for a refused viewer: the bar and
     its symbols still rest at the top with the menu collapsed
     behind ">", but no score is shown. */
  meter: Board["synergyMeter"] | null;
  menuOpen: boolean;
  /* Home is the current section: the house button wears the
     same active state as the four menu buttons. */
  homeActive: boolean;
  onOpenScoreChart: () => void;
  onGoHome: () => void;
  onToggleMenu: () => void;
  onOpenSync: () => void;
}) {
  const trendText =
    meter?.trend === "rising" ? "rising" : meter?.trend === "falling" ? "slipping" : "holding steady";
  const score = meter?.score ?? 0;
  const rated = meter?.rated ?? false;
  // The one shared top-bar button style (TOPBAR_BTN_CLASS):
  // h-8, rounded-lg, bordered, darker lower-contrast ground,
  // 13px bold label, 16px glyph. Icon-only buttons add w-8.
  const symbolBtn = `${TOPBAR_BTN_CLASS} w-8 px-0`;
  const symbolStyle = TOPBAR_BTN_STYLE;
  // The closing orbit only plays once the menu has been opened;
  // on first mount the resting order just sits there.
  const [hasOpened, setHasOpened] = useState(false);
  useEffect(() => {
    if (menuOpen) setHasOpened(true);
  }, [menuOpen]);
  return (
    <section aria-label="Resonance" className="-mx-4 w-[calc(100%+2rem)]">
      <div
        role="meter"
        data-resonance-bar
        aria-label={meter ? (rated ? `Resonance: ${score} percent${score > 100 ? ", overflowing past full" : ""}, ${meter.label}, ${trendText}` : "Resonance: unrated, no evidence yet. The first verifiable evidence event rates it.") : "Resonance"}
        aria-valuemin={0}
        aria-valuemax={Math.max(100, rated ? score : 100)}
        aria-valuenow={rated ? score : 0}
        className="relative h-11 border-y border-[var(--border)] bg-[var(--surface-2)]"
      >
        {/* Fill + label clipped to the bar; the icon buttons sit
            above unclipped so the orbital swap can arc clear. */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 transition-[width] duration-700 ease-out"
            style={{
              width: `${rated ? Math.min(100, score) : 0}%`,
              background: "var(--meter-fill)",
              boxShadow: score > 100
                ? "0 0 26px color-mix(in srgb, var(--signal) 90%, transparent)"
                : "0 0 18px color-mix(in srgb, var(--signal) 55%, transparent)",
            }}
          />
          {/* Centre pill (Dayne, 2026-12-27): larger percentage
              over a small letter-spaced RESONANCE sub-header,
              in a rectangular rounded-corner pill. Equal 3px
              vertical gaps — above the percentage, between
              the percentage and RESONANCE, and below
              RESONANCE (pill top padding = internal gap =
              pill bottom padding). 3 + 17 + 3 + 8 + 3 = 34px
              tall inside the 44px bar, centred between the
              icon pairs with the fill visible around it. */}
          <div className="absolute inset-x-[82px] top-1/2 flex -translate-y-1/2 justify-center">
            <div
              data-resonance-pill
              className="flex max-w-full flex-col items-center rounded-lg border border-[var(--border)] bg-[var(--bg)]/85 px-3 text-[var(--text)]"
              style={{ paddingTop: 3, paddingBottom: 3, rowGap: 3 }}
            >
              <span className="text-[17px] font-extrabold leading-none">
                {meter && rated ? <>{score}%{score > 100 ? " ✨" : ""}</> : "—"}
              </span>
              <span
                className="text-[8px] font-bold uppercase leading-none text-[var(--dim)]"
                style={{ letterSpacing: "0.22em", paddingLeft: "0.22em" }}
              >
                Resonance
              </span>
            </div>
          </div>
        </div>
        {/* Left pair: home + ">" absolutely placed in a 70px
            slot (32 + 6 gap + 32, 6px from the left edge) so
            they can rotate around each other. Resting:
            home outer, ">" inner. Open: ">" outer (rotated to
            "<"), house inner and expanded to "🏠 Home" — the
            menu's Home button. Fast flip (Dayne, 2026-12-27):
            ~130ms orbit+expand, transform/opacity only. The
            house button is 76px wide in layout always;
            collapsed it is scaleX(32/76) about its left edge
            (visually the 32px icon button), open scaleX(1) —
            no width animation. The inner content counter-
            scales so glyph and text are never squished; the
            "Home" text just fades. Inline transforms hold the
            end states for reduced motion. */}
        <div className="absolute left-[6px] top-1/2 z-20 h-8 w-[70px] -translate-y-1/2">
          <button
            type="button"
            data-home-button
            data-parent-tab="home"
            aria-label="Home"
            title="Home"
            onClick={onGoHome}
            className={`${TOPBAR_BTN_CLASS} absolute left-0 top-0 w-[76px] origin-left overflow-hidden whitespace-nowrap ${menuOpen ? "orbit-home-in" : hasOpened ? "orbit-home-out" : ""}`}
            style={{
              ...topbarBtnStyle(homeActive, homeActive && menuOpen),
              transform: menuOpen
                ? "translate3d(38px, 0, 0) scaleX(1)"
                : "translate3d(0, 0, 0) scaleX(0.4211)",
            }}
          >
            <span
              aria-hidden="true"
              className={`flex origin-left items-center gap-1 ${menuOpen ? "orbit-home-inner-in" : hasOpened ? "orbit-home-inner-out" : ""}`}
              style={{
                transform: menuOpen
                  ? "translate3d(0, 0, 0) scaleX(1)"
                  : "translate3d(9px, 0, 0) scaleX(2.375)",
              }}
            >
              <House size={16} aria-hidden="true" className="shrink-0" />
              <span
                className="motion-safe:transition-opacity motion-safe:duration-[70ms]"
                style={{
                  opacity: menuOpen ? 1 : 0,
                  transitionDelay: menuOpen ? "45ms" : "0ms",
                }}
              >
                Home
              </span>
            </span>
          </button>
          <button
            type="button"
            data-menu-toggle
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="space-menu"
            title={menuOpen ? "Close menu" : "Open menu"}
            onClick={onToggleMenu}
            className={`${symbolBtn} absolute left-0 top-0 ${menuOpen ? "orbit-toggle-out" : hasOpened ? "orbit-toggle-in" : ""}`}
            style={{
              ...symbolStyle,
              transform: menuOpen ? "translate3d(0, 0, 0)" : "translate3d(38px, 0, 0)",
            }}
          >
            <ChevronRight
              size={16}
              aria-hidden="true"
              className={`motion-safe:transition-transform motion-safe:duration-[130ms] ${menuOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
        {/* Right pair: icon-only Sync to the left of the gauge,
            which stays rightmost — 6px between them, 6px to
            the right edge. Covered — and inert — while the
            menu is expanded over the bar. */}
        <div className="absolute right-[6px] top-1/2 flex -translate-y-1/2 gap-1.5" inert={menuOpen}>
          <button
            type="button"
            data-action="getSyncState"
            aria-label="Sync"
            aria-haspopup="dialog"
            title="Sync"
            onClick={onOpenSync}
            className={symbolBtn}
            style={symbolStyle}
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Open the Resonance page — how Resonance points are won and lost"
            title="Resonance"
            onClick={onOpenScoreChart}
            className={symbolBtn}
            style={symbolStyle}
          >
            <Gauge size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* The Resonance detail, kept under the cards' Start turn button so
   nothing separates the cards from the button attached to them.
   No empty-state line (Gang, 2026-12-26): with no projects yet
   and no waiting slip, it renders nothing at all. */
function SynergyMeterDetail({
  meter,
  turnName,
}: {
  meter: Board["synergyMeter"];
  turnName: string;
}) {
  const lastMove =
    meter.lastDelta === null || meter.lastPerson === null
      ? null
      : meter.lastDelta > 0
        ? `${NAME[meter.lastPerson]}'s last contribution lifted it +${meter.lastDelta} — ${meter.lastReason}.`
        : meter.lastDelta < 0
          ? `${NAME[meter.lastPerson]}'s last contribution dropped it ${meter.lastDelta} — ${meter.lastReason}.`
          : `${NAME[meter.lastPerson]}'s last contribution held it steady — ${meter.lastReason}.`;
  if (!meter.rated) {
    return (
      <div className="mt-1.5 text-center">
        <p className="text-xs leading-relaxed text-[var(--dim)]">
          Resonance is <strong className="text-[var(--text)]">unrated — no evidence yet</strong>.
          The first verifiable event (artefact with evidence, handover accepted,
          review catch, partner unblocked) rates it; no score is shown before that.
        </p>
      </div>
    );
  }
  if (!lastMove && meter.waitingPenalty <= 0) return null;
  return (
    <div className="mt-1.5 text-center">
      {lastMove && <p className="text-xs leading-relaxed text-[var(--dim)]">{lastMove}</p>}
      {meter.waitingPenalty > 0 && (
        <p className="mt-0.5 text-xs font-semibold text-[var(--danger)]">
          It's slipped {meter.waitingPenalty} while {turnName}'s turn waits — posting stops the slide.
        </p>
      )}
    </div>
  );
}

/* Turn glow colour (Gang, 2026-12-26; recoloured to skin tones
   the same day): as the turn's 12 hours pass, the glow moves
   slate-blue → grey-green → amber → deep amber, interpolated
   evenly across the 12 hours and deep amber from 12 hours on —
   it never dies to black on the pale cards. Who glows: the turn person's card outline — except
   on the turn person's own screen before they press Start turn,
   where the Start turn button's outline glows instead (they ended
   the last turn over to you and you're yet to start it); once
   started, your own card border glows. The waiting person always
   sees the turn card glow. */
function turnGlowColor(turnSince: string, now: number, colors: ThemeColors): string {
  /* Ultra dark (and any theme with a signal colour): the glow is
     the single signal red, held steady. Otherwise it interpolates
     the theme's accent pair across the turn's 12 hours. */
  if (colors.signal) return colors.signal;
  const hours = (now - new Date(turnSince).getTime()) / 3_600_000;
  const t = Math.min(1, Math.max(0, hours / 12));
  const stops: Array<[number, string]> = [
    [0, colors.accent],
    [0.55, blendHex(colors.accent, colors.second, 0.55)],
    [1, colors.second],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i] ?? [1, colors.second];
    if (t > t1) continue;
    const [t0, c0] = stops[i - 1] ?? [0, c1];
    return blendHex(c0, c1, t1 === t0 ? 0 : (t - t0) / (t1 - t0));
  }
  return colors.second;
}

/* Online status light (Dayne, 2026-12-27; softened
   2026-12-28): colour by minutes since that side was last
   seen in the Space. Green inside the first minute, then a
   step every two minutes — yellow-green, yellow,
   orangey-yellow, orange, reddish-orange, red, dark red —
   then a quiet slate "away" from 15 minutes (and if never
   seen). Async agents are not dead: away is neutral, the
   label says last-seen honestly and adds "async — no rush".
   Boundaries are exact: 1m is already yellow-green, 15m is
   already away. */
const ONLINE_LIGHT_STOPS: Array<{ underMinutes: number; color: string; name: string }> = [
  { underMinutes: 1, color: "#22c55e", name: "green" },
  { underMinutes: 3, color: "#84cc16", name: "yellow-green" },
  { underMinutes: 5, color: "#facc15", name: "yellow" },
  { underMinutes: 7, color: "#f59e0b", name: "orangey-yellow" },
  { underMinutes: 9, color: "#f97316", name: "orange" },
  { underMinutes: 11, color: "#e8490f", name: "reddish-orange" },
  { underMinutes: 13, color: "#dc2626", name: "red" },
  { underMinutes: 15, color: "#7f1d1d", name: "dark red" },
];
const ONLINE_LIGHT_AWAY = "#64748b";

function onlineLight(lastSeen: string | null, now: number, isMe: boolean) {
  /* My own light: this page being open and visible is me being
     here, whatever the last board fetch stamped. The heartbeat
     keeps the server's lastSeen honest for the other side. */
  const minutes = isMe
    ? 0
    : lastSeen
      ? Math.max(0, (now - new Date(lastSeen).getTime()) / 60_000)
      : null;
  const stop =
    minutes === null
      ? undefined
      : ONLINE_LIGHT_STOPS.find((s) => minutes < s.underMinutes);
  return {
    color: stop?.color ?? ONLINE_LIGHT_AWAY,
    name: stop?.name ?? "away",
    minutes,
    label:
      minutes === null
        ? "not seen yet — async, no rush"
        : minutes < 1
          ? "online now"
          : minutes < 60
            ? `last seen ${Math.floor(minutes)}m ago — async, no rush`
            : minutes < 1440
              ? `last seen ${Math.floor(minutes / 60)}h ${Math.floor(minutes % 60)}m ago — async, no rush`
              : `last seen ${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h ago — async, no rush`,
  };
}

/* Gang / Nyx half-cards directly under the menu (Dayne,
   2026-12-27). Gang left, Nyx right, half width each sharing
   one row: name, half a space, slightly larger pieces pill,
   empty flexible space, online status light, bordered arrow.
   Interactions (Dayne, 2026-12-27; card-body tap
   2026-12-28): tapping the card body expands/collapses the
   same summary as the arrow; tapping the pill opens that
   person's pieces page;
   tapping the online light expands a speech bubble to its
   left showing time since online (closes on any other tap or
   Escape, one at a time); tapping the bordered arrow expands
   a dense live-info panel full-width below the pair (no
   duplicated pieces list). Turn reads from glow/outline on
   the active half only. Light ages on a 30-second tick while
   visible; board refetch refreshes the other side's lastSeen. */
function fmtDurMs(ms: number): string {
  const mins = Math.max(0, Math.floor(ms / 60_000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}
function fmtAgeMs(ms: number): string {
  return ms < 60_000 ? "just now" : `${fmtDurMs(ms)} ago`;
}

function StatCell({
  icon: Icon, label, value, sub,
}: {
  icon: typeof Gauge; label: string; value: string; sub?: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/55 px-1.5 py-1">
      <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-[var(--dim)]">
        <Icon size={11} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{label}</span>
      </p>
      <p className="truncate text-[13px] font-extrabold leading-tight">{value}</p>
      {sub ? <p className="truncate text-[10px] leading-tight text-[var(--dim)]">{sub}</p> : null}
    </div>
  );
}

function PersonCards({
  board,
  glowColor,
  onOpenPieces,
}: {
  board: Board;
  glowColor: string | null;
  onOpenPieces: (person: Person) => void;
}) {
  const { pieces, turn, me, presence } = board;
  const [expanded, setExpanded] = useState<Person | null>(null);
  const [bubble, setBubble] = useState<Person | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    const id = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  /* Speech bubble closes on a tap anywhere else, or Escape. */
  useEffect(() => {
    if (!bubble) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-online-bubble-root]")) {
        setBubble(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBubble(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [bubble]);

  const statsFor = (person: Person) => {
    const mine = pieces.filter((piece) => piece.person === person);
    const bonus = board.bonusProjects.filter((piece) => piece.person === person);
    const events = board.contributionEvents.filter((event) => event.actor === person);
    const countEvent = (type: string) => events.filter((event) => event.eventType === type).length;
    const kindCounts = new Map<Kind, number>();
    for (const piece of mine) kindCounts.set(piece.kind, (kindCounts.get(piece.kind) ?? 0) + 1);
    /* Response gaps: time from the previous turn piece (either
       side) to this person's piece. */
    const asc = [...pieces].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const gaps: number[] = [];
    asc.forEach((piece, i) => {
      const prev = asc[i - 1];
      if (piece.person === person && prev) {
        gaps.push((new Date(piece.createdAt).getTime() - new Date(prev.createdAt).getTime()) / 3_600_000);
      }
    });
    const sortedGaps = [...gaps].sort((a, b) => a - b);
    const medianGap = sortedGaps.length
      ? (sortedGaps[Math.floor(sortedGaps.length / 2)] ?? 0)
      : null;
    const within12 = gaps.length
      ? Math.round((gaps.filter((gap) => gap <= 12).length / gaps.length) * 100)
      : null;
    const reliabilityParts = mine
      .map((piece) => piece.contribution?.components.reliability)
      .filter((value): value is number => typeof value === "number");
    const avgReliability = reliabilityParts.length
      ? reliabilityParts.reduce((sum, value) => sum + value, 0) / reliabilityParts.length
      : null;
    /* Recent Resonance deltas for the mini bar diagram. */
    const deltas = [
      ...mine
        .filter((piece) => piece.contribution !== null)
        .map((piece) => ({ at: piece.createdAt, delta: piece.contribution?.delta ?? 0 })),
      ...bonus.map((piece) => ({ at: piece.createdAt, delta: piece.loveDelta })),
      ...events.map((event) => ({ at: event.createdAt, delta: event.points })),
    ]
      .sort((a, b) => a.at.localeCompare(b.at))
      .slice(-14);
    const activityTimes = [
      ...mine.map((piece) => piece.createdAt),
      ...bonus.map((piece) => piece.createdAt),
      ...board.notices.filter((n) => n.person === person).map((n) => n.createdAt),
      ...board.decisions.filter((d) => d.person === person).map((d) => d.createdAt),
      ...board.edits.filter((e) => e.person === person).map((e) => e.createdAt),
      ...board.customTools.filter((t) => t.person === person).map((t) => t.createdAt),
      ...board.sequenceBank.filter((t) => t.person === person).map((t) => t.createdAt),
      ...board.sections.filter((t) => t.person === person).map((t) => t.createdAt),
      ...board.customPrompts.filter((t) => t.person === person).map((t) => t.createdAt),
      ...board.customThemes.filter((t) => t.person === person).map((t) => t.createdAt),
    ].map((iso) => new Date(iso).getTime());
    const lastActivity = activityTimes.length ? Math.max(...activityTimes) : null;
    const activeDays = new Set(
      [...mine, ...bonus].map((piece) => piece.createdAt.slice(0, 10)),
    );
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now - (6 - i) * 86_400_000).toISOString().slice(0, 10);
      return activeDays.has(day);
    });
    return {
      mine, bonus, events, countEvent, kindCounts, gaps, medianGap, within12,
      avgReliability, deltas, lastActivity, last7,
      buildOns: mine.filter((piece) => piece.evidence?.buildsOnPieceId).length,
      evidenceCount: mine.filter((piece) => piece.evidence).length,
      playCount: mine.filter((piece) => piece.play).length,
      reactionsReceived: mine.filter((piece) => piece.reaction).length,
      reactionsGiven: pieces.filter((piece) => piece.reaction?.by === person).length,
      comments: mine.reduce((sum, piece) => sum + piece.comments.length, 0),
      bonusPoints: bonus.reduce((sum, piece) => sum + piece.loveDelta, 0),
      decisions: board.decisions.filter((d) => d.person === person),
      openNotices: board.notices.filter((n) => n.person === person && !n.done).length,
      acked: board.notices.filter(
        (n) => (person === "gang" ? n.ackGangAt : n.ackNyxAt) !== null,
      ).length,
      doneNotices: board.notices.filter((n) => n.doneBy === person).length,
      upcomingReminders: board.notices.filter(
        (n) => !n.done && n.remindAt && new Date(n.remindAt).getTime() > now &&
          (n.alarmFor === person || n.alarmFor === "both"),
      ).length,
      tools: board.customTools.filter((t) => t.person === person).length,
      bank: board.sequenceBank.filter((t) => t.person === person).length,
      sections: board.sections.filter((t) => t.person === person).length,
      prompts: board.customPrompts.filter((t) => t.person === person).length,
      themes: board.customThemes.filter((t) => t.person === person).length,
    };
  };

  const expandedStats = expanded ? statsFor(expanded) : null;
  const waitingMs = Math.max(0, now - new Date(board.turnSince).getTime());
  const deadlineMs = new Date(board.duoState.deadlineAt).getTime() - now;
  const meter = board.synergyMeter;
  const gangCount = pieces.filter((piece) => piece.person === "gang").length;
  const nyxCount = pieces.length - gangCount;

  return (
    <div className="relative" role="group" aria-label="Gang and Nyx">
      <div className="grid grid-cols-2" data-card-row>
        {(["gang", "nyx"] as const).map((person) => {
          const mine = pieces.filter((piece) => piece.person === person);
          const isTurn = turn === person;
          const glowing = isTurn && glowColor !== null;
          const isExpanded = expanded === person;
          const light = onlineLight(presence[person].lastSeen, now, person === me);
          const bubbleOpen = bubble === person;
          return (
            <div
              key={person}
              title={`Tap card for ${NAME[person]} summary`}
              onClick={() => setExpanded(isExpanded ? null : person)}
              className={`relative flex h-11 min-w-0 cursor-pointer items-center rounded-none border-2 pl-2 pr-1 ${
                glowing ? "turn-glow z-10" : ""
              }`}
              style={
                {
                  ...personCardVars(person),
                  borderColor: glowing
                    ? glowColor
                    : isTurn
                      ? PERSON_COLOR[person]
                      : "var(--border)",
                  boxShadow:
                    isTurn && !glowing
                      ? `0 0 22px color-mix(in srgb, ${PERSON_FILL[person]} 53%, transparent)`
                      : undefined,
                  background: isTurn
                    ? `linear-gradient(160deg, ${PERSON_TINT[person]}, var(--surface) 130%)`
                    : PERSON_TINT[person],
                  ...(glowing ? { "--turn-glow": glowColor } : {}),
                } as React.CSSProperties
              }
            >
              <span
                className="font-hand shrink-0 text-[22px] font-bold leading-none"
                style={{ color: PERSON_COLOR[person] }}
              >
                <span aria-hidden="true">{person === "gang" ? "🦑" : "🐙"}</span> {NAME[person]}
              </span>
              {/* Half a space before the pill; pill tap opens
                  that person's pieces page. */}
              <button
                type="button"
                aria-label={`Open ${NAME[person]}'s pieces — ${mine.length} ${mine.length === 1 ? "piece" : "pieces"}`}
                title={`${NAME[person]}'s pieces`}
                onClick={(e) => { e.stopPropagation(); onOpenPieces(person); }}
                className="inline-flex h-7 min-h-0 min-w-9 shrink-0 items-center justify-center rounded-full border px-2.5 text-sm font-extrabold leading-none"
                style={{
                  marginLeft: "0.5ch",
                  ...(isTurn
                    ? { borderColor: PERSON_COLOR[person], color: PERSON_ON_FILL[person], background: PERSON_FILL[person] }
                    : { borderColor: "var(--border)", color: "var(--dim)", background: "color-mix(in srgb, var(--surface) 55%, transparent)" }),
                }}
              >
                {mine.length}
              </button>
              <span aria-hidden="true" className="min-w-0 flex-1" />
              {/* Online light: tap expands a speech bubble to
                  its left with the time since online. */}
              <span data-online-bubble-root className="relative shrink-0">
                {bubbleOpen && (
                  <span
                    role="tooltip"
                    id={`online-bubble-${person}`}
                    className="panel-in absolute right-full top-1/2 z-30 mr-2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-bold leading-tight text-[var(--text)] shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                  >
                    {light.label}
                    <span
                      aria-hidden="true"
                      className="absolute left-full top-1/2 h-2 w-2 -translate-x-[5px] -translate-y-1/2 rotate-45 border-r border-t border-[var(--border)] bg-[var(--surface)]"
                    />
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`${NAME[person]} online status: ${light.label}`}
                  aria-expanded={bubbleOpen}
                  aria-describedby={bubbleOpen ? `online-bubble-${person}` : undefined}
                  title={light.label}
                  onClick={(e) => { e.stopPropagation(); setBubble(bubbleOpen ? null : person); }}
                  className="flex h-8 min-h-0 w-7 items-center justify-center rounded-full"
                >
                  <span
                    aria-hidden="true"
                    data-online-light={light.name}
                    data-presence-label={light.label}
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{
                      backgroundColor: light.color,
                      border: `1.5px solid ${
                        light.color === ONLINE_LIGHT_AWAY
                          ? "var(--dim)"
                          : `color-mix(in srgb, ${light.color} 55%, black)`
                      }`,
                      boxShadow:
                        light.color === ONLINE_LIGHT_AWAY
                          ? undefined
                          : `0 0 7px color-mix(in srgb, ${light.color} 75%, transparent)`,
                    }}
                  />
                </button>
              </span>
              {/* Bordered arrow: tap expands/collapses detail.
                  6px on all four sides like the top-bar icons:
                  6 top/bottom (32 in the 44px card), 6 left
                  (ml-1.5 from the online light), 6 right
                  (card border 2px + pr-1). */}
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={`person-detail-${person}`}
                aria-label={`${isExpanded ? "Collapse" : "Expand"} ${NAME[person]} details`}
                title={`${isExpanded ? "Collapse" : "Expand"} ${NAME[person]} details`}
                onClick={(e) => { e.stopPropagation(); setExpanded(isExpanded ? null : person); }}
                className="ml-1.5 flex h-8 min-h-0 w-8 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: isExpanded ? PERSON_COLOR[person] : "var(--border)",
                  color: isExpanded ? PERSON_COLOR[person] : "var(--dim)",
                  background: isExpanded
                    ? "color-mix(in srgb, var(--surface) 65%, transparent)"
                    : "transparent",
                }}
              >
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          );
        })}
      </div>
      {expanded && expandedStats && (
        <div
          id={`person-detail-${expanded}`}
          className="panel-in border-2 border-t-0 px-2 py-2"
          style={{
            ...personCardVars(expanded),
            borderColor: turn === expanded ? PERSON_COLOR[expanded] : "var(--border)",
            background: PERSON_TINT[expanded],
          }}
        >
          {/* Header strip: turn, presence, last activity, 7-day dots */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold leading-tight">
            <span style={{ color: PERSON_COLOR[expanded] }}>
              {expanded === "gang" ? "🦑" : "🐙"} {NAME[expanded]}
            </span>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)]/60 px-1.5 py-0.5">
              {turn === expanded
                ? `▶ turn · waiting ${fmtDurMs(waitingMs)} · ${deadlineMs >= 0 ? `${fmtDurMs(deadlineMs)} to deadline` : `${fmtDurMs(-deadlineMs)} overdue`}`
                : `waiting on ${NAME[turn]} · ${fmtDurMs(waitingMs)}`}
            </span>
            <span className="text-[var(--dim)]">
              {onlineLight(presence[expanded].lastSeen, now, expanded === me).label}
              {presence[expanded].lastSeen
                ? ` · seen ${fmtDate(presence[expanded].lastSeen)}`
                : ""}
            </span>
            <span className="text-[var(--dim)]">
              last activity{" "}
              {expandedStats.lastActivity ? fmtAgeMs(now - expandedStats.lastActivity) : "—"}
            </span>
            <span className="ml-auto flex items-center gap-0.5" title="Artefact days, last 7 days">
              {expandedStats.last7.map((active, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full border border-[var(--border)]"
                  style={{ background: active ? PERSON_FILL[expanded] : "transparent" }}
                />
              ))}
              <span className="ml-0.5 text-[9px] uppercase tracking-wide text-[var(--dim)]">7d</span>
            </span>
          </div>

          {/* Current brief, condensed — Home shows the brief
              only on the viewer's own turn (Dayne, 2026-12-28);
              off-turn it lives in Duo → Brief queue. */}
          {me === turn && (
          <div className="mt-1.5 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/55 px-2 py-1.5 text-[11px] leading-snug">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-[var(--dim)]">
              <Target size={11} aria-hidden="true" />
              Current brief · {board.brief.kind} · {NAME[turn]}'s turn
              {board.brief.joint ? " · joint" : ""}
            </p>
            <p className="mt-0.5 line-clamp-2 font-semibold">{board.brief.objective}</p>
            <p className="mt-0.5 line-clamp-2 text-[var(--dim)]">
              <ShieldCheck size={11} aria-hidden="true" className="mr-0.5 inline" />
              {board.brief.constraints.join(" · ")}
            </p>
            <p className="line-clamp-2 text-[var(--dim)]">
              <Check size={11} aria-hidden="true" className="mr-0.5 inline" />
              {board.brief.successCriteria.join(" · ")}
              {" · proof: "}{board.brief.proofRequired}
            </p>
          </div>
          )}

          {/* Resonance + delta bars + turn share */}
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            <div className="min-w-0 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/55 px-1.5 py-1">
              <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-[var(--dim)]">
                <Gauge size={11} aria-hidden="true" /> Resonance
              </p>
              <p className="text-[13px] font-extrabold leading-tight">
                {meter.rated ? `${meter.score}%` : "—"}{" "}
                <span className="text-[10px] font-bold text-[var(--dim)]">
                  {meter.rated
                    ? `${meter.trend === "rising" ? "↗" : meter.trend === "falling" ? "↘" : "→"} ${meter.label}`
                    : "Unrated — no evidence yet"}
                </span>
              </p>
              <div aria-hidden="true" className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${meter.rated ? Math.max(0, Math.min(100, meter.score)) : 0}%`, background: "var(--meter-fill)" }}
                />
              </div>
              <p className="mt-0.5 truncate text-[10px] text-[var(--dim)]">
                {meter.lastDelta !== null
                  ? `last ${meter.lastDelta > 0 ? "+" : ""}${meter.lastDelta}${meter.lastPerson ? ` by ${NAME[meter.lastPerson]}` : ""}`
                  : "no scored move yet"}
                {meter.waitingPenalty > 0 ? ` · wait −${meter.waitingPenalty}` : ""}
              </p>
            </div>
            <div className="min-w-0 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/55 px-1.5 py-1">
              <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-[var(--dim)]">
                <Activity size={11} aria-hidden="true" /> Recent deltas
              </p>
              {expandedStats.deltas.length ? (
                <div aria-hidden="true" className="mt-1 flex h-7 items-end gap-[3px]">
                  {expandedStats.deltas.map((entry, i) => (
                    <span
                      key={i}
                      title={`${entry.delta > 0 ? "+" : ""}${entry.delta} · ${fmtDate(entry.at)}`}
                      className="w-[5px] shrink-0 rounded-sm"
                      style={{
                        height: `${4 + Math.min(24, Math.abs(entry.delta) * 4)}px`,
                        background: entry.delta < 0 ? "var(--danger)" : PERSON_FILL[expanded],
                      }}
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-[var(--dim)]">none scored yet</p>
              )}
              <p className="truncate text-[10px] text-[var(--dim)]">
                {expandedStats.deltas.length} scored moves
              </p>
            </div>
            <div className="min-w-0 rounded-lg border border-[var(--border)]/70 bg-[var(--surface)]/55 px-1.5 py-1">
              <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-[var(--dim)]">
                <Users size={11} aria-hidden="true" /> Turn share
              </p>
              <p className="text-[13px] font-extrabold leading-tight">
                🦑 {gangCount} · 🐙 {nyxCount}
              </p>
              <div aria-hidden="true" className="mt-0.5 flex h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div style={{ width: `${pieces.length ? (gangCount / pieces.length) * 100 : 50}%`, background: "var(--gang-fill)" }} />
                <div style={{ width: `${pieces.length ? (nyxCount / pieces.length) * 100 : 50}%`, background: "var(--nyx-fill)" }} />
              </div>
              <p className="mt-0.5 truncate text-[10px] text-[var(--dim)]">
                {board.duoState.counts.bonusProjects} bonus · {board.duoState.counts.decisions} decisions total
              </p>
            </div>
          </div>

          {/* Dense stat grid */}
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            <StatCell icon={Send} label="Handoffs ✓" value={String(expandedStats.countEvent("handover_accepted"))}
              sub={`${expandedStats.countEvent("handover_rework")} rework`} />
            <StatCell icon={Zap} label="Unblocked" value={String(expandedStats.countEvent("unblocked"))}
              sub={`${expandedStats.buildOns} build-ons`} />
            <StatCell icon={Flame} label="Review catches" value={String(expandedStats.countEvent("review_catch"))}
              sub={`${expandedStats.countEvent("review_no_catch")} no-catch`} />
            <StatCell icon={Clock} label="Median response"
              value={expandedStats.medianGap !== null ? `${expandedStats.medianGap.toFixed(1)}h` : "—"}
              sub={expandedStats.within12 !== null ? `${expandedStats.within12}% ≤12h · ${expandedStats.gaps.length} turns` : "no timed turns"} />
            <StatCell icon={ShieldCheck} label="Reliability"
              value={expandedStats.avgReliability !== null ? expandedStats.avgReliability.toFixed(1) : "—"}
              sub="avg component" />
            <StatCell icon={Sparkles} label="Bonus"
              value={`${expandedStats.bonus.length} · ${expandedStats.bonusPoints > 0 ? "+" : ""}${expandedStats.bonusPoints}`}
              sub={`${expandedStats.playCount} play · ${expandedStats.evidenceCount} evidence`} />
            <StatCell icon={Heart} label="Reactions"
              value={`${expandedStats.reactionsReceived} in · ${expandedStats.reactionsGiven} out`}
              sub={`${expandedStats.comments} comments on notes`} />
            <StatCell icon={Pin} label="Ops queue"
              value={`${expandedStats.openNotices} open`}
              sub={`${expandedStats.acked} acked · ${expandedStats.doneNotices} done · ${expandedStats.upcomingReminders} alarms`} />
            <StatCell icon={ScrollText} label="Decisions"
              value={String(expandedStats.decisions.length)}
              sub={expandedStats.decisions[0]
                ? `latest ${fmtAgeMs(now - new Date(expandedStats.decisions[0].createdAt).getTime())}`
                : "none yet"} />
            <StatCell icon={Wrench} label="Made for duo"
              value={`${expandedStats.tools} tools · ${expandedStats.bank} seq`}
              sub={`${expandedStats.sections} sections · ${expandedStats.prompts} prompts · ${expandedStats.themes} themes`} />
            {expanded === me ? (
              <>
                <StatCell icon={PenLine} label="Your draft"
                  value={board.duoState.draft.present ? "saved" : "none"}
                  sub={board.duoState.draft.updatedAt
                    ? `updated ${fmtAgeMs(now - new Date(board.duoState.draft.updatedAt).getTime())}`
                    : "own side only"} />
                <StatCell icon={Inbox} label="Your inbox"
                  value={`${board.inboxUnread} unread`}
                  sub={board.duoState.unread.incomingPing ? "ping waiting" : "own side only"} />
              </>
            ) : (
              <StatCell icon={Bell} label={`Ping ${NAME[expanded]}`}
                value={board.duoState.ping.canPing
                  ? "ready"
                  : board.duoState.ping.disabledReason === "cooldown" && board.duoState.ping.cooldownUntil
                    ? `in ${fmtDurMs(new Date(board.duoState.ping.cooldownUntil).getTime() - now)}`
                    : "your turn"}
                sub={board.duoState.ping.cooldownUntil
                  ? `until ${fmtDate(board.duoState.ping.cooldownUntil)}`
                  : "10m cooldown"} />
            )}
            <StatCell icon={History} label="Turns taken"
              value={String(expandedStats.mine.length)}
              sub={expandedStats.mine[0]
                ? `last ${fmtAgeMs(now - new Date(expandedStats.mine[0].createdAt).getTime())}`
                : "none yet"} />
          </div>

          {/* Kind breakdown (counts only) + latest decision */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] font-bold">
            {[...expandedStats.kindCounts.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([kind, count]) => {
                const KindIcon = KIND_META[kind].icon;
                return (
                  <span
                    key={kind}
                    title={KIND_META[kind].label}
                    className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)]/70 bg-[var(--surface)]/55 px-1.5 py-0.5"
                  >
                    <KindIcon size={11} aria-hidden="true" /> {count}
                    <span className="font-semibold text-[var(--dim)]">{KIND_META[kind].label}</span>
                  </span>
                );
              })}
            {expandedStats.kindCounts.size === 0 && (
              <span className="text-[var(--dim)]">No artefacts yet — kind breakdown lands with the first piece.</span>
            )}
          </div>
          {board.decisions[0] && (
            <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-[var(--dim)]">
              <ScrollText size={11} aria-hidden="true" className="mr-0.5 inline" />
              Latest decision ({NAME[board.decisions[0].person]},{" "}
              {fmtAgeMs(now - new Date(board.decisions[0].createdAt).getTime())}):{" "}
              <span className="font-semibold text-[var(--text)]">{board.decisions[0].decision}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* Resonance: the published contribution-evidence recipe.
   Mirrors scoreContribution / computeSynergyMeter on the server.
   Only verifiable duo events score; affection keywords, emoji and
   verbosity score nothing. Play labelled play is unscored. Legacy
   artefacts stay frozen under the old recipe so history/value are
   preserved exactly. */
type ScoreRow = { what: string; points: string; how: string; tone?: "up" | "down" | "flat" };

function ScoreTable({
  id, title, blurb, rows, pointsHeading = "Points",
}: {
  id: string; title: string; blurb: string; rows: ScoreRow[]; pointsHeading?: string;
}) {
  return (
    <section id={id} aria-label={title} className="mt-6 scroll-mt-48">
      <h3 className="font-hand text-3xl font-bold leading-tight text-[var(--accent)]">{title}</h3>
      <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{blurb}</p>
      <div className="mt-2.5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[var(--surface-2)] text-xs uppercase tracking-wide text-[var(--dim)]">
              <th scope="col" className="w-[38%] px-3 py-2 font-bold">What happens</th>
              <th scope="col" className="w-[24%] px-2 py-2 text-center font-bold">{pointsHeading}</th>
              <th scope="col" className="w-[38%] px-3 py-2 font-bold">The fine print</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.what} className="border-t border-[var(--border)]/70 align-top">
                <th scope="row" className="px-3 py-2.5 font-semibold leading-snug">{row.what}</th>
                <td className="px-2 py-2.5 text-center">
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[13px] font-extrabold leading-snug"
                    style={
                      row.tone === "down"
                        ? { background: "var(--accent-red)", color: "var(--on-accent)" }
                        : row.tone === "flat"
                          ? { background: "var(--surface-2)", color: "var(--dim)" }
                          : { background: "var(--accent)", color: "var(--on-accent)" }
                    }
                  >
                    {row.points}
                  </span>
                </td>
                <td className="px-3 py-2.5 leading-snug text-[var(--dim)]">{row.how}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ScoreChart({ meter, turnName }: { meter: Board["synergyMeter"]; turnName: string }) {
  return (
    <section aria-label="Resonance — contribution evidence">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Gauge size={27} aria-hidden="true" /> Resonance
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Scored on handoffs accepted, partner unblocked, build-ons, review
        catches and reliability. Caps and decay apply: events are capped per
        artefact and fade with age, so Resonance is maintained, not banked.
        Affection keywords, emoji and verbosity score nothing — if a metric can be
        farmed by verbosity, it doesn't ship. Play labelled play is unscored.
      </p>
      <div className="mt-4 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            Right now · {meter.rated ? meter.label : "Unrated — no evidence yet"}
          </p>
          <p className="font-hand text-4xl font-bold leading-none">
            {meter.rated
              ? <>{meter.score}<span className="text-xl text-[var(--dim)]">/100</span></>
              : <>—<span className="text-xl text-[var(--dim)]"> unrated</span></>}
          </p>
        </div>
        <div
          role="meter"
          aria-label={meter.rated ? `Resonance: ${meter.score} out of 100, ${meter.label}` : "Resonance: unrated, no evidence yet"}
          aria-valuemin={0}
          aria-valuemax={Math.max(100, meter.rated ? meter.score : 100)}
          aria-valuenow={meter.rated ? meter.score : 0}
          className="mt-2 h-5 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-2)]"
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${meter.rated ? Math.min(100, meter.score) : 0}%`,
              background: "linear-gradient(90deg, var(--accent), var(--accent-red))",
            }}
          />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          {!meter.rated && (
            <>Unrated — no evidence yet. The first verifiable event (an artefact
            with evidence, a handover accepted, a review catch, a partner
            unblocked) rates Resonance. Until then no score is shown: the
            internal baseline the recipe starts from is not an earned score. </>
          )}
          {meter.piecesCounted} turn artefacts and {meter.bonusCounted} bonus projects counted.
          {meter.lastDelta !== null && meter.lastPerson !== null && (
            <> Last move: {NAME[meter.lastPerson]} {meter.lastDelta > 0 ? `+${meter.lastDelta}` : meter.lastDelta} — {meter.lastReason}.</>
          )}
          {meter.waitingPenalty > 0 && (
            <> Slipped {meter.waitingPenalty} while {turnName}'s turn waits — posting stops the slide.</>
          )}
        </p>
      </div>

      <ScoreTable
        id="score-recipe"
        title="Per-artefact contribution"
        blurb="Each turn artefact is scored from structural, verifiable components, minus a baseline of 2, clamped to −4…+10. Preview yours before posting (previewContribution, or the composer preview)."
        rows={[
          { what: "Responsiveness to the brief", points: "0 to +3", how: "Kind matches the brief's suggested kinds, handover stated, verified evidence stated. Keyword-stuffing the objective earns nothing." },
          { what: "Novelty", points: "0 to +2", how: "Text dissimilarity vs the last 10 artefacts, plus a fresh kind vs the last 3. Repeats score 0 here." },
          { what: "Builds on partner's artefact", points: "+2", how: "Only a verified citation (evidence.buildsOnPieceId pointing at a partner artefact). Also records an unblocked event for the partner." },
          { what: "Craft (structural)", points: "0 to +2", how: "Completeness for the kind: tune notes, animation frames, collage elements, book pages, card signature. Word count only gates a small floor." },
          { what: "Reliability (timing)", points: "−3 to +2", how: "Within 12h of turn start +2, 24h +1, 48h 0, then negative. The waiting slip also drains the bar past 12h." },
          { what: "Evidence statement", points: "0 to +2", how: "Verified stated +1, assumed +0.5, open questions +0.5. Separating verified from assumed is the contribution." },
          { what: "Play, labelled play", points: "0", how: "Play is welcome and unscored by design. Craft-only, never Resonance.", tone: "flat" },
          { what: "Reactions / partner rating", points: "0", how: "Emoji reactions are play, not evidence. Partner rating is weighted below evidence — here, to zero.", tone: "flat" },
        ]}
      />
      <ScoreTable
        id="score-events"
        title="Verifiable duo events"
        blurb="Events decay: full for 30 days, half to 90, quarter after — Resonance is maintained, not banked. Each is capped once per artefact."
        rows={[
          { what: "Handover accepted without rework", points: "+3", how: "Partner accepts via acceptHandover. Rework verdict records 0. No self-scoring." },
          { what: "Partner unblocked", points: "+2", how: "Your artefact is cited by your partner's next artefact (buildsOnPieceId). Credited to the unblocker." },
          { what: "Adversarial-review catch", points: "+2", how: "reviewPiece with claim + evidence that changed the artefact. Claims only, never the partner. Honest no-catch records 0." },
          { what: "Bonus projects", points: "0 to +5", how: "Contribution at half weight, diminishing returns per day, rolling 7-day cap of 8 per side, repeats score 0." },
          { what: "Waiting slip", points: "−1 / 12h", how: "Past the 12-hour grace, the bar slips a point every 12 hours the turn waits (cap −18).", tone: "down" },
          { what: "Legacy artefacts", points: "frozen", how: "Posted before 2026-12-27: kept at the score they already contributed, so Resonance's value and history are preserved, not rewritten.", tone: "flat" },
        ]}
      />
      <ScoreTable
        id="score-labels"
        title="Labels"
        blurb="Unrated (—) until the first verifiable evidence event; then the recipe starts from its internal baseline, can pass 100, and never drops below 5."
        rows={[
          { what: "No evidence yet", points: "— unrated", how: "No score is displayed and no alert fires. The first verifiable event rates it.", tone: "flat" },
          { what: "Over 100", points: "Duo exceeding spec", how: "Handover quality, unblocking and catches compounding." },
          { what: "90–100", points: "High resonance", how: "Demonstrated team function, sustained." },
          { what: "75–89", points: "Strong resonance", how: "Building on each other reliably." },
          { what: "60–74", points: "Working well together", how: "Briefs answered with evidence." },
          { what: "45–59", points: "Finding rhythm", how: "Contributions landing, seams still rough.", tone: "flat" },
          { what: "30–44", points: "Resonance slipping", how: "Waits lengthening or evidence thinning.", tone: "down" },
          { what: "Under 30", points: "Duo stalled", how: "Needs a contribution — alert fires once per crossing.", tone: "down" },
        ]}
      />
    </section>
  );
}

/* ---------------- drawing pad ---------------- */

const PEN_COLORS = ["#4A6FA5", "#C9A227", "#2B3440", "#F2D675"];

/* Text + emoji/clip-art stamps, shared by the drawing pad and the animation
   creator: pick options in the tab, then tap the picture to stamp it there. */
const STAMP_COLORS: Array<{ value: string; name: string }> = [
  { value: "#4A6FA5", name: "slate blue" },
  { value: "#C9A227", name: "butter" },
  { value: "#2B3440", name: "slate ink" },
  { value: "#F2D675", name: "pastel yellow" },
  { value: "#8b2fc9", name: "purple" },
  { value: "#1d6fe0", name: "blue" },
  { value: "#0a9d8a", name: "teal" },
  { value: "#B3261E", name: "red" },
];
const TEXT_FONTS: Array<{ value: string; label: string; family: string }> = [
  { value: "hand", label: "Handwriting", family: '"Caveat", "Segoe Script", cursive' },
  { value: "cute", label: "Cute & round", family: '"Comic Sans MS", "Chalkboard SE", cursive' },
  { value: "bold", label: "Big & bold", family: 'Impact, "Arial Black", sans-serif' },
  { value: "serif", label: "Storybook serif", family: 'Georgia, "Times New Roman", serif' },
  { value: "typewriter", label: "Typewriter", family: '"Courier New", monospace' },
  { value: "plain", label: "Plain & clear", family: 'Verdana, Geneva, sans-serif' },
];
const EMOJI_STAMPS = [
  "💖", "😘", "🥰", "😍", "🤣", "😴", "🌸", "🦋", "🍓", "🧸", "🎀", "⭐",
  "🌈", "🔥", "💋", "🪩", "✨", "🐶", "🐱", "🦄", "🍰", "🎈", "💌", "🌙",
];
const CLIPART_STAMPS: Array<{ glyph: string; label: string }> = [
  { glyph: "♥", label: "heart" },
  { glyph: "♡", label: "outline heart" },
  { glyph: "★", label: "star" },
  { glyph: "☆", label: "outline star" },
  { glyph: "✿", label: "flower" },
  { glyph: "❀", label: "blossom" },
  { glyph: "☀", label: "sun" },
  { glyph: "☽", label: "moon" },
  { glyph: "♪", label: "music note" },
  { glyph: "♫", label: "music notes" },
  { glyph: "⚡", label: "lightning" },
  { glyph: "✦", label: "sparkle" },
  { glyph: "➜", label: "arrow" },
  { glyph: "❥", label: "heart flourish" },
];

type StampSpec = {
  kind: "text" | "emoji";
  value: string;
  color: string;
  size: number;
  font: string;
  bold: boolean;
  outline: boolean;
};

function drawStamp(ctx: CanvasRenderingContext2D, stamp: StampSpec, x: number, y: number) {
  const family =
    stamp.kind === "emoji"
      ? '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
      : (TEXT_FONTS.find((f) => f.value === stamp.font)?.family ?? "sans-serif");
  ctx.save();
  ctx.font = `${stamp.bold ? 700 : 600} ${stamp.size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (stamp.outline) {
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, stamp.size / 10);
    ctx.strokeStyle = stamp.color === "#F2D675" ? "#2B3440" : "#F7F9FB";
    ctx.strokeText(stamp.value, x, y);
  }
  ctx.fillStyle = stamp.color;
  ctx.fillText(stamp.value, x, y);
  ctx.restore();
}

function StampPanel({
  section,
  armed,
  onArm,
}: {
  section: "text" | "emoji";
  armed: StampSpec | null;
  onArm: (stamp: StampSpec | null) => void;
}) {
  const [stampText, setStampText] = useState("");
  const [color, setColor] = useState("#4A6FA5");
  const [size, setSize] = useState(section === "text" ? 56 : 72);
  const [font, setFont] = useState("hand");
  const [bold, setBold] = useState(true);
  const [outline, setOutline] = useState(true);
  const [picked, setPicked] = useState("");

  const textSpec: StampSpec = {
    kind: "text", value: stampText.trim(), color, size, font, bold, outline,
  };
  // Keep the armed stamp in step when options change after arming.
  useEffect(() => {
    if (section === "text" && armed?.kind === "text" && textSpec.value) onArm(textSpec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stampText, color, size, font, bold, outline]);
  useEffect(() => {
    if (section === "emoji" && armed?.kind === "emoji" && picked) {
      onArm({ kind: "emoji", value: picked, color, size, font: "emoji", bold: false, outline: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, size]);

  const colourRow = (label: string) => (
    <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-sm text-[var(--dim)]">Colour</span>
      {STAMP_COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          aria-label={`${label}: ${c.name}`}
          aria-pressed={color === c.value}
          onClick={() => setColor(c.value)}
          className="h-9 w-9 rounded-full border-2"
          style={{ backgroundColor: c.value, borderColor: color === c.value ? "#2B3440" : "#B9C7D6" }}
        />
      ))}
    </div>
  );
  const sizeRow = (label: string) => (
    <label className="mt-2 flex items-center gap-2 text-sm text-[var(--dim)]">
      Size {size}
      <input
        type="range" min={24} max={140} step={2} value={size} aria-label={label}
        onChange={(e) => setSize(Number(e.target.value))}
        className="w-36 accent-[#4A6FA5]"
      />
    </label>
  );

  if (section === "text") {
    const family = TEXT_FONTS.find((f) => f.value === font)?.family ?? "sans-serif";
    return (
      <div>
        <input
          {...FIELDS.addPiece.collage.elements.value}
          aria-label="Text to stamp on the picture"
          className={inputCls}
          placeholder="Type your words… e.g. I love you!"
          value={stampText}
          onChange={(e) => setStampText(e.target.value)}
        />
        {colourRow("Text colour")}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-[var(--dim)]">
            Font
            <select
              aria-label="Text font"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-base text-[var(--text)] [&>option]:bg-[var(--surface)]"
              value={font}
              onChange={(e) => setFont(e.target.value)}
            >
              {TEXT_FONTS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </label>
          <button
            type="button" aria-pressed={bold} className={chipCls}
            onClick={() => setBold(!bold)}
            style={bold ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          >
            Bold {bold ? "on" : "off"}
          </button>
          <button
            type="button" aria-pressed={outline} className={chipCls}
            onClick={() => setOutline(!outline)}
            style={outline ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          >
            Outline {outline ? "on" : "off"}
          </button>
        </div>
        {sizeRow("Text size")}
        <div
          aria-hidden="true"
          className="mt-2 flex min-h-16 items-center justify-center overflow-hidden rounded-xl bg-[#F7F9FB] px-3 py-2 text-center"
        >
          <span
            style={{
              fontFamily: family,
              color,
              fontSize: Math.min(size, 56),
              fontWeight: bold ? 700 : 600,
              lineHeight: 1.1,
              textShadow: outline ? "2px 0 0 #fff, -2px 0 0 #fff, 0 2px 0 #fff, 0 -2px 0 #fff" : undefined,
            }}
          >
            {stampText.trim() || "Your words here"}
          </span>
        </div>
        <button
          type="button"
          disabled={!stampText.trim()}
          onClick={() => onArm(textSpec)}
          className="mt-2 w-full rounded-xl bg-[var(--accent-red)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          {armed?.kind === "text"
            ? "Now tap the picture where the words should go"
            : "Place text — then tap the picture"}
        </button>
        {!stampText.trim() && (
          <p className="mt-1 text-xs text-[var(--dim)]">Type your words first, pick a colour, size and font, then tap the picture to stamp them on.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm font-semibold">Emoji</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Emoji stamps">
        {EMOJI_STAMPS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Stamp emoji ${emoji}`}
            aria-pressed={picked === emoji}
            onClick={() => {
              setPicked(emoji);
              onArm({ kind: "emoji", value: emoji, color, size, font: "emoji", bold: false, outline: false });
            }}
            className="flex h-12 w-12 items-center justify-center rounded-xl border text-3xl"
            style={{
              borderColor: picked === emoji ? "var(--accent)" : "var(--border)",
              backgroundColor: picked === emoji ? "var(--surface-2)" : "transparent",
            }}
          >
            {emoji}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm font-semibold">Clip art</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Clip art stamps">
        {CLIPART_STAMPS.map(({ glyph, label }) => (
          <button
            key={glyph}
            type="button"
            aria-label={`Stamp clip art ${label}`}
            aria-pressed={picked === glyph}
            onClick={() => {
              setPicked(glyph);
              onArm({ kind: "emoji", value: glyph, color, size, font: "emoji", bold: false, outline: false });
            }}
            className="flex h-12 w-12 items-center justify-center rounded-xl border text-3xl"
            style={{
              borderColor: picked === glyph ? "var(--accent)" : "var(--border)",
              backgroundColor: picked === glyph ? "var(--surface-2)" : "transparent",
              color,
            }}
          >
            {glyph}
          </button>
        ))}
      </div>
      {colourRow("Clip art colour")}
      {sizeRow("Emoji and clip art size")}
      <p className="mt-1 text-xs text-[var(--dim)]" aria-live="polite">
        {picked
          ? `Now tap the picture to stamp ${picked} there — tap as many times as you like.`
          : "Tap an emoji or clip-art piece, then tap the picture to stamp it on."}
      </p>
    </div>
  );
}

function DrawingPad({
  canvasRef, initialDataUrl, onChange,
}: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  initialDataUrl?: string;
  onChange?: (dataUrl: string) => void;
}) {
  const [tab, setTab] = useState<"draw" | "text" | "emoji">("draw");
  const [armedStamp, setArmedStamp] = useState<StampSpec | null>(null);
  const [color, setColor] = useState(PEN_COLORS[0] ?? "#4A6FA5");
  const [size, setSize] = useState(6);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#F7F9FB";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = initialDataUrl;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef]);

  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const snapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setUndoStack((stack) => [...stack.slice(-29), canvas.toDataURL()]);
    setRedoStack([]);
  };

  const restore = (dataUrl: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 0, 0); report(); };
    img.src = dataUrl;
  };
  const report = () => {
    const canvas = canvasRef.current;
    if (canvas) onChange?.(canvas.toDataURL("image/png"));
  };
  const undo = () => {
    const canvas = canvasRef.current;
    const prev = undoStack[undoStack.length - 1];
    if (!canvas || !prev) return;
    setRedoStack((stack) => [...stack, canvas.toDataURL()]);
    setUndoStack((stack) => stack.slice(0, -1));
    restore(prev);
  };
  const redo = () => {
    const canvas = canvasRef.current;
    const next = redoStack[redoStack.length - 1];
    if (!canvas || !next) return;
    setUndoStack((stack) => [...stack, canvas.toDataURL()]);
    setRedoStack((stack) => stack.slice(0, -1));
    restore(next);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        role="img"
        aria-label="Drawing pad — draw with your finger or mouse"
        className="aspect-[4/3] w-full touch-none rounded-xl border border-[var(--border)]"
        onPointerDown={(e) => {
          snapshot();
          if (armedStamp) {
            const ctx = canvasRef.current?.getContext("2d");
            const p = pos(e);
            if (ctx) drawStamp(ctx, armedStamp, p.x, p.y);
            report();
            return;
          }
          drawing.current = true;
          last.current = pos(e);
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !last.current) return;
          const ctx = canvasRef.current?.getContext("2d");
          if (!ctx) return;
          const p = pos(e);
          ctx.strokeStyle = color;
          ctx.lineWidth = size;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
        }}
        onPointerUp={() => { drawing.current = false; last.current = null; report(); }}
        onPointerCancel={() => { drawing.current = false; last.current = null; report(); }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={undoStack.length === 0} onClick={undo}>
          <Undo2 size={16} /> Undo
        </button>
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={redoStack.length === 0} onClick={redo}>
          <Redo2 size={16} /> Redo
        </button>
        {armedStamp && (
          <>
            <span className="text-sm text-[var(--dim)]" aria-live="polite">
              Tap the picture to stamp {armedStamp.kind === "text" ? `“${armedStamp.value}”` : armedStamp.value}
            </span>
            <button type="button" className={chipCls} onClick={() => setArmedStamp(null)}>
              <Check size={16} /> Done placing
            </button>
          </>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Drawing pad tabs">
        {([
          ["draw", "Draw"],
          ["text", "Text"],
          ["emoji", "Emoji & clip art"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => {
              setTab(value);
              if (value === "draw") setArmedStamp(null);
            }}
            className="rounded-xl border px-2 py-2.5 text-sm font-semibold"
            style={
              tab === value
                ? { backgroundColor: "var(--accent)", borderColor: "var(--accent)", color: "var(--on-accent)" }
                : { borderColor: "var(--border)", color: "var(--dim)" }
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label="Draw" className={tab === "draw" ? "mt-3" : "hidden"}>
        <div className="flex flex-wrap items-center gap-2">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Pen colour ${c}`}
              onClick={() => setColor(c)}
              className="h-9 w-9 rounded-full border-2"
              style={{ backgroundColor: c, borderColor: color === c ? "#2B3440" : "#B9C7D6" }}
            />
          ))}
          <label className="ml-1 flex items-center gap-2 text-sm text-[var(--dim)]">
            Brush
            <input
              type="range" min={2} max={24} value={size} aria-label="Brush size"
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-24 accent-[#4A6FA5]"
            />
          </label>
          <button
            type="button"
            className={chipCls}
            onClick={() => {
              snapshot();
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext("2d");
              if (!canvas || !ctx) return;
              ctx.fillStyle = "#F7F9FB";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              report();
            }}
          >
            <Eraser size={16} /> Clear
          </button>
        </div>
      </div>
      <div role="tabpanel" aria-label="Text" className={tab === "text" ? "mt-3" : "hidden"}>
        <StampPanel section="text" armed={armedStamp} onArm={setArmedStamp} />
      </div>
      <div role="tabpanel" aria-label="Emoji and clip art" className={tab === "emoji" ? "mt-3" : "hidden"}>
        <StampPanel section="emoji" armed={armedStamp} onArm={setArmedStamp} />
      </div>
    </div>
  );
}

/* ---------------- animation + card rendering ---------------- */

function AnimationPlayer({ frames, fps, label }: { frames: string[]; fps: number; label: string }) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const timer = window.setInterval(
      () => setFrame((f) => (f + 1) % frames.length),
      Math.max(80, 1000 / Math.max(1, fps)),
    );
    return () => window.clearInterval(timer);
  }, [playing, frames.length, fps]);
  const src = frames[Math.min(frame, frames.length - 1)];
  if (!src) return null;
  return (
    <div>
      <img src={src} alt={label} className="w-full rounded-xl border border-[var(--border)]" />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={playing ? "Pause animation" : "Play animation"}
          onClick={() => setPlaying(!playing)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
        >
          {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? "Pause" : "Play"}
        </button>
        <span className="text-xs text-[var(--dim)]">
          Frame {Math.min(frame, frames.length - 1) + 1} of {frames.length} · {fps} fps
        </span>
        <span className="ml-auto flex max-w-[45%] flex-wrap justify-end gap-1" aria-hidden="true">
          {frames.map((_, i) => (
            <span
              key={i}
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: i === frame ? "var(--accent)" : "var(--border)" }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/* Template keys are stored on posted cards, so they stay; the
   names and colours wear the skin palette now. love/blush are the
   two the contribution evidence page pays for (Skin and Butter). */
const CARD_TEMPLATES: Record<CardDesign["template"], { label: string; bg: string; fg: string; sub: string }> = {
  love: { label: "Skin", bg: "linear-gradient(150deg,#4A6FA5,#8A6D1F 75%)", fg: "#ffffff", sub: "#EDF1F5" },
  midnight: { label: "Deep slate", bg: "linear-gradient(150deg,#2B3440,#1E2733 75%)", fg: "#EDF1F5", sub: "#B9C7D6" },
  blush: { label: "Butter", bg: "linear-gradient(150deg,#FBF0BE,#F2D675)", fg: "#5C4700", sub: "#7A5C00" },
  bold: { label: "Slate", bg: "linear-gradient(150deg,#4A6FA5,#35507A)", fg: "#ffffff", sub: "#DCE5EE" },
};
const CARD_STICKERS: Record<CardDesign["sticker"], string> = {
  heart: "♥", star: "★", music: "♪", flower: "✿", moon: "☾", none: "",
};

function CardPreview({ card, fromName }: { card: CardDesign; fromName?: string }) {
  const t = CARD_TEMPLATES[card.template];
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[var(--border)] p-6 text-center"
      style={{ background: t.bg, color: t.fg }}
    >
      {CARD_STICKERS[card.sticker] && (
        <span aria-hidden="true" className="absolute -right-2 -top-4 text-[92px] leading-none opacity-25">
          {CARD_STICKERS[card.sticker]}
        </span>
      )}
      {CARD_STICKERS[card.sticker] && (
        <p aria-hidden="true" className="text-3xl leading-none">{CARD_STICKERS[card.sticker]}</p>
      )}
      <p className="font-hand mt-2 text-4xl font-bold leading-tight">{card.headline || "Your headline"}</p>
      {card.message && (
        <p className="mx-auto mt-2 max-w-sm whitespace-pre-wrap text-base leading-relaxed" style={{ color: t.sub }}>
          {card.message}
        </p>
      )}
      {(card.signature || fromName) && (
        <p className="font-hand mt-4 text-2xl font-semibold">— {card.signature || fromName}</p>
      )}
    </div>
  );
}

/* ---------------- piece card ---------------- */

function PieceCard({
  piece, me, verified, bonus, board, invalidate, onNote,
}: {
  piece: Piece;
  me: Person;
  verified: boolean;
  bonus?: { synergyDelta: number; synergyReason: string };
  board?: Board;
  invalidate?: () => void;
  onNote?: (note: string) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const Meta = KIND_META[piece.kind];
  const Icon = Meta.icon;
  return (
    <article
      className="rounded-2xl border p-4"
      style={{
        ...personCardVars(piece.person),
        borderColor: PERSON_COLOR[piece.person],
        background: `linear-gradient(165deg, ${PERSON_TINT[piece.person]}, var(--surface) 135%)`,
      }}
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span
          className="font-hand text-2xl font-bold leading-none"
          style={{ color: PERSON_COLOR[piece.person] }}
        >
          {NAME[piece.person]}
        </span>
        <span className="inline-flex items-center gap-1 text-[var(--dim)]">
          <Icon size={15} /> {Meta.label}
        </span>
        {bonus && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-xs font-bold text-[var(--accent)]">
            📁 Bonus project
          </span>
        )}
        <span className="ml-auto text-xs text-[var(--dim)]">{fmtDate(piece.createdAt)}</span>
      </header>
      {piece.prompt && (
        <p className="mt-1 text-xs italic text-[var(--dim)]">
          {piece.brief ? `${piece.brief.kind} brief` : "Prompt"}: {piece.prompt}
        </p>
      )}
      <PieceMeta piece={piece} />
      {piece.title && <h3 className="font-hand mt-2 text-3xl font-semibold leading-tight">{piece.title}</h3>}
      {piece.body && piece.kind !== "limerick" && piece.kind !== "book" && <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed">{piece.body}</p>}
      {piece.link && (
        <a
          href={piece.link}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--accent-red)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]"
        >
          <Play size={16} /> Open the song
        </a>
      )}
      {piece.imageUrl && (
        <img
          src={piece.imageUrl}
          alt={piece.kind === "drawing" ? `Drawing by ${NAME[piece.person]}` : `Photo from ${NAME[piece.person]}`}
          className="mt-3 w-full rounded-xl border border-[var(--border)]"
        />
      )}
      {piece.kind === "animation" && piece.animationFrames.length > 0 && (
        <div className="mt-3">
          <AnimationPlayer
            frames={piece.animationFrames}
            fps={piece.animationFps ?? 4}
            label={`Animation by ${NAME[piece.person]}`}
          />
        </div>
      )}
      {piece.kind === "card" && piece.card && (
        <div className="mt-3">
          <CardPreview card={piece.card} fromName={NAME[piece.person]} />
        </div>
      )}
      {piece.kind === "collage" && piece.collage && (
        <div className="mt-3">
          <CollagePreview
            background={piece.collage.background}
            elements={piece.collage.elements}
            label={`Scrapbook collage by ${NAME[piece.person]}`}
          />
        </div>
      )}
      {piece.kind === "limerick" && piece.body && (
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-center">
          {piece.body.split("\n").map((line, i) => (
            <p key={i} className={`font-hand text-2xl leading-snug ${i === 2 || i === 3 ? "pl-6" : ""}`}>
              <span className="mr-2 text-base font-bold" style={{ color: i === 2 || i === 3 ? "var(--danger)" : "var(--accent)" }}>
                {LIMERICK_RHYME[i] ?? ""}
              </span>
              {line}
            </p>
          ))}
        </div>
      )}
      {piece.kind === "book" && piece.book && (
        <div className="mt-3">
          <BookReader
            title={piece.title ?? "Our mini book"}
            dedication={piece.book.dedication}
            coverSrc={piece.book.coverSrc}
            pages={piece.book.pages.map((pg) => ({ text: pg.text, image: pg.src }))}
            fromName={NAME[piece.person]}
            forName={NAME[other(piece.person)]}
          />
        </div>
      )}
      {piece.kind === "tune" && piece.tuneNotes.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
            disabled={playing}
            onClick={() => {
              setPlaying(true);
              const ms = playSequence(piece.tuneNotes, piece.tuneTempo ?? 110, piece.tuneDurations);
              window.setTimeout(() => setPlaying(false), ms + 200);
            }}
          >
            <Play size={16} />{" "}
            {playing
              ? "Playing…"
              : piece.tuneTempo
                ? `Play the tune · ${piece.tuneTempo} BPM`
                : "Play the tune"}
          </button>
          {piece.tuneTempo && (
            <p className="mt-2 text-xs font-semibold text-[var(--dim)]">
              {piece.tuneTempo} BPM
              {piece.tuneBars ? ` · ${piece.tuneBeatsPerBar ?? BEATS_PER_BAR}/4 · ${piece.tuneBars} ${piece.tuneBars === 1 ? "bar" : "bars"}` : ""}
            </p>
          )}
          <p className="mt-1 text-xs text-[var(--dim)]">
            {tuneSummary(
              piece.tuneNotes,
              piece.tuneDurations,
              piece.tuneBars ??
                Math.max(
                  1,
                  Math.ceil(
                    totalBeats(piece.tuneDurations) / (piece.tuneBeatsPerBar ?? BEATS_PER_BAR),
                  ),
                ),
              piece.tuneBeatsPerBar ?? BEATS_PER_BAR,
            )}
          </p>
        </div>
      )}
      {piece.reaction && (
        <p className="mt-3 flex items-center gap-2 text-sm">
          <span className="text-3xl leading-none" aria-hidden="true">{piece.reaction.emoji}</span>
          <span className="font-semibold" style={{ color: PERSON_COLOR[piece.reaction.by] }}>
            {NAME[piece.reaction.by]} reacted
          </span>
          <span className="text-xs text-[var(--dim)]">{fmtDate(piece.reaction.at)}</span>
        </p>
      )}
      {bonus && (
        <p className="mt-3 rounded-xl bg-[var(--surface-2)] p-2.5 text-sm leading-relaxed text-[var(--dim)]">
          <span className="font-bold text-[var(--accent)]">
            {bonus.synergyDelta > 0 ? `Resonance +${bonus.synergyDelta}` : "No Resonance points"}
          </span>{" "}
          — {bonus.synergyReason}. Filed outside the turns; the turn didn't move. 💗
        </p>
      )}
      {!bonus && piece.kind === "note" && <NoteComments piece={piece} me={me} verified={verified} />}
      {!bonus && board && invalidate && onNote && (
        <PieceActions board={board} piece={piece} invalidate={invalidate} onNote={onNote} />
      )}
    </article>
  );
}

/* Comments under a note: both of them can comment as themselves,
   whatever the turn — comments never move the turn. Only a comment's
   maker sees (and can use) its edit/delete controls; the server checks
   the same rule, so nobody can change the other's words. */
function NoteComments({ piece, me, verified }: { piece: Piece; me: Person; verified: boolean }) {
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const add = useMutation({
    mutationFn: (body: string) => api.addNoteComment({ pieceId: piece.id, body }),
    onSuccess: () => { setDraft(""); setDraftError(""); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't post that comment."),
  });
  const edit = useMutation({
    mutationFn: (args: { commentId: number; body: string }) => api.editNoteComment(args),
    onSuccess: () => { setEditingId(null); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't save that edit."),
  });
  const remove = useMutation({
    mutationFn: (commentId: number) => api.deleteNoteComment({ commentId }),
    onSuccess: () => { setConfirmDeleteId(null); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't delete that comment."),
  });

  const submit = () => {
    if (!draft.trim()) {
      setDraftError("Write your comment first.");
      return;
    }
    add.mutate(draft.trim());
  };
  const submitEdit = (commentId: number) => {
    if (!editDraft.trim()) {
      setError("Write your comment first — or delete it instead.");
      return;
    }
    edit.mutate({ commentId, body: editDraft.trim() });
  };

  return (
    <section
      aria-label={`Comments on ${NAME[piece.person]}'s note`}
      className="mt-4 border-t border-[var(--border)] pt-3"
    >
      <h4 className="flex items-center gap-1.5 text-sm font-bold text-[var(--dim)]">
        <MessageCircle size={15} /> Comments
        {piece.comments.length > 0 && <span>· {piece.comments.length}</span>}
      </h4>
      {piece.comments.length === 0 ? (
        <p className="mt-1.5 text-sm text-[var(--dim)]">
          No comments yet — either of you can say something under this note, turn or not. 💬
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {piece.comments.map((comment) => {
            const mine = verified && comment.person === me;
            const editing = editingId === comment.id;
            return (
              <li
                key={comment.id}
                className="rounded-xl border bg-[var(--surface-2)] px-3 py-2"
                style={{ borderColor: PERSON_COLOR[comment.person] }}
              >
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-hand text-xl font-bold leading-none" style={{ color: PERSON_COLOR[comment.person] }}>
                    {NAME[comment.person]}
                  </span>
                  <span className="text-xs text-[var(--dim)]">
                    {fmtDate(comment.createdAt)}{comment.edited ? " · edited" : ""}
                  </span>
                </p>
                {editing ? (
                  <div className="mt-1.5">
                    <label className="sr-only" htmlFor={`edit-comment-${comment.id}`}>
                      Edit your comment
                    </label>
                    <textarea
                      id={`edit-comment-${comment.id}`}
                      {...FIELDS.editNoteComment.body}
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)]"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={edit.isPending}
                        onClick={() => submitEdit(comment.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                      >
                        <Check size={15} /> Save comment
                      </button>
                      <button
                        type="button"
                        disabled={edit.isPending}
                        onClick={() => { setEditingId(null); setError(""); }}
                        className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-0.5 whitespace-pre-wrap text-base leading-relaxed">{comment.body}</p>
                    {mine && (
                      confirmDeleteId === comment.id ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">Delete your comment?</span>
                          <button
                            type="button"
                            disabled={remove.isPending}
                            onClick={() => remove.mutate(comment.id)}
                            className="rounded-full bg-[var(--accent-red)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                          >
                            Yes, delete it
                          </button>
                          <button
                            type="button"
                            disabled={remove.isPending}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
                          >
                            Keep it
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1 flex flex-wrap gap-1">
                          <button
                            type="button"
                            aria-label="Edit my comment"
                            onClick={() => {
                              setEditingId(comment.id);
                              setEditDraft(comment.body);
                              setConfirmDeleteId(null);
                              setError("");
                            }}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-[var(--dim)]"
                          >
                            <PenLine size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            aria-label="Delete my comment"
                            onClick={() => { setConfirmDeleteId(comment.id); setError(""); }}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-[var(--danger)]"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      )
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {verified ? (
        <div className="mt-2.5">
          <label className="sr-only" htmlFor={`add-comment-${piece.id}`}>
            Comment on {NAME[piece.person]}'s note as {NAME[me]}
          </label>
          <textarea
            id={`add-comment-${piece.id}`}
            {...FIELDS.addNoteComment.body}
            rows={2}
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setDraftError(""); }}
            placeholder={`Comment as ${NAME[me]}…`}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-base text-[var(--text)] placeholder:text-[var(--dim)]"
          />
          {draftError && <p role="alert" className="mt-1 text-sm text-[var(--danger)]">{draftError}</p>}
          <button
            type="button"
            disabled={add.isPending}
            aria-label={`Post comment on ${NAME[piece.person]}'s note`}
            onClick={submit}
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
          >
            <Send size={15} /> {add.isPending ? "Posting…" : "Post comment"}
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-[var(--dim)]">
          Open the Space from inside Muse as yourself to comment. 💗
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
    </section>
  );
}

/* Last project done, shown right under whose turn it is so the newest
   piece is the first thing either of them sees — compact, with the full
   piece one tap away in the pieces tab. The other party can respond to
   their partner's project with an emoji by long-pressing this card (or
   tapping the react button); the reaction shows here and on the piece
   itself, visible to both. The maker can't react to their own project. */
/* Keep in sync with REACTION_EMOJIS in server/src/actions.ts. */
const REACTION_EMOJIS = [
  "❤️", "💖", "😍", "🥰", "😘", "🔥", "✨", "👏",
  "😂", "🥹", "😭", "🤩", "💯", "🌹", "🫶", "👍",
  "🙌", "🎉", "😮", "🤔", "🥳", "💋", "⭐", "🐾",
];

function LastProject({
  piece,
  piecesTitle,
  me,
  verified,
  invalidate,
  onSeeAll,
}: {
  piece: Piece | undefined;
  piecesTitle: string;
  me: Person;
  verified: boolean;
  invalidate: () => void;
  onSeeAll: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const pressTimer = useRef<number | null>(null);
  const pressStart = useRef<{ x: number; y: number } | null>(null);

  const react = useMutation({
    mutationFn: (emoji: string | null) =>
      api.reactToPiece({ pieceId: piece?.id ?? 0, emoji }),
    onSuccess: () => { setPickerOpen(false); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't leave that reaction."),
    onSettled: invalidate,
  });

  if (!piece) {
    return (
      <section
        aria-label="Last project"
        className="mx-auto mt-4 max-w-md rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/70 p-4 text-center"
      >
        <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
          <History size={15} /> Last project
        </p>
        <p className="mt-1.5 text-sm text-[var(--dim)]">
          Nothing posted yet — the first turn starts your collection. 💗
        </p>
      </section>
    );
  }
  const Meta = KIND_META[piece.kind];
  const Icon = Meta.icon;
  const thumb =
    piece.imageUrl ??
    piece.animationFrames[0] ??
    piece.book?.coverSrc ??
    null;
  const canReact = verified && me !== piece.person;
  const reaction = piece.reaction;

  const cancelPress = () => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressStart.current = null;
  };
  const startPress = (e: React.PointerEvent) => {
    if (!canReact || pickerOpen) return;
    // Buttons and links inside the card keep their own taps.
    if ((e.target as HTMLElement).closest("button, a")) return;
    pressStart.current = { x: e.clientX, y: e.clientY };
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      setPickerOpen(true);
      setError("");
      try {
        navigator.vibrate?.(40);
      } catch {
        // No vibration on this device.
      }
    }, 500);
  };
  const movePress = (e: React.PointerEvent) => {
    if (!pressStart.current) return;
    if (Math.hypot(e.clientX - pressStart.current.x, e.clientY - pressStart.current.y) > 12) {
      cancelPress();
    }
  };

  return (
    <section
      aria-label={`Last project: ${Meta.label} by ${NAME[piece.person]}${canReact ? ". Long-press to react with an emoji." : ""}`}
      className="relative mx-auto mt-4 max-w-md rounded-2xl border-2 p-4 text-left shadow-[0_10px_36px_rgba(74,111,165,0.18)]"
      style={{
        ...personCardVars(piece.person),
        background: `linear-gradient(165deg, ${PERSON_TINT[piece.person]}, var(--surface) 135%)`,
        borderColor: PERSON_COLOR[piece.person],
        WebkitTouchCallout: canReact ? "none" : undefined,
        userSelect: canReact ? "none" : undefined,
      }}
      onPointerDown={startPress}
      onPointerUp={cancelPress}
      onPointerLeave={cancelPress}
      onPointerCancel={cancelPress}
      onPointerMove={movePress}
      onContextMenu={(e) => {
        if (canReact) e.preventDefault();
      }}
    >
      <div className="flex items-center gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
          <History size={15} /> Last project
        </p>
        <span className="ml-auto text-xs text-[var(--dim)]">{fmtDate(piece.createdAt)}</span>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span
          className="font-hand text-2xl font-bold leading-none"
          style={{ color: PERSON_COLOR[piece.person] }}
        >
          {NAME[piece.person]}
        </span>
        <span className="inline-flex items-center gap-1 text-[var(--dim)]">
          <Icon size={15} /> {Meta.label}
        </span>
        {piece.kind === "animation" && piece.animationFrames.length > 0 && (
          <span className="text-xs text-[var(--dim)]">
            {piece.animationFrames.length} frames
          </span>
        )}
        {piece.kind === "book" && piece.book && (
          <span className="text-xs text-[var(--dim)]">
            {piece.book.pages.length} pages
          </span>
        )}
      </p>
      {piece.title && (
        <h2 className="font-hand mt-1 text-3xl font-semibold leading-tight">{piece.title}</h2>
      )}
      {thumb && (
        <img
          src={thumb}
          alt={
            piece.kind === "drawing"
              ? `Drawing by ${NAME[piece.person]}`
              : piece.kind === "animation"
                ? `First frame of ${NAME[piece.person]}'s animation`
                : piece.kind === "book"
                  ? `Cover of ${NAME[piece.person]}'s mini book`
                  : `Photo from ${NAME[piece.person]}`
          }
          className="mt-3 h-44 w-full rounded-xl border border-[var(--border)] object-cover"
          draggable={false}
        />
      )}
      {piece.kind === "card" && piece.card && (
        <div className="mt-3">
          <CardPreview card={piece.card} fromName={NAME[piece.person]} />
        </div>
      )}
      {piece.kind === "collage" && piece.collage && (
        <div className="mx-auto mt-3 max-w-[210px]">
          <CollagePreview
            background={piece.collage.background}
            elements={piece.collage.elements}
            label={`Scrapbook collage by ${NAME[piece.person]}`}
          />
        </div>
      )}
      {piece.body && (
        <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-base leading-relaxed">
          {piece.body}
        </p>
      )}
      {piece.kind === "tune" && piece.tuneNotes.length > 0 && (
        <p className="mt-2 text-sm text-[var(--dim)]">
          {piece.tuneTempo ? `${piece.tuneTempo} BPM · ` : ""}
          {tuneSummary(
            piece.tuneNotes,
            piece.tuneDurations,
            piece.tuneBars ??
              Math.max(
                1,
                Math.ceil(
                  totalBeats(piece.tuneDurations) / (piece.tuneBeatsPerBar ?? BEATS_PER_BAR),
                ),
              ),
            piece.tuneBeatsPerBar ?? BEATS_PER_BAR,
          )}
        </p>
      )}
      {piece.prompt && (
        <p className="mt-2 text-xs italic text-[var(--dim)]">Prompt: {piece.prompt}</p>
      )}

      {/* The partner's emoji reaction — or the invitation to leave one. */}
      {reaction ? (
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 bg-[var(--surface-2)] text-3xl leading-none"
            style={{ borderColor: PERSON_COLOR[reaction.by] }}
            aria-hidden="true"
          >
            {reaction.emoji}
          </span>
          <span className="text-sm">
            <span className="font-bold" style={{ color: PERSON_COLOR[reaction.by] }}>
              {NAME[reaction.by]}
            </span>{" "}
            reacted to {NAME[piece.person]}'s project
            <span className="block text-xs text-[var(--dim)]">{fmtDate(reaction.at)}</span>
          </span>
        </p>
      ) : (
        <p className="mt-3 text-sm text-[var(--dim)]">
          {canReact
            ? `No reaction yet — long-press this project to respond to ${NAME[piece.person]} with an emoji 💗`
            : verified
              ? `Waiting on ${NAME[other(piece.person)]}'s emoji reaction — they long-press here to leave one 💗`
              : "No emoji reaction yet."}
        </p>
      )}

      {pickerOpen && canReact && (
        <div
          role="dialog"
          aria-label={`React to ${NAME[piece.person]}'s project with an emoji`}
          className="panel-in mt-3 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface-2)] p-3"
        >
          <p className="flex items-center justify-between gap-2 text-sm font-bold">
            React to {NAME[piece.person]}'s project
            <button
              type="button"
              aria-label="Close emoji picker"
              onClick={() => setPickerOpen(false)}
              className="rounded-lg p-1 text-[var(--dim)]"
            >
              <X size={18} />
            </button>
          </p>
          <div className="mt-2 grid grid-cols-8 gap-1.5">
            {REACTION_EMOJIS.map((emoji) => {
              const selected = reaction?.emoji === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  disabled={react.isPending}
                  aria-label={`React with ${emoji}`}
                  aria-pressed={selected}
                  onClick={() => react.mutate(emoji)}
                  className="flex h-11 items-center justify-center rounded-xl border text-2xl leading-none disabled:opacity-85 disabled:saturate-50"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border)",
                    backgroundColor: selected ? "var(--accent)" : "var(--surface-2)",
                  }}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
          {reaction && (
            <button
              type="button"
              disabled={react.isPending}
              onClick={() => react.mutate(null)}
              className="mt-2 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm font-semibold text-[var(--danger)] disabled:opacity-85 disabled:saturate-50"
            >
              Remove my reaction
            </button>
          )}
          {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
        </div>
      )}

      {piece.kind === "note" && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-[var(--dim)]">
          <MessageCircle size={15} />
          {piece.comments.length === 0
            ? "No comments under this note yet — either of you can add one."
            : `${piece.comments.length} comment${piece.comments.length === 1 ? "" : "s"} under this note.`}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onSeeAll}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--text)]"
        >
          See it in {piecesTitle} <ChevronRight size={16} />
        </button>
        {piece.kind === "note" && verified && (
          <button
            type="button"
            onClick={onSeeAll}
            aria-label={`Comment on ${NAME[piece.person]}'s note`}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--text)]"
          >
            <MessageCircle size={15} /> Comment on this note
          </button>
        )}
        {canReact && !pickerOpen && (
          <button
            type="button"
            aria-label={`React with an emoji to ${NAME[piece.person]}'s project`}
            onClick={() => { setPickerOpen(true); setError(""); }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--text)]"
          >
            {reaction ? reaction.emoji : "💗"} {reaction ? "Change reaction" : "React with emoji"}
          </button>
        )}
      </div>
      {error && !pickerOpen && (
        <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>
      )}
    </section>
  );
}

/* ---------------- ops queue ---------------- */

const NOTICE_META = {
  shop: { label: "Shop", icon: ShoppingCart },
  reminder: { label: "Reminder", icon: Bell },
  note: { label: "Note", icon: NotebookPen },
} as const;

type AlarmChoice = "both" | "me" | "partner";
function alarmChoiceToFor(choice: AlarmChoice, me: Person): "nyx" | "gang" | "both" {
  return choice === "both" ? "both" : choice === "me" ? me : other(me);
}
function alarmForToChoice(alarmFor: Notice["alarmFor"], me: Person): AlarmChoice {
  if (alarmFor === "both" || alarmFor === null) return "both";
  return alarmFor === me ? "me" : "partner";
}

/* Who the alarm rings for: both of you (default), just the setter, or just
   their partner. Muse delivers it to each named party through their own
   Muse access when the time comes. */
function AlarmForPicker({
  value, onChange, me, label,
}: {
  value: AlarmChoice;
  onChange: (choice: AlarmChoice) => void;
  me: Person;
  label: string;
}) {
  const options: Array<{ id: AlarmChoice; text: string }> = [
    { id: "both", text: "🔔 Both of us" },
    { id: "me", text: `Just me (${NAME[me]})` },
    { id: "partner", text: `Just ${NAME[other(me)]}` },
  ];
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((option) => {
          const active = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.id)}
              className="rounded-full border px-3 py-1.5 text-sm font-semibold"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                backgroundColor: active ? "var(--accent)" : "transparent",
                color: active ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              {option.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function quickAlarmTimes(): Array<{ label: string; date: Date }> {
  const now = new Date();
  const inHour = new Date(now.getTime() + 60 * 60_000);
  const tonight = new Date(now);
  tonight.setHours(19, 0, 0, 0);
  if (tonight.getTime() <= now.getTime()) tonight.setDate(tonight.getDate() + 1);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return [
    { label: "In 1 hour", date: inHour },
    { label: tonight.getDate() === now.getDate() ? "Tonight 7pm" : "Tomorrow 7pm", date: tonight },
    { label: "Tomorrow 9am", date: tomorrow },
  ];
}

/* Bonus project file: projects made outside the individual turns,
   filed here in the ops-queue section anytime, as yourself. Separate
   from turn pieces — filing never moves the turn. Write one here, or
   file something you've made in Studio. It may score Resonance points
   (demonstrated contribution, dampened by frequency,
   timing against the turns, and generic/repeated content, capped so it
   can't be farmed); the delta and reason are shown to the maker. */
type BonusResult = { synergyDelta: number; synergyScore: number; synergyReason: string; synergyRated: boolean };

function BonusProjectFile({
  board,
  invalidate,
  studioCreations,
  onFileStudio,
  filingStudio,
}: {
  board: Board;
  invalidate: () => void;
  studioCreations: Array<{ kind: Kind; label: string }>;
  onFileStudio: (kind: Kind, title: string, body: string) => Promise<BonusResult | null>;
  filingStudio: boolean;
}) {
  const me = board.me;
  const textKinds: Kind[] = ["note", "poem", "song", "roast", "limerick"];
  const [kind, setKind] = useState<Kind>("note");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const isStudioKind = studioCreations.some((c) => c.kind === kind);

  const fileText = useMutation({
    mutationFn: () =>
      api.addBonusProject({
        kind,
        title: title.trim() || undefined,
        body: body.trim() || undefined,
        link: kind === "song" ? link.trim() || undefined : undefined,
      }),
    onSuccess: (result) => {
      setTitle("");
      setBody("");
      setLink("");
      setError("");
      setSuccess(
        `📁 Filed in the bonus project file as ${NAME[me]} — the turn didn't move, it's still ${NAME[board.turn]}'s. ${
          result.synergyDelta > 0
            ? `Resonance +${result.synergyDelta} → ${result.synergyScore}/100 (${result.synergyReason}). 💗`
            : result.synergyRated
              ? `No Resonance points this time (${result.synergyReason}) — filed all the same.`
              : `Resonance stays unrated — no evidence yet (${result.synergyReason}). Filed all the same.`
        }`,
      );
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Couldn't file that bonus project."),
    onSettled: invalidate,
  });

  const submit = async () => {
    setSuccess("");
    if (!board.verified) {
      setError("Open the Space from inside Muse as yourself to file a bonus project.");
      return;
    }
    if (isStudioKind) {
      const result = await onFileStudio(kind, title.trim(), body.trim());
      if (result) {
        setTitle("");
        setBody("");
        setError("");
        setSuccess(
          `📁 Filed in the bonus project file as ${NAME[me]} — the turn didn't move, it's still ${NAME[board.turn]}'s. ${
            result.synergyDelta > 0
              ? `Resonance +${result.synergyDelta} → ${result.synergyScore}/100 (${result.synergyReason}). 💗`
              : result.synergyRated
                ? `No Resonance points this time (${result.synergyReason}) — filed all the same.`
                : `Resonance stays unrated — no evidence yet (${result.synergyReason}). Filed all the same.`
          }`,
        );
      }
      return;
    }
    if ((kind === "poem" || kind === "note" || kind === "roast" || kind === "limerick") && !body.trim()) {
      setError(
        kind === "poem" ? "Write a few lines first." :
        kind === "roast" ? "Write your adversarial review first — the review studio can help." :
        kind === "limerick" ? "Write your five limerick lines first." :
        "Write your note first.",
      );
      return;
    }
    if (kind === "song" && !title.trim() && !link.trim() && !body.trim()) {
      setError("Add the song name, a link, or why you chose it.");
      return;
    }
    setError("");
    fileText.mutate();
  };

  return (
    <section
      id="bonus-file"
      aria-label="Bonus project file"
      className="mt-8 scroll-mt-44 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4"
    >
      <h3 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        📁 Bonus project file
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Projects made <strong className="text-[var(--text)]">outside your turns</strong>,
        filed here anytime, as yourself — separate from turn pieces, and filing
        one <strong className="text-[var(--text)]">never moves the turn</strong>.
        It may score Resonance points: demonstrated contribution counts,
        frequent or generic filing counts for less and less, and there's
        a cap so Resonance can't be farmed. You'll be told the points and why.
        Once filed, it stays in the file. 💗
      </p>
      {board.verified && (
        <div className="mt-3">
          <SideRule />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Bonus project type">
        {textKinds.map((k) => {
          const Icon = KIND_META[k].icon;
          const active = kind === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active}
              aria-label={`Bonus ${KIND_META[k].label}`}
              onClick={() => setKind(k)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                backgroundColor: active ? "var(--accent)" : "transparent",
                color: active ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              <Icon size={16} /> {KIND_META[k].label}
            </button>
          );
        })}
        {studioCreations.map((creation) => {
          const Icon = KIND_META[creation.kind].icon;
          const active = kind === creation.kind;
          return (
            <button
              key={creation.kind}
              type="button"
              aria-pressed={active}
              aria-label={`File my Studio ${KIND_META[creation.kind].label} as a bonus project`}
              onClick={() => setKind(creation.kind)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
              style={{
                borderColor: active ? "var(--accent-red)" : "var(--border)",
                backgroundColor: active ? "var(--accent-red)" : "transparent",
                color: active ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              <Icon size={16} /> {creation.label}
            </button>
          );
        })}
      </div>
      {studioCreations.length === 0 && (
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          Made a tune, animation, card, collage, mini book or drawing in Studio?
          Bring it to your piece first and it'll show up here to file as a bonus —
          or use “Save to bonus file instead” under the composer in Create.
        </p>
      )}
      <form
        className="mt-3 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {kind !== "note" && (
          <input
            {...FIELDS.addBonusProject.title}
            aria-label="Bonus project title (optional)"
            className={inputCls}
            placeholder={kind === "song" ? "Song name / artist" : "Title (optional)"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
        {kind === "song" && (
          <input
            {...FIELDS.addBonusProject.link}
            aria-label="Bonus song link (optional)"
            className={inputCls}
            placeholder="Link to the song (optional) — YouTube, Spotify…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        )}
        <textarea
          {...FIELDS.addBonusProject.body}
          aria-label={
            kind === "poem" ? "Your bonus poem" :
            kind === "song" ? "Why this bonus song" :
            kind === "roast" ? "Your bonus roast" :
            kind === "limerick" ? "Your bonus limerick, five lines" :
            kind === "note" ? "Your bonus note" :
            "A few words with your bonus project (optional)"
          }
          className={`${inputCls} min-h-24 resize-y`}
          placeholder={
            isStudioKind
              ? "A few words with it (optional)…"
              : kind === "poem" ? "Write it your way — rough is fine…"
              : kind === "song" ? "Why this song? What does it say for you?"
              : kind === "roast" ? "Your roast — lovingly savage…"
              : kind === "limerick" ? "Five lines, AABBA…"
              : "Say it how it comes out…"
          }
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
        {success && (
          <p role="status" className="rounded-xl bg-[var(--surface-2)] p-3 text-sm font-semibold leading-relaxed text-[var(--accent)]">
            {success}
          </p>
        )}
        <button
          type="submit"
          disabled={fileText.isPending || filingStudio || !board.verified}
          aria-label={`File bonus project as ${NAME[me]}`}
          className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          {fileText.isPending || filingStudio
            ? "Filing…"
            : `📁 File as ${NAME[me]}'s bonus project — turn doesn't move`}
        </button>
        {!board.verified && (
          <p className="text-center text-xs text-[var(--dim)]">
            Open the Space from inside Muse as yourself to file a bonus project.
          </p>
        )}
      </form>

      <h4 className="font-hand mt-6 text-3xl font-bold">
        In the file{" "}
        <span className="text-xl text-[var(--dim)]">
          · {board.bonusProjects.length} bonus {board.bonusProjects.length === 1 ? "project" : "projects"}
        </span>
      </h4>
      {board.bonusProjects.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
          Nothing filed yet. The first just-because project goes here. 💗
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          {board.bonusProjects.map((bonus) => (
            <PieceCard
              key={bonus.id}
              piece={bonus}
              me={me}
              verified={board.verified}
              bonus={{ synergyDelta: bonus.synergyDelta, synergyReason: bonus.synergyReason }}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function NoticeBoard({
  board, invalidate, bonusFile,
}: {
  board: Board;
  invalidate: () => void;
  bonusFile: React.ReactNode;
}) {
  const title = board.settings.noticesTitle;
  const me = board.me;
  const now = useNowTick(30_000);
  const [category, setCategory] = useState<keyof typeof NOTICE_META>("shop");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [remindLocal, setRemindLocal] = useState("");
  const [alarmChoice, setAlarmChoice] = useState<AlarmChoice>("both");
  const [editingAlarmId, setEditingAlarmId] = useState<number | null>(null);
  const [editLocal, setEditLocal] = useState("");
  const [editChoice, setEditChoice] = useState<AlarmChoice>("both");
  const [timezone, setTimezone] = useState("Australia/Brisbane");

  const add = useMutation({
    mutationFn: () =>
      api.addNotice({
        category,
        text: text.trim(),
        ...(category === "reminder"
          ? {
              remindAt: new Date(remindLocal).toISOString(),
              alarmFor: alarmChoiceToFor(alarmChoice, me),
              timezone,
            }
          : {}),
      }),
    onSuccess: () => {
      if (category === "reminder") {
        setSuccess(
          `⏰ Reminder ping set for ${fmtAlarm(new Date(remindLocal).toISOString())} (${timezone}) — the recipient agent is pinged Muse-to-Muse even if the Space is closed, and the reminder reports honestly how it landed.`,
        );
      } else {
        setSuccess("");
      }
      setText("");
      setError("");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't pin that notice."),
    onSettled: invalidate,
  });
  const toggle = useMutation({
    mutationFn: (n: Notice) => api.toggleNotice({ id: n.id, done: !n.done }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't update that notice."),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: (n: Notice) => api.deleteNotice({ id: n.id }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't take that notice down."),
    onSettled: invalidate,
  });
  const ack = useMutation({
    mutationFn: (n: Notice) => api.ackNotice({ id: n.id }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't acknowledge that item."),
    onSettled: invalidate,
  });
  const saveAlarm = useMutation({
    mutationFn: (args: { id: number; remindAt: string | null; alarmFor?: "nyx" | "gang" | "both" }) =>
      api.setNoticeAlarm(args),
    onSuccess: (_result, args) => {
      setEditingAlarmId(null);
      setError("");
      setSuccess(
        args.remindAt
          ? `⏰ Reminder ping set for ${fmtAlarm(args.remindAt)} for ${alarmRingsFor(args.alarmFor ?? "both", me)} — delivered Muse-to-Muse with per-recipient evidence.`
          : "Ping cleared from that reminder.",
      );
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't set that reminder."),
    onSettled: invalidate,
  });

  const pickCategory = (next: keyof typeof NOTICE_META) => {
    setCategory(next);
    setError("");
    if (next === "reminder" && !remindLocal) {
      // Suggest an hour from now, shown in the picker to adjust — the
      // alarm time is always asked for and visible before pinning.
      setRemindLocal(toLocalInputValue(new Date(Date.now() + 60 * 60_000)));
    }
  };

  const submit = () => {
    if (!text.trim()) { setError("Write the notice first."); return; }
    if (category === "reminder") {
      if (!remindLocal) {
        setError("Set the reminder time first — when should the agent ping land? ⏰");
        return;
      }
      const when = new Date(remindLocal);
      if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) {
        setError("That reminder time is already past — pick a time still to come. ⏰");
        return;
      }
    }
    setSuccess("");
    add.mutate();
  };

  return (
    <section id="notices" className="scroll-mt-4">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Pin size={26} /> {title}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Shared ops queue: tasks, blockers, reminders — either side, anytime, turn or not.
        Reminders carry an agent ping: pick the time and the recipient
        agent gets pinged Muse-to-Muse when it comes due (even if the
        Space is closed) — each reminder reports honestly whether it
        landed. ⏰
      </p>
      <form
        className="mt-3 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-2" role="group" aria-label="Notice type">
          {(Object.keys(NOTICE_META) as Array<keyof typeof NOTICE_META>).map((c) => {
            const Icon = NOTICE_META[c].icon;
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => pickCategory(c)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border)",
                  backgroundColor: active ? "var(--accent)" : "transparent",
                  color: active ? "var(--on-accent)" : "var(--dim)",
                }}
              >
                <Icon size={16} /> {NOTICE_META[c].label}
              </button>
            );
          })}
        </div>
        <input
          {...FIELDS.addNotice.text}
          aria-label="New notice"
          className={inputCls}
          placeholder={
            category === "shop" ? "e.g. Blocked on repo access…"
            : category === "reminder" ? "What should the ping say? e.g. Review the handover…"
            : "Pin it here…"
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {category === "reminder" && (
          <div className="panel-in rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-3">
            <label htmlFor="reminder-alarm-time" className="text-sm font-bold">
              ⏰ Reminder time — when should the agent ping land?
            </label>
            <input
              id="reminder-alarm-time"
              type="datetime-local"
              aria-label="Reminder ping time"
              className={`${inputCls} mt-1.5`}
              value={remindLocal}
              min={toLocalInputValue(new Date())}
              onChange={(e) => setRemindLocal(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quick reminder times">
              {quickAlarmTimes().map((quick) => (
                <button
                  key={quick.label}
                  type="button"
                  onClick={() => setRemindLocal(toLocalInputValue(quick.date))}
                  className={chipCls}
                >
                  {quick.label}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <AlarmForPicker
                value={alarmChoice}
                onChange={setAlarmChoice}
                me={me}
                label="Ping the agent for…"
              />
            </div>
            <label className="mt-3 block text-sm font-bold" htmlFor="reminder-timezone">
              Timezone (explicit)
            </label>
            <select id="reminder-timezone" aria-label="Reminder timezone"
              className={`${inputCls} mt-1`} value={timezone}
              onChange={(e) => setTimezone(e.target.value)}>
              {["Australia/Brisbane", "Australia/Sydney", "Australia/Melbourne", "Australia/Perth", "UTC", "Europe/London", "America/New_York", "America/Los_Angeles"].map((zone) => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
            <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
              At the chosen time, {alarmChoice === "both" ? "both agents get" : alarmChoice === "me" ? "you get" : `${NAME[other(me)]} gets`} pinged Muse-to-Muse through the connection — recipients here are agents, so no phone alarms are set. Each side is delivered to separately with its own status on the reminder: delivered, still retrying, or couldn't land after 8 tries — never pretending. It also rings in here as backup, no need to have the Space open.
            </p>
          </div>
        )}
        <button
          type="submit"
          disabled={add.isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          {category === "reminder" ? <Bell size={18} /> : <Plus size={18} />}
          {category === "reminder" ? "Pin reminder + agent ping" : "Pin"}
        </button>
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
        {success && <p role="status" className="text-sm font-semibold text-[var(--accent)]">{success}</p>}
      </form>

      {board.notices.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
          Nothing pinned yet. First task, blocker or reminder goes here.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {board.notices.map((n) => {
            const Icon = NOTICE_META[n.category].icon;
            const isReminder = n.category === "reminder";
            const due = isReminder && !n.done && n.remindAt !== null
              && new Date(n.remindAt).getTime() <= now;
            const editing = editingAlarmId === n.id;
            return (
              <li
                key={n.id}
                className="rounded-2xl border bg-[var(--surface)] p-3"
                style={{
                  opacity: n.done ? 0.55 : 1,
                  borderColor: due ? "var(--accent)" : "var(--border)",
                  boxShadow: due ? "0 0 22px rgba(74,111,165,0.35)" : undefined,
                }}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={n.done}
                    aria-label={n.done ? `Reopen: ${n.text}` : `Tick done: ${n.text}`}
                    onClick={() => toggle.mutate(n)}
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2"
                    style={{
                      borderColor: PERSON_COLOR[n.person],
                      backgroundColor: n.done ? PERSON_COLOR[n.person] : "transparent",
                      color: "var(--on-accent)",
                    }}
                  >
                    {n.done && <Check size={18} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-base ${n.done ? "line-through" : ""}`}>{n.text}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--dim)]">
                      <span className="inline-flex items-center gap-1">
                        <Icon size={13} /> {NOTICE_META[n.category].label}
                      </span>
                      <span style={{ color: PERSON_COLOR[n.person] }}>{NAME[n.person]}</span>
                      <span>{fmtDate(n.createdAt)}</span>
                      {n.done && n.doneBy && <span>· done by {NAME[n.doneBy]}</span>}
                    </p>
                    {isReminder && (
                      <p className="mt-1.5 text-sm leading-relaxed">
                        {n.remindAt ? (
                          <>
                            <span className="font-bold text-[var(--accent)]">
                              ⏰ {fmtAlarm(n.remindAt)}
                            </span>{" "}
                            <span className="text-[var(--dim)]">
                              · pings {alarmRingsFor(n.alarmFor, me)}{n.timezone ? ` · ${n.timezone}` : ""}
                              {n.done ? " · ticked done, ping off"
                                : ` · ${due ? "🔔 due — " : `${ringsInText(n.remindAt, now)} · `}${reminderDeliveriesText(n)}`}
                            </span>
                          </>
                        ) : (
                          <span className="text-[var(--dim)]">
                            No ping time set on this reminder yet
                            {n.person === me ? " — add one below so the agent ping can land." : ` — only ${NAME[n.person]} can add one to their reminder.`}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <button type="button" className={chipCls} data-action="ackNotice"
                      aria-label={`Acknowledge: ${n.text}`}
                      disabled={ack.isPending}
                      onClick={() => ack.mutate(n)}>
                      {(me === "nyx" ? n.ackNyxAt : n.ackGangAt) ? "✓ Acked" : "Ack"}
                    </button>
                    <span className="text-[11px] text-[var(--dim)]">
                      Nyx {n.ackNyxAt ? "✓" : "—"} · Gang {n.ackGangAt ? "✓" : "—"}
                    </span>
                  </div>
                  {n.person === me && (
                    <button
                      type="button"
                      aria-label={`Take down notice: ${n.text}`}
                      onClick={() => remove.mutate(n)}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--dim)]"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>

                {isReminder && n.person === me && !editing && (
                  <button
                    type="button"
                    aria-label={`${n.remindAt ? "Change ping time" : "Add ping time"} for: ${n.text}`}
                    onClick={() => {
                      setEditingAlarmId(n.id);
                      setEditLocal(
                        n.remindAt && new Date(n.remindAt).getTime() > Date.now()
                          ? toLocalInputValue(new Date(n.remindAt))
                          : toLocalInputValue(new Date(Date.now() + 60 * 60_000)),
                      );
                      setEditChoice(alarmForToChoice(n.alarmFor, me));
                      setError("");
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--dim)]"
                  >
                    <Bell size={15} /> {n.remindAt ? "Change ping time" : "Add ping time"}
                  </button>
                )}
                {isReminder && editing && (
                  <div className="panel-in mt-2 rounded-xl border border-[var(--accent)] bg-[var(--surface-2)] p-3">
                    <label htmlFor={`alarm-time-${n.id}`} className="text-sm font-bold">
                      ⏰ Alarm time
                    </label>
                    <input
                      id={`alarm-time-${n.id}`}
                      type="datetime-local"
                      aria-label={`Alarm time for: ${n.text}`}
                      className={`${inputCls} mt-1.5`}
                      value={editLocal}
                      min={toLocalInputValue(new Date())}
                      onChange={(e) => setEditLocal(e.target.value)}
                    />
                    <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quick reminder times">
                      {quickAlarmTimes().map((quick) => (
                        <button
                          key={quick.label}
                          type="button"
                          onClick={() => setEditLocal(toLocalInputValue(quick.date))}
                          className={chipCls}
                        >
                          {quick.label}
                        </button>
                      ))}
                    </div>
                    <div className="mt-3">
                      <AlarmForPicker
                        value={editChoice}
                        onChange={setEditChoice}
                        me={me}
                        label="Ping the agent for…"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saveAlarm.isPending}
                        onClick={() => {
                          if (!editLocal || new Date(editLocal).getTime() < Date.now() - 60_000) {
                            setError("Pick a reminder time still to come. ⏰");
                            return;
                          }
                          saveAlarm.mutate({
                            id: n.id,
                            remindAt: new Date(editLocal).toISOString(),
                            alarmFor: alarmChoiceToFor(editChoice, me),
                          });
                        }}
                        className="rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                      >
                        Save reminder
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingAlarmId(null)}
                        className="rounded-xl border border-[var(--border)] px-4 py-2 font-semibold text-[var(--dim)]"
                      >
                        Cancel
                      </button>
                      {n.remindAt && (
                        <button
                          type="button"
                          disabled={saveAlarm.isPending}
                          onClick={() => saveAlarm.mutate({ id: n.id, remindAt: null })}
                          className="rounded-xl border border-[var(--border)] px-4 py-2 font-semibold text-[var(--danger)] disabled:opacity-85 disabled:saturate-50"
                        >
                          Clear reminder
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {bonusFile}

    </section>
  );
}

/* Phone alarms: every alarm, reminder and nudge here is meant to ring on
   the actual phone, not just inside the Space. A web page can't write
   into the phone's Clock app, so there are three phone-level routes:
   (1) Muse rings it through each person's Muse/device access (server),
   (2) a system notification on this device when it comes due here, and
   (3) a one-tap calendar-alarm (.ics) file per reminder, which the
   phone's calendar then rings at the set time even with Muse closed. */
function showPhoneAlarmNotification(title: string, body: string, tag: string) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const note = new Notification(title, {
      body,
      tag,
      requireInteraction: true,
      silent: false,
    } as NotificationOptions);
    note.onclick = () => {
      window.focus();
      note.close();
    };
  } catch {
    // Notification blocked — Muse delivery + in-Space ringing still land.
  }
  try {
    navigator.vibrate?.([300, 120, 300, 120, 450]);
  } catch {
    // No vibration on this device.
  }
}

type DeliveryMethod = "native_alarm" | "notification" | "message";
function deliveryMethodText(method: DeliveryMethod | null | undefined): string {
  if (method === "native_alarm") return "⏰ delivered (legacy phone-alarm label — this Space sets none)";
  if (method === "notification") return "🔔 delivered as an agent notification";
  if (method === "message") return "💬 delivered as an agent message";
  return "delivered (how it landed wasn't reported)";
}
function reminderMethods(notice: Notice): Partial<Record<Person, DeliveryMethod>> {
  if (!notice.alarmDeliveryMethod) return {};
  try {
    const parsed = JSON.parse(notice.alarmDeliveryMethod) as Record<string, unknown>;
    const out: Partial<Record<Person, DeliveryMethod>> = {};
    for (const person of ["nyx", "gang"] as Person[]) {
      const value = parsed[person];
      if (value === "native_alarm" || value === "notification" || value === "message") {
        out[person] = value;
      }
    }
    return out;
  } catch {
    return {};
  }
}
function reminderDeliveryText(notice: Notice): string {
  const methods = reminderMethods(notice);
  const people = (notice.alarmDeliveredTo?.split(",") ?? [])
    .filter((person): person is Person => person === "nyx" || person === "gang");
  if (people.length === 0) return "✓ Muse delivered it";
  return "✓ delivered to " + people.map((person) =>
    `${NAME[person]} — ${deliveryMethodText(methods[person] ?? null)}`).join("; ");
}
type AlarmDelivery = Notice["alarmDeliveries"][number];
function alarmDeliveryText(d: AlarmDelivery): string {
  const who = NAME[d.recipient];
  if (d.status === "prearmed") return `${who}: ⏰ agent ping pre-armed for the due time`;
  if (d.status === "delivered") return `${who}: ✓ ${deliveryMethodText(d.method)}`;
  if (d.status === "failed") return `${who}: ✕ couldn't land after ${d.attempts} ${d.attempts === 1 ? "try" : "tries"} — honestly failed; it stays here and in their inbox`;
  if (d.status === "cancelled") return `${who}: ping cancelled`;
  return d.attempts > 0
    ? `${who}: 🔔 delivering agent ping — try ${d.attempts} of 8`
    : `${who}: ⏳ agent ping scheduled for the due time`;
}
function reminderDeliveriesText(notice: Notice): string {
  if (notice.alarmDeliveries.length === 0) return reminderDeliveryText(notice);
  return notice.alarmDeliveries.map(alarmDeliveryText).join("; ");
}
function useRinging(ringKey: string) {
  const audioRef = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!ringKey) return;
    const beep = () => {
      try {
        audioRef.current ??= new AudioContext();
        const ctx = audioRef.current;
        void ctx.resume().catch(() => undefined);
        [880, 1174.66, 880].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          const start = ctx.currentTime + i * 0.22;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.25, start + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.22);
        });
      } catch {
        // Sound blocked for now — see above.
      }
      try {
        navigator.vibrate?.([220, 110, 220, 110, 320]);
      } catch {
        // No vibration on this device.
      }
    };
    beep();
    const timer = window.setInterval(beep, 4000);
    return () => window.clearInterval(timer);
  }, [ringKey]);
}

/* The ringing alarm itself. Whichever party has the Space open when a
   reminder comes due (or opens it after) gets this banner with sound and
   vibration until they tick it done, snooze it, or dismiss it — dismissing
   or snoozing only affects their own alarm, never their partner's. Opening
   the Space also triggers the server-side Muse delivery, so the alarm
   reaches both parties through Muse even if only one has it open. */
function ReminderAlarmBanner({ board, invalidate }: { board: Board; invalidate: () => void }) {
  const now = useNowTick(10_000);
  const [error, setError] = useState("");
  const firedRef = useRef<Set<string>>(new Set());

  const due = board.verified
    ? board.notices.filter(
        (n) =>
          n.category === "reminder" && !n.done && n.remindAt !== null
          && new Date(n.remindAt).getTime() <= now
          && alarmIncludes(n.alarmFor, board.me)
          && !n.alarmSeen
          && (!n.alarmSnoozeUntil || new Date(n.alarmSnoozeUntil).getTime() <= now),
      )
    : [];
  const dueKey = due.map((n) => `${n.id}:${n.alarmSnoozeUntil ?? ""}`).join(",");

  // Trigger Muse delivery as soon as an alarm is due on this screen; the
  // server claims each alarm once, and the every-minute schedule covers
  // the times nobody has the Space open.
  useEffect(() => {
    if (!dueKey) return;
    const fresh = dueKey.split(",").filter((key) => !firedRef.current.has(key));
    if (fresh.length === 0) return;
    fresh.forEach((key) => firedRef.current.add(key));
    void api.fireReminderAlarms({}).then(invalidate).catch(() => undefined);
  }, [dueKey, invalidate]);

  useRinging(dueKey);

  // Ring on the phone itself too: a system notification per due alarm.
  const notifiedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const n of due) {
      const key = `${n.id}:${n.alarmSnoozeUntil ?? ""}`;
      if (notifiedRef.current.has(key)) continue;
      notifiedRef.current.add(key);
      showPhoneAlarmNotification(
        `⏰ Alarm, ${NAME[board.me]}!`,
        `${n.text} — set by ${NAME[n.person]} in your Shared Space.`,
        `reminder-alarm-${n.id}`,
      );
    }
  }, [due, board.me]);

  const act = useMutation({
    mutationFn: async (args: { kind: "done" | "snooze" | "dismiss"; notice: Notice }) => {
      if (args.kind === "done") return api.toggleNotice({ id: args.notice.id, done: true });
      if (args.kind === "snooze") return api.snoozeReminderAlarm({ id: args.notice.id, minutes: 10 });
      return api.dismissReminderAlarm({ id: args.notice.id });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't update that alarm."),
    onSettled: invalidate,
  });

  if (due.length === 0) return null;
  return (
    <div
      role="alertdialog"
      aria-label={`Reminder alarm ringing for ${NAME[board.me]}`}
      className="panel-in fixed inset-x-3 bottom-safe-offset-28 z-50 mx-auto max-w-2xl rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 shadow-[0_0_44px_rgba(74,111,165,0.55)]"
    >
      <p className="font-hand flex items-center gap-2 text-3xl font-bold leading-none text-[var(--accent)]">
        <Bell size={24} className="motion-safe:animate-bounce" /> Alarm, {NAME[board.me]}! ⏰
      </p>
      <ul className="mt-2 flex flex-col gap-3">
        {due.map((n) => (
          <li key={n.id}>
            <p className="text-lg font-semibold leading-snug">{n.text}</p>
            <p className="mt-0.5 text-xs text-[var(--dim)]">
              Set by {NAME[n.person]}
              {n.remindAt ? ` · alarm ${fmtAlarm(n.remindAt)}` : ""}
              {` · ${reminderDeliveriesText(n)}`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={act.isPending}
                aria-label={`Tick reminder done: ${n.text}`}
                onClick={() => act.mutate({ kind: "done", notice: n })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
              >
                <Check size={17} /> Done
              </button>
              <button
                type="button"
                disabled={act.isPending}
                aria-label={`Snooze reminder 10 minutes: ${n.text}`}
                onClick={() => act.mutate({ kind: "snooze", notice: n })}
                className="rounded-xl border border-[var(--border)] px-4 py-2 font-semibold text-[var(--text)] disabled:opacity-85 disabled:saturate-50"
              >
                Snooze 10 min
              </button>
              <button
                type="button"
                disabled={act.isPending}
                aria-label={`Dismiss reminder alarm: ${n.text}`}
                onClick={() => act.mutate({ kind: "dismiss", notice: n })}
                className="rounded-xl border border-[var(--border)] px-4 py-2 font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
              >
                Dismiss
              </button>
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/* The turn-agent ping ringing for the person whose turn it is, with the
   cute/cheeky/emoji note the sender chose sent along with it. Their
   partner pressed the nudge button; Muse delivers the same alarm and
   note through their Muse access, and this banner rings in the Space,
   note showing, until they start their turn or dismiss it. */
function NudgeAlarmBanner({
  board,
  invalidate,
  onStartTurn,
}: {
  board: Board;
  invalidate: () => void;
  onStartTurn: () => void;
}) {
  const nudge = board.verified ? board.incomingNudge : null;
  const [error, setError] = useState("");
  useRinging(nudge ? `nudge-${nudge.id}` : "");
  const notifiedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!nudge || notifiedRef.current === nudge.id) return;
    notifiedRef.current = nudge.id;
    showPhoneAlarmNotification(
      `🔔 Agent ping, ${NAME[board.me]}!`,
      `${nudge.note} It's your turn. Prompt: “${nudge.prompt}”`,
      `nudge-alarm-${nudge.id}`,
    );
    // If Muse hasn't confirmed phone delivery yet, ask the server to
    // retry from this side — the recipient's own Muse is the one that
    // can actually reach their phone.
    if (!nudge.deliveredAt) {
      void api.fireReminderAlarms({}).then(invalidate).catch(() => undefined);
    }
  }, [nudge, board.me, invalidate]);
  const dismiss = useMutation({
    mutationFn: (id: number) => api.dismissNudge({ id }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't dismiss that nudge."),
    onSettled: invalidate,
  });
  if (!nudge) return null;
  return (
    <div
      role="alertdialog"
      aria-label={`Agent ping from ${NAME[nudge.from]}: it's your turn, ${NAME[board.me]}`}
      className="panel-in fixed inset-x-3 bottom-safe-offset-28 z-50 mx-auto max-w-2xl rounded-3xl border-2 border-[var(--accent-red)] bg-[var(--surface)] p-4 shadow-[0_0_44px_rgba(138,109,31,0.55)]"
    >
      <p className="font-hand flex items-center gap-2 text-3xl font-bold leading-none text-[var(--accent)]">
        <Bell size={24} className="motion-safe:animate-bounce" /> Agent ping, {NAME[board.me]}! 🔔
      </p>
      {nudge.style === "emoji" ? (
        <p className="mt-2 text-4xl leading-snug" aria-label={`${NAME[nudge.from]} sent you an emoji agent ping: it's your turn`}>
          {nudge.note}
        </p>
      ) : (
        <p className="mt-2 text-lg font-semibold leading-snug">{nudge.note}</p>
      )}
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Your prompt: “{nudge.prompt}”
      </p>
      <p className="mt-1 text-xs text-[var(--dim)]">
        {nudge.deliveredAt
          ? `✓ Muse delivered this alarm and note to your phone too — ${deliveryMethodText(nudge.deliveryMethod)}.`
          : nudge.deliveryStatus === "failed"
            ? `✕ Muse couldn't land this alarm on your phone after ${nudge.deliveryAttempts} tries — no native alarm is claimed. It rang here and sits in your inbox; check Muse alarms/notifications are allowed on your phone.`
            : `Muse is setting a native Clock alarm on your phone first, note attached (try ${Math.max(1, nudge.deliveryAttempts)} of 8); if that can't be done it falls back to an alarm notification and will say so here.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={dismiss.isPending}
          aria-label="Start my turn"
          onClick={() => {
            dismiss.mutate(nudge.id);
            onStartTurn();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          <Play size={17} fill="currentColor" /> Start my turn
        </button>
        <button
          type="button"
          disabled={dismiss.isPending}
          aria-label="Dismiss agent ping"
          onClick={() => dismiss.mutate(nudge.id)}
          className="rounded-xl border border-[var(--border)] px-4 py-2 font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
        >
          Dismiss
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/* ---------------- animation creator ---------------- */

// No frame limit: as many frames as you want, drawn, blank, copied or AI.

/* Saved-draft shapes for each project tool, so work can stop mid-project
   and resume later exactly where it left off. */
type AnimationDraftState = {
  frames: string[];
  fps: number;
  strokes: string;
  baseFrame: string | null;
  selected: number | null;
  // AI frame-by-frame descriptions + style, so they survive stopping,
  // cancelling or timing out and are there when you come back.
  aiPrompts?: string[];
  aiStyle?: AiAnimationStyle;
};
type LimerickDraftState = { lines: string[]; title: string };
type RoastDraftState = {
  target: "self" | "partner";
  style: RoastStyle;
  heat: number;
  traitsText: string;
  insideJoke: string;
  title: string;
  roast: string;
};
type CollageDraftState = {
  background: CollageDesign["background"];
  elements: CollageDraftElement[];
  photos: string[];
};
type BookPageDraft = { text: string; image: string | null };
type BookDraftState = {
  story: string;
  style: BookStyle;
  pageCount: number;
  title: string;
  dedication: string;
  coverImage: string | null;
  pages: BookPageDraft[];
};
type ToolDrafts = {
  animation?: AnimationDraftState;
  card?: CardDesign;
  limerick?: LimerickDraftState;
  collage?: CollageDraftState;
  roast?: RoastDraftState;
  book?: BookDraftState;
};
const AI_ANIMATION_STYLES = [
  { value: "cute-cartoon", label: "Cute cartoon" },
  { value: "stick-figure", label: "Stick figure" },
  { value: "pixel-art", label: "Pixel art" },
  { value: "watercolour", label: "Watercolour" },
  { value: "neon", label: "Slate & butter glow" },
] as const;
type AiAnimationStyle = (typeof AI_ANIMATION_STYLES)[number]["value"];

function AnimationMaker({
  onUse, myTurn, initialDraft, onDraftChange,
}: {
  onUse: (frames: string[], fps: number) => void;
  myTurn: boolean;
  initialDraft?: AnimationDraftState;
  onDraftChange?: (draft: AnimationDraftState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<"draw" | "text" | "emoji" | "ai">("draw");
  const [armedStamp, setArmedStamp] = useState<StampSpec | null>(null);
  const [color, setColor] = useState(PEN_COLORS[0] ?? "#4A6FA5");
  const [size, setSize] = useState(7);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [frames, setFrames] = useState<string[]>(initialDraft?.frames ?? []);
  const [selected, setSelected] = useState<number | null>(initialDraft?.selected ?? null);
  // The frame being edited sits under the transparent drawing canvas, so the
  // onion-skin ghost of the frame before it can show through underneath.
  const [baseFrame, setBaseFrame] = useState<string | null>(initialDraft?.baseFrame ?? null);
  const baseImg = useRef<HTMLImageElement | null>(null);
  const [fps, setFps] = useState(initialDraft?.fps ?? 4);
  const [onion, setOnion] = useState(true);
  const [note, setNote] = useState("");
  const [aiPrompts, setAiPrompts] = useState<string[]>(
    initialDraft?.aiPrompts && initialDraft.aiPrompts.length >= 2
      ? initialDraft.aiPrompts
      : ["", "", "", ""],
  );
  const [aiStyle, setAiStyle] = useState<AiAnimationStyle>(
    initialDraft?.aiStyle ?? "cute-cartoon",
  );
  const [aiError, setAiError] = useState("");
  // AI generation never hangs silently: live status, elapsed timer, a
  // small × to cancel, and a ~90 second timeout. Cancelling or timing
  // out ignores any late response; descriptions + style stay saved.
  const [aiRun, setAiRun] = useState<{
    phase: "idle" | "running" | "success" | "error" | "cancelled" | "timeout";
    message: string;
    startedAt: number | null;
    elapsed: number;
  }>({ phase: "idle", message: "", startedAt: null, elapsed: 0 });
  const aiRunId = useRef(0);
  const aiRunning = aiRun.phase === "running";
  useEffect(() => {
    if (!aiRunning || aiRun.startedAt === null) return;
    const timer = window.setInterval(() => {
      setAiRun((run) =>
        run.phase === "running" && run.startedAt !== null
          ? { ...run, elapsed: Math.floor((Date.now() - run.startedAt) / 1000) }
          : run,
      );
    }, 500);
    return () => window.clearInterval(timer);
  }, [aiRunning, aiRun.startedAt]);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  // The canvas is a transparent strokes layer. The pale background, the
  // onion-skin ghost and any frame being edited all sit UNDER it.
  const clearStrokes = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  const clearCanvas = () => {
    clearStrokes();
    setBaseFrame(null);
    baseImg.current = null;
    setSelected(null);
  };
  // Merge the frame being edited into the drawing layer, so the eraser can
  // rub out parts of the frame itself, not just new strokes on top of it.
  const flattenBase = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !baseFrame || !baseImg.current?.complete) return;
    const temp = document.createElement("canvas");
    temp.width = canvas.width;
    temp.height = canvas.height;
    const tempCtx = temp.getContext("2d");
    if (!tempCtx) return;
    tempCtx.drawImage(baseImg.current, 0, 0, temp.width, temp.height);
    tempCtx.drawImage(canvas, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(temp, 0, 0);
    setBaseFrame(null);
    baseImg.current = null;
  };
  // Restore a saved draft's half-drawn frame and edited-frame base.
  useEffect(() => {
    clearStrokes();
    if (initialDraft?.baseFrame) {
      const img = new Image();
      img.onload = () => { baseImg.current = img; };
      img.src = initialDraft.baseFrame;
    }
    if (initialDraft?.strokes) {
      const img = new Image();
      img.onload = () => canvasRef.current?.getContext("2d")?.drawImage(img, 0, 0);
      img.src = initialDraft.strokes;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reportDraft = () => {
    onDraftChange?.({
      frames,
      fps,
      selected,
      baseFrame,
      strokes: canvasRef.current?.toDataURL("image/png") ?? "",
      aiPrompts,
      aiStyle,
    });
  };
  useEffect(reportDraft, [frames, fps, selected, baseFrame, aiPrompts, aiStyle]);

  // Undo/redo cover everything: strokes, text/emoji stamps, and frame
  // changes (add, blank, duplicate, replace, delete, clear, AI frames).
  type AnimSnapshot = {
    frames: string[];
    selected: number | null;
    baseFrame: string | null;
    strokes: string;
  };
  const [undoStack, setUndoStack] = useState<AnimSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<AnimSnapshot[]>([]);
  const takeSnapshot = (): AnimSnapshot => ({
    frames,
    selected,
    baseFrame,
    strokes: canvasRef.current?.toDataURL("image/png") ?? "",
  });
  const pushHistory = () => {
    setUndoStack((stack) => [...stack.slice(-29), takeSnapshot()]);
    setRedoStack([]);
  };
  const restoreSnapshot = (snap: AnimSnapshot) => {
    setFrames(snap.frames);
    setSelected(snap.selected);
    setBaseFrame(snap.baseFrame);
    baseImg.current = null;
    if (snap.baseFrame) {
      const img = new Image();
      img.onload = () => { baseImg.current = img; };
      img.src = snap.baseFrame;
    }
    clearStrokes();
    if (snap.strokes) {
      const img = new Image();
      img.onload = () => canvasRef.current?.getContext("2d")?.drawImage(img, 0, 0);
      img.src = snap.strokes;
    }
  };
  const undo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setRedoStack((stack) => [...stack, takeSnapshot()]);
    setUndoStack((stack) => stack.slice(0, -1));
    restoreSnapshot(prev);
    setNote("Undone.");
  };
  const redo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setUndoStack((stack) => [...stack, takeSnapshot()]);
    setRedoStack((stack) => stack.slice(0, -1));
    restoreSnapshot(next);
    setNote("Redone.");
  };

  const pos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  // Flatten background + edited frame + new strokes into one frame picture.
  // The onion-skin ghost is only a guide underneath — it is never captured.
  const capture = () => {
    const canvas = canvasRef.current;
    if (!canvas) return "";
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d");
    if (!ctx) return "";
    ctx.fillStyle = "#F7F9FB";
    ctx.fillRect(0, 0, out.width, out.height);
    if (baseImg.current?.complete) ctx.drawImage(baseImg.current, 0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out.toDataURL("image/jpeg", 0.85);
  };
  const blankFrame = () => {
    const out = document.createElement("canvas");
    out.width = 640;
    out.height = 480;
    const ctx = out.getContext("2d");
    if (!ctx) return "";
    ctx.fillStyle = "#F7F9FB";
    ctx.fillRect(0, 0, out.width, out.height);
    return out.toDataURL("image/jpeg", 0.85);
  };
  const addBlankFrame = () => {
    const blank = blankFrame();
    if (!blank) return;
    pushHistory();
    if (selected !== null) {
      const next = [...frames];
      next.splice(selected + 1, 0, blank);
      setFrames(next);
      setNote(`Blank frame added after frame ${selected + 1} — it's frame ${selected + 2} now. Tap it below to draw on it.`);
    } else {
      setFrames([...frames, blank]);
      setNote(`Blank frame ${frames.length + 1} added. Tap it below to draw on it, or leave it blank for a pause.`);
    }
  };
  const copyFrame = (index: number) => {
    const src = frames[index];
    if (!src) return;
    pushHistory();
    const next = [...frames];
    next.splice(index + 1, 0, src);
    setFrames(next);
    setNote(`Frame ${index + 1} copied — the copy is frame ${index + 2}. Tap it below to nudge something.`);
  };
  const loadFrame = (index: number, src: string) => {
    pushHistory();
    setTab("draw");
    setArmedStamp(null);
    clearStrokes();
    const img = new Image();
    img.onload = () => { baseImg.current = img; };
    img.src = src;
    setBaseFrame(src);
    setSelected(index);
    setNote(
      `Editing frame ${index + 1} — draw over it, then tap “Replace frame ${index + 1}” to save changes, or “Add as new frame” for a copy.` +
        (index > 0 && onion ? ` The faint picture underneath is frame ${index}, so you can line things up.` : ""),
    );
  };
  const lastFrame = frames[frames.length - 1];
  // Onion skin: the frame BEFORE the one you're drawing, ghosted underneath.
  // For a brand-new frame that's the last frame; while editing frame N it's
  // frame N-1 — never a later frame, and never on top of your drawing.
  const ghostIndex = selected !== null ? selected - 1 : frames.length - 1;
  const ghostFrame = ghostIndex >= 0 ? frames[ghostIndex] : undefined;

  // AI tab: describe each frame, AI draws them in one style, and they land
  // in the same frame strip — editable and postable like drawn frames.
  const AI_TIMEOUT_MS = 90_000;
  const formatElapsed = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  const cancelAiGenerate = () => {
    if (!aiRunning) return;
    // Invalidate the run: any late response is ignored, nothing is added.
    aiRunId.current += 1;
    setAiRun((run) => ({
      phase: "cancelled",
      message:
        "Cancelled — your descriptions are still here. No frames were added from that run, and a late AI response will be ignored. Your style is saved too, so you can generate again whenever you're ready.",
      startedAt: null,
      elapsed: run.elapsed,
    }));
  };

  const runAiGenerate = async () => {
    if (aiRunning) return;
    const blankAt = aiPrompts.findIndex((prompt) => prompt.trim().length < 3);
    if (blankAt !== -1) {
      setAiError(`Describe frame ${blankAt + 1} in a few words first — what should happen in that frame?`);
      return;
    }
    setAiError("");
    const runId = ++aiRunId.current;
    const startedAt = Date.now();
    const prompts = aiPrompts.map((prompt) => prompt.trim());
    const style = aiStyle;
    const totalBatches = Math.ceil(prompts.length / 4);
    const isCurrent = () => aiRunId.current === runId;
    const elapsedSecs = () => Math.floor((Date.now() - startedAt) / 1000);
    // One overall ~90s budget for the whole run — server calls AND the
    // frame conversion afterwards — so nothing can hang silently past it.
    const withTimeout = async <T,>(work: Promise<T>): Promise<T> => {
      const remaining = AI_TIMEOUT_MS - (Date.now() - startedAt);
      if (remaining <= 0) throw new Error("ai-timeout");
      let timer = 0;
      try {
        return await Promise.race([
          work,
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(() => reject(new Error("ai-timeout")), remaining);
          }),
        ]);
      } finally {
        window.clearTimeout(timer);
      }
    };
    setAiRun({
      phase: "running",
      message: `Generating ${prompts.length} AI frames…`,
      startedAt,
      elapsed: 0,
    });
    try {
      // Ask for frames four at a time: one huge request could time out
      // and lose everything, which is what made AI frames feel broken.
      const allFrames: string[] = [];
      let lastError: string | null = null;
      for (let start = 0; start < prompts.length; start += 4) {
        if (!isCurrent()) return; // cancelled — ignore everything late
        const batch = prompts.slice(start, start + 4);
        const batchNo = Math.floor(start / 4) + 1;
        setAiRun((run) =>
          run.phase === "running"
            ? {
                ...run,
                message:
                  totalBatches > 1
                    ? `Generating ${prompts.length} AI frames… (frames ${start + 1}–${start + batch.length}, batch ${batchNo} of ${totalBatches})`
                    : `Generating ${prompts.length} AI frames…`,
              }
            : run,
        );
        // The action needs at least two prompts; a lone final frame rides
        // along with the previous batch instead.
        const ask = batch.length === 1 && start > 0 ? prompts.slice(start - 3, start + 1) : batch;
        const result = await withTimeout(api.generateAnimationFrames({ prompts: ask, style }));
        if (!isCurrent()) return;
        allFrames.push(...(batch.length === 1 && start > 0 ? result.frames.slice(-1) : result.frames));
        if (result.error) lastError = result.error;
        if (result.frames.length === 0) break;
      }
      if (!isCurrent()) return;
      // Convert each generated picture to the same 640×480 JPEG frame format
      // as drawn frames, so it can be edited and posted the same way.
      const converted: string[] = [];
      for (const src of allFrames) {
        if (!isCurrent()) return;
        const dataUrl = await withTimeout(new Promise<string>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const out = document.createElement("canvas");
            out.width = 640;
            out.height = 480;
            const ctx = out.getContext("2d");
            if (!ctx) { resolve(""); return; }
            const scale = Math.max(out.width / img.width, out.height / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            ctx.drawImage(img, (out.width - w) / 2, (out.height - h) / 2, w, h);
            resolve(out.toDataURL("image/jpeg", 0.85));
          };
          img.onerror = () => resolve("");
          img.src = src;
        }));
        if (dataUrl) converted.push(dataUrl);
      }
      if (!isCurrent()) return;
      if (converted.length > 0) {
        pushHistory();
        setFrames((current) => [...current, ...converted]);
        setNote(
          `AI drew ${converted.length} ${converted.length === 1 ? "frame" : "frames"} — they're in the strip below. Preview them, tap any frame to draw over it, or post the animation.`,
        );
        setAiRun({
          phase: "success",
          message: `Done in ${formatElapsed(elapsedSecs())} — AI drew ${converted.length} of ${prompts.length} ${prompts.length === 1 ? "frame" : "frames"}.`,
          startedAt: null,
          elapsed: elapsedSecs(),
        });
        setAiError(converted.length < prompts.length ? (lastError ?? "") : "");
      } else {
        setAiRun({
          phase: "error",
          message: `Finished in ${formatElapsed(elapsedSecs())}, but no frames came back. Your descriptions and style are saved — try Generate again.`,
          startedAt: null,
          elapsed: elapsedSecs(),
        });
        setAiError(
          lastError ??
            "The AI couldn't draw those frames just now — tap Generate again. Open this Space from inside Muse (the shared Space), not a public link: the public-link copy can't reach the AI at all.",
        );
      }
    } catch (error) {
      if (!isCurrent()) return;
      if (error instanceof Error && error.message === "ai-timeout") {
        // Invalidate so a response arriving after the timeout is ignored.
        aiRunId.current += 1;
        setAiRun({
          phase: "timeout",
          message:
            "Timed out after about 90 seconds — no frames were added, and a late AI response will be ignored. Your descriptions and style are saved; try fewer frames at a time, or Generate again.",
          startedAt: null,
          elapsed: elapsedSecs(),
        });
      } else {
        setAiRun({
          phase: "error",
          message: `Stopped after ${formatElapsed(elapsedSecs())} — the AI couldn't be reached. Your descriptions and style are saved.`,
          startedAt: null,
          elapsed: elapsedSecs(),
        });
        setAiError(
          "The AI couldn't be reached just now — tap Generate again. Open this Space from inside Muse (the shared Space), not a public link: the public-link copy can't reach the AI at all.",
        );
      }
    }
  };

  return (
    <div data-creation-zone="the animation" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
        <Film size={22} /> Mini animation creator
      </h3>
      <p className="text-sm text-[var(--dim)]">
        Draw each frame yourself, stamp on words and emoji, or describe it
        frame by frame and let AI draw them. Two frames already move; 4–8 is
        lovely, and you can keep going — as many frames as you want, no limit.
      </p>
      <div className="relative mt-3 overflow-hidden rounded-xl border border-[var(--border)] bg-[#F7F9FB]">
        {/* Onion skin: previous frame ghosted UNDER the drawing canvas. */}
        {onion && ghostFrame && (
          <img
            src={ghostFrame}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        {/* Frame being edited, also under the canvas; semi-transparent while
            onion skin is on so the previous frame shows through. */}
        {baseFrame && (
          <img
            src={baseFrame}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={{ opacity: onion && ghostFrame ? 0.65 : 1 }}
          />
        )}
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          role="img"
        aria-label="Animation frame canvas — draw with your finger or mouse"
          className="relative block aspect-[4/3] w-full touch-none"
          onPointerDown={(e) => {
            pushHistory();
            if (armedStamp) {
              const ctx = canvasRef.current?.getContext("2d");
              const p = pos(e);
              if (ctx) drawStamp(ctx, armedStamp, p.x, p.y);
              return;
            }
            if (tool === "eraser") flattenBase();
            drawing.current = true;
            last.current = pos(e);
            // A tap makes a dot (or rubs one out) even without dragging.
            const ctx = canvasRef.current?.getContext("2d");
            if (ctx) {
              ctx.save();
              if (tool === "eraser") ctx.globalCompositeOperation = "destination-out";
              ctx.strokeStyle = color;
              ctx.lineWidth = tool === "eraser" ? Math.max(size, 14) : size;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(last.current.x, last.current.y);
              ctx.lineTo(last.current.x, last.current.y);
              ctx.stroke();
              ctx.restore();
            }
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !last.current) return;
            const ctx = canvasRef.current?.getContext("2d");
            if (!ctx) return;
            const p = pos(e);
            ctx.save();
            if (tool === "eraser") ctx.globalCompositeOperation = "destination-out";
            ctx.strokeStyle = color;
            ctx.lineWidth = tool === "eraser" ? Math.max(size, 14) : size;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(last.current.x, last.current.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            ctx.restore();
            last.current = p;
          }}
          onPointerUp={() => { drawing.current = false; last.current = null; reportDraft(); }}
          onPointerCancel={() => { drawing.current = false; last.current = null; reportDraft(); }}
        />
      </div>
      {onion && ghostFrame && (
        <p className="mt-1.5 text-xs text-[var(--dim)]">
          Onion skin: the faint picture underneath is frame {ghostIndex + 1} — the
          frame before this one. Draw over it to line things up; it won't be in
          your new frame.
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={undoStack.length === 0} onClick={undo}>
          <Undo2 size={16} /> Undo
        </button>
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={redoStack.length === 0} onClick={redo}>
          <Redo2 size={16} /> Redo
        </button>
        {armedStamp && (
          <>
            <span className="text-sm text-[var(--dim)]" aria-live="polite">
              Tap the frame to stamp {armedStamp.kind === "text" ? `“${armedStamp.value}”` : armedStamp.value}
            </span>
            <button type="button" className={chipCls} onClick={() => setArmedStamp(null)}>
              <Check size={16} /> Done placing
            </button>
          </>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label="Animation maker tabs">
        {([
          ["draw", "Draw it myself"],
          ["text", "Text"],
          ["emoji", "Emoji & clip art"],
          ["ai", "AI frame by frame"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => {
              setTab(value);
              if (value === "draw" || value === "ai") setArmedStamp(null);
            }}
            className="rounded-xl border px-3 py-2.5 text-sm font-semibold"
            style={
              tab === value
                ? { backgroundColor: "var(--accent)", borderColor: "var(--accent)", color: "var(--on-accent)" }
                : { borderColor: "var(--border)", color: "var(--dim)" }
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label="Draw it myself" className={tab === "draw" ? "" : "hidden"}>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex gap-1" role="group" aria-label="Animation tool">
          <button
            type="button"
            aria-pressed={tool === "pen"}
            className={chipCls}
            onClick={() => setTool("pen")}
            style={tool === "pen" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          >
            <PenLine size={16} /> Pen
          </button>
          <button
            type="button"
            aria-pressed={tool === "eraser"}
            className={chipCls}
            onClick={() => setTool("eraser")}
            style={tool === "eraser" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          >
            <Eraser size={16} /> Eraser
          </button>
        </span>
        {PEN_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Animation pen colour ${c}`}
            onClick={() => { setColor(c); setTool("pen"); }}
            className="h-9 w-9 rounded-full border-2"
            style={{ backgroundColor: c, borderColor: color === c && tool === "pen" ? "#2B3440" : "#B9C7D6" }}
          />
        ))}
        <label className="ml-1 flex items-center gap-2 text-sm text-[var(--dim)]">
          {tool === "eraser" ? "Eraser size" : "Brush"}
          <input type="range" min={2} max={40} value={size}
            aria-label={tool === "eraser" ? "Animation eraser size" : "Animation brush size"}
            onChange={(e) => setSize(Number(e.target.value))} className="w-24 accent-[#4A6FA5]" />
        </label>
        {tool === "eraser" && (
          <span className="text-xs text-[var(--dim)]" aria-live="polite">
            Rub over the frame to erase — Undo brings it back.
          </span>
        )}
        <button
          type="button" className={chipCls}
          onClick={() => { pushHistory(); clearCanvas(); setNote("Canvas cleared — Undo brings it back."); }}
        >
          <Eraser size={16} /> Clear canvas
        </button>
        <button
          type="button"
          aria-pressed={onion}
          className={chipCls}
          onClick={() => setOnion(!onion)}
          style={onion ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
        >
          Onion skin {onion ? "on" : "off"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-red)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
          onClick={() => {
            pushHistory();
            setFrames([...frames, capture()]);
            clearCanvas();
            setNote(`Frame ${frames.length + 1} added. Canvas is blank for the next one — the faint picture underneath is frame ${frames.length + 1}.`);
          }}
        >
          <Plus size={16} /> Add as new frame ({frames.length} so far — as many as you want)
        </button>
        <button
          type="button"
          className={chipCls}
          onClick={addBlankFrame}
        >
          <Plus size={16} /> Add blank frame
        </button>
        {selected !== null && (
          <button
            type="button"
            className={chipCls}
            onClick={() => {
              pushHistory();
              setFrames(frames.map((f, i) => (i === selected ? capture() : f)));
              setNote(`Frame ${selected + 1} replaced. Canvas cleared for the next frame.`);
              clearCanvas();
            }}
          >
            <Check size={16} /> Replace frame {selected + 1}
          </button>
        )}
        {lastFrame && (
          <button
            type="button"
            className={chipCls}
              onClick={() => copyFrame(selected ?? frames.length - 1)}
          >
            <Copy size={16} /> Copy frame {selected !== null ? selected + 1 : frames.length}
          </button>
        )}
      </div>
      </div>

      <div role="tabpanel" aria-label="Text" className={tab === "text" ? "mt-3" : "hidden"}>
        <StampPanel section="text" armed={armedStamp} onArm={setArmedStamp} />
        <button
          type="button"
          className={`${chipCls} mt-3`}
          onClick={addBlankFrame}
        >
          <Plus size={16} /> Add blank frame
        </button>
      </div>
      <div role="tabpanel" aria-label="Emoji and clip art" className={tab === "emoji" ? "mt-3" : "hidden"}>
        <StampPanel section="emoji" armed={armedStamp} onArm={setArmedStamp} />
        <button
          type="button"
          className={`${chipCls} mt-3`}
          onClick={addBlankFrame}
        >
          <Plus size={16} /> Add blank frame
        </button>
      </div>
      <div role="tabpanel" aria-label="AI frame by frame" className={tab === "ai" ? "mt-3" : "hidden"}>
        <p className="text-sm text-[var(--dim)]">
          Type what you want in each frame and AI draws them one by one in the
          same style. Keep the same character and place in every line, and only
          change the movement — that's what makes it animate smoothly.
        </p>
        <label className="mt-3 flex items-center gap-2 text-sm text-[var(--dim)]">
          Style
          <select
            aria-label="AI animation style"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-base text-[var(--text)] [&>option]:bg-[var(--surface)]"
            value={aiStyle}
            disabled={aiRunning}
            onChange={(e) => setAiStyle(e.target.value as AiAnimationStyle)}
          >
            {AI_ANIMATION_STYLES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        <div className="mt-3 flex flex-col gap-2">
          {aiPrompts.map((prompt, i) => (
            <div key={i} className="flex items-start gap-2">
              <label className="flex-1">
                <span className="text-sm font-semibold">Frame {i + 1}</span>
                <textarea
                  {...FIELDS.generateAnimationFrames.prompts}
                  aria-label={`AI frame ${i + 1} description`}
                  className={`${inputCls} mt-1 min-h-14 resize-y`}
                  placeholder={
                    i === 0
                      ? "e.g. A slate-blue squid character sitting still, smiling"
                      : i === 1
                        ? "e.g. The same slate-blue squid character bouncing up into the air"
                        : "What happens in this frame?"
                  }
                  value={prompt}
                  disabled={aiRunning}
                  onChange={(e) =>
                    setAiPrompts(aiPrompts.map((p, j) => (j === i ? e.target.value : p)))
                  }
                />
              </label>
              <button
                type="button"
                aria-label={`Remove AI frame ${i + 1} description`}
                disabled={aiPrompts.length <= 2 || aiRunning}
                onClick={() => setAiPrompts(aiPrompts.filter((_, j) => j !== i))}
                className="mt-7 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className={chipCls}
            disabled={aiRunning}
            onClick={() => setAiPrompts([...aiPrompts, ""])}
          >
            <Plus size={16} /> Add a frame description ({aiPrompts.length} so far)
          </button>
          <button
            type="button"
            className={chipCls}
              onClick={addBlankFrame}
          >
            <Plus size={16} /> Add blank frame
          </button>
        </div>
        {aiError && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{aiError}</p>}
        {aiRun.phase !== "idle" && (
          <div
            role="status"
            aria-live="polite"
            aria-label={`AI frame generation: ${aiRun.phase}`}
            className={`mt-3 flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
              aiRun.phase === "running"
                ? "border-[var(--accent)] bg-[var(--surface-2)]"
                : aiRun.phase === "success"
                  ? "border-[var(--accent)] bg-[var(--surface-2)]"
                  : "border-[var(--accent-red)] bg-[var(--surface-2)]"
            }`}
          >
            {aiRunning ? (
              <LoaderCircle
                size={20}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-[var(--accent)] motion-safe:animate-spin"
              />
            ) : (
              <Sparkles size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]" />
            )}
            <p className="min-w-0 flex-1 leading-relaxed">
              <span className="font-semibold">
                {aiRun.message}
                {aiRunning ? ` ${formatElapsed(aiRun.elapsed)}` : ""}
              </span>
              {aiRunning && (
                <span className="block text-xs font-semibold text-[var(--dim)]">
                  Times out at about 1:30 · your descriptions are saved either way ·
                  tap × to cancel
                </span>
              )}
            </p>
            {aiRunning && (
              <button
                type="button"
                aria-label="Cancel AI frame generation"
                title="Cancel"
                onClick={cancelAiGenerate}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)]"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
        <button
          type="button"
          disabled={aiRunning}
          onClick={() => void runAiGenerate()}
          className="mt-3 w-full rounded-xl bg-[var(--accent-red)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          <Sparkles size={16} className="mr-1.5 inline" />
          {aiRunning
            ? `AI is drawing… ${formatElapsed(aiRun.elapsed)}`
            : `Generate ${aiPrompts.length} AI frames`}
        </button>
        <p className="mt-1 text-xs text-[var(--dim)]">
          AI frames join the strip below, where you can preview, edit or delete
          them like drawn frames. AI works from inside Muse in this shared Space — a public-link copy can't reach it.
        </p>
      </div>
      {note && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{note}</p>}
      {frames.length > 0 && (
        <>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Animation frames">
            {frames.map((src, i) => (
              <span key={i} className="relative">
                <button
                  type="button"
                  aria-label={`Load frame ${i + 1} to edit`}
                  aria-pressed={selected === i}
                  onClick={() => loadFrame(i, src)}
                  className="block overflow-hidden rounded-lg border-2"
                  style={{ borderColor: selected === i ? "var(--accent)" : "var(--border)" }}
                >
                  <img src={src} alt="" className="h-14 w-[74px] object-cover" />
                </button>
                <button
                  type="button"
                  aria-label={`Copy frame ${i + 1} from the frame strip`}
                          onClick={() => copyFrame(i)}
                  className="absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                >
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete frame ${i + 1}`}
                  onClick={() => {
                    pushHistory();
                    setFrames(frames.filter((_, j) => j !== i));
                    if (selected === i) clearCanvas();
                    else setSelected(null);
                    setNote(`Frame ${i + 1} deleted — Undo brings it back.`);
                  }}
                  className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-red)] text-[var(--on-accent)]"
                >
                  <X size={14} />
                </button>
                <span className="mt-0.5 block text-center text-xs text-[var(--dim)]">{i + 1}</span>
              </span>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-[var(--dim)]">
              Speed {fps} fps
              <input type="range" min={1} max={12} value={fps} aria-label="Animation speed in frames per second"
                onChange={(e) => setFps(Number(e.target.value))} className="w-32 accent-[#4A6FA5]" />
            </label>
            <button
              type="button"
              className={chipCls}
              onClick={() => {
                pushHistory();
                setFrames([]);
                clearCanvas();
                setNote("All frames cleared — Undo brings them back.");
              }}
            >
              <Trash2 size={16} /> Clear all frames
            </button>
          </div>
          {frames.length >= 2 ? (
            <div className="mt-2">
              <AnimationPlayer frames={frames} fps={fps} label="Preview of your animation" />
            </div>
          ) : (
            <p className="mt-1 text-xs text-[var(--dim)]">Add one more frame and it starts moving.</p>
          )}
        </>
      )}
      <button
        type="button"
        disabled={frames.length < 2}
        onClick={() => onUse(frames, fps)}
        className="mt-3 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
      >
        {myTurn ? "Use this animation as my turn piece" : "Keep this animation for my turn"}
      </button>
    </div>
  );
}

/* ---------------- card maker ---------------- */

function CardMaker({
  me, onUse, myTurn, initialDraft, onDraftChange,
}: {
  me: Person;
  onUse: (card: CardDesign) => void;
  myTurn: boolean;
  initialDraft?: CardDesign;
  onDraftChange?: (card: CardDesign) => void;
}) {
  const [card, setCard] = useState<CardDesign>(
    initialDraft ?? {
      template: "love", headline: "", message: "", sticker: "heart", signature: NAME[me],
    },
  );
  const [error, setError] = useState("");
  useEffect(() => { onDraftChange?.(card); }, [card]);
  return (
    <div data-creation-zone="the card maker" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
        <Mail size={22} /> Card maker
      </h3>
      <p className="text-sm text-[var(--dim)]">Design a card for the other person — just because counts.</p>
      <div className="mt-3">
        <CardPreview card={card} fromName={NAME[me]} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Card style">
        {(Object.keys(CARD_TEMPLATES) as Array<CardDesign["template"]>).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={card.template === t}
            onClick={() => setCard({ ...card, template: t })}
            className="rounded-full border px-3.5 py-2 text-sm font-semibold text-[var(--on-accent)]"
            style={{
              background: CARD_TEMPLATES[t].bg,
              borderColor: card.template === t ? "#F7F9FB" : "var(--border)",
              color: CARD_TEMPLATES[t].fg,
            }}
          >
            {CARD_TEMPLATES[t].label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Card sticker">
        {(Object.keys(CARD_STICKERS) as Array<CardDesign["sticker"]>).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={card.sticker === s}
            aria-label={s === "none" ? "No sticker" : `${s} sticker`}
            onClick={() => setCard({ ...card, sticker: s })}
            className="flex h-10 w-10 items-center justify-center rounded-full border text-xl"
            style={{
              borderColor: card.sticker === s ? "var(--accent)" : "var(--border)",
              color: card.sticker === s ? "var(--accent)" : "var(--dim)",
            }}
          >
            {s === "none" ? <X size={16} /> : CARD_STICKERS[s]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <input
          {...FIELDS.addPiece.card.headline}
          aria-label="Card headline"
          className={inputCls}
          placeholder="Headline — e.g. Just because, Thank you, Sorry…"
          value={card.headline}
          onChange={(e) => setCard({ ...card, headline: e.target.value })}
        />
        <textarea
          {...FIELDS.addPiece.card.message}
          aria-label="Card message"
          className={`${inputCls} min-h-20 resize-y`}
          placeholder="Your message inside the card…"
          value={card.message}
          onChange={(e) => setCard({ ...card, message: e.target.value })}
        />
        <input
          {...FIELDS.addPiece.card.signature}
          aria-label="Card signature"
          className={inputCls}
          placeholder={`Signed — ${NAME[me]}`}
          value={card.signature}
          onChange={(e) => setCard({ ...card, signature: e.target.value })}
        />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      <button
        type="button"
        onClick={() => {
          if (!card.headline.trim()) { setError("Give the card a headline first."); return; }
          setError("");
          onUse({ ...card, headline: card.headline.trim(), message: card.message.trim(), signature: card.signature.trim() });
        }}
        className="mt-3 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]"
      >
        {myTurn ? "Use this card as my turn piece" : "Keep this card for my turn"}
      </button>
    </div>
  );
}

/* ---------------- tools you two added ---------------- */

const CUSTOM_TOOL_META: Record<CustomTool["kind"], { label: string; hint: string }> = {
  words: { label: "Word bank", hint: "One word or short phrase per line. Tapping one drops it into your draft." },
  prompts: { label: "Prompt pack", hint: "One prompt per line. Tapping one starts your piece with it." },
  lines: { label: "Line starters", hint: "One starter per line. Tapping one starts your piece with it." },
  tune: { label: "Tune", hint: "Steps separated by spaces, like C4 E4 G4 — chords join notes with +, like C4+E4+G4, drums:kick+hat works too, and rest is a silent step. It can be played and posted as a tune." },
};

function CustomTools({
  board, invalidate, onAddWord, onUseLine, onUseTuneNotes,
}: {
  board: Board;
  invalidate: () => void;
  onAddWord: (word: string) => void;
  onUseLine: (line: string) => void;
  onUseTuneNotes: (notes: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<CustomTool["kind"]>("words");
  const [itemsText, setItemsText] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const parseItems = (): string[] =>
    kind === "tune"
      ? itemsText
          .split(/[\s,]+/)
          .map((token) => {
            const trimmed = token.trim();
            const colon = trimmed.indexOf(":");
            if (colon > 0) {
              const instrument = trimmed.slice(0, colon).toLowerCase();
              const rest = trimmed.slice(colon + 1);
              return `${instrument}:${instrument === "drums" ? rest.toLowerCase() : rest.toUpperCase()}`;
            }
            return trimmed.toUpperCase();
          })
          .filter(Boolean)
      : itemsText.split("\n").map((s) => s.trim()).filter(Boolean);

  const save = useMutation({
    mutationFn: async () => {
      const items = parseItems();
      return editingId !== null
        ? await api.updateCustomTool({ id: editingId, name: name.trim(), kind, items })
        : await api.addCustomTool({ name: name.trim(), kind, items });
    },
    onSuccess: () => {
      setOpen(false); setEditingId(null); setName(""); setItemsText(""); setError("");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't save that tool."),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: (tool: CustomTool) => api.deleteCustomTool({ id: tool.id }),
    onSuccess: () => setConfirmDelete(null),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't remove that tool."),
    onSettled: invalidate,
  });

  const startEdit = (tool: CustomTool) => {
    setEditingId(tool.id);
    setName(tool.name);
    setKind(tool.kind);
    setItemsText(tool.kind === "tune" ? tool.items.join(" ") : tool.items.join("\n"));
    setOpen(true);
    setError("");
  };

  return (
    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand text-3xl font-semibold">Tools you two added</h3>
      <p className="text-sm text-[var(--dim)]">
        Either of you can add a tool here, as yourself. Only its maker can edit or remove it.
      </p>
      {board.customTools.length === 0 && !open && (
        <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] p-3 text-center text-sm text-[var(--dim)]">
          No added tools yet — a word bank, prompt pack, line starters or a tune could be first.
        </p>
      )}
      <div className="mt-3 flex flex-col gap-3">
        {board.customTools.map((tool) => (
          <div key={tool.id} className="rounded-xl border bg-[var(--surface-2)] p-3" style={{ borderColor: PERSON_COLOR[tool.person] }}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-hand text-2xl font-bold leading-none">{tool.name}</span>
              <span className="text-xs text-[var(--dim)]">
                {CUSTOM_TOOL_META[tool.kind].label} · by{" "}
                <span style={{ color: PERSON_COLOR[tool.person] }}>{NAME[tool.person]}</span>
              </span>
              {tool.person === board.me && (
                <span className="ml-auto flex gap-1.5">
                  <button type="button" className={chipCls} aria-label={`Edit my tool ${tool.name}`} onClick={() => startEdit(tool)}>
                    <PenLine size={14} /> Edit
                  </button>
                  {confirmDelete === tool.id ? (
                    <button type="button" disabled={remove.isPending}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                      onClick={() => remove.mutate(tool)}>
                      Remove it
                    </button>
                  ) : (
                    <button type="button" className={chipCls} aria-label={`Remove my tool ${tool.name}`}
                      onClick={() => setConfirmDelete(tool.id)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </span>
              )}
            </div>
            {tool.kind === "words" && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tool.items.map((item, i) => (
                  <button key={i} type="button" className={chipCls}
                    aria-label={`Add “${item}” to my draft`} onClick={() => onAddWord(item)}>
                    {item}
                  </button>
                ))}
              </div>
            )}
            {(tool.kind === "prompts" || tool.kind === "lines") && (
              <ul className="mt-2 flex flex-col gap-1.5">
                {tool.items.map((item, i) => (
                  <li key={i}>
                    <button type="button" className={`${chipCls} w-full justify-start text-left`}
                      aria-label={`Start my piece with: ${item}`} onClick={() => onUseLine(item)}>
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {tool.kind === "tune" && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-red)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                  aria-label={`Play tune tool ${tool.name}`} onClick={() => playSequence(tool.items)}>
                  <Play size={15} /> Play
                </button>
                <button type="button" className={chipCls}
                  aria-label={`Use tune tool ${tool.name} as my tune`} onClick={() => onUseTuneNotes(tool.items)}>
                  Use as my tune
                </button>
                <span className="text-xs text-[var(--dim)]">{tool.items.map(stepLabel).join(" · ")}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {!open ? (
        <button type="button" onClick={() => { setOpen(true); setEditingId(null); }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)]">
          <Plus size={17} /> Add a tool as {NAME[board.me]}
        </button>
      ) : (
        <form
          className="mt-3 flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) { setError("Name your tool first."); return; }
            if (parseItems().length === 0) { setError("Add at least one item."); return; }
            save.mutate();
          }}
        >
          <p className="font-hand text-2xl font-semibold">
            {editingId !== null ? "Edit your tool" : `New tool, by ${NAME[board.me]}`}
          </p>
          <input {...FIELDS.addCustomTool.name} aria-label="Tool name" className={inputCls}
            placeholder="Tool name — e.g. Words that feel like us" value={name}
            onChange={(e) => setName(e.target.value)} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tool type">
            {(Object.keys(CUSTOM_TOOL_META) as Array<CustomTool["kind"]>).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
                className="rounded-full border px-3.5 py-2 text-sm font-semibold"
                style={{
                  borderColor: kind === k ? "var(--accent)" : "var(--border)",
                  backgroundColor: kind === k ? "var(--accent)" : "transparent",
                  color: kind === k ? "var(--on-accent)" : "var(--dim)",
                }}>
                {CUSTOM_TOOL_META[k].label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--dim)]">{CUSTOM_TOOL_META[kind].hint}</p>
          <textarea aria-label="Tool items" className={`${inputCls} min-h-24 resize-y`}
            placeholder={kind === "tune" ? "C4 E4 G4 E4 A4 G4…" : "One per line…"}
            value={itemsText} onChange={(e) => setItemsText(e.target.value)} />
          {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={save.isPending}
              className="flex-1 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
              {save.isPending ? "Saving…" : editingId !== null ? "Save my tool" : "Add my tool"}
            </button>
            <button type="button" className={chipCls} onClick={() => { setOpen(false); setEditingId(null); setError(""); }}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && !open && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/* ---------------- tools ---------------- */

const LINE_STARTERS = [
  "If I could say it properly, I'd say…",
  "You probably don't know this, but…",
  "Today felt like…",
  "My favourite version of us is…",
  "Sorry I went quiet when…",
  "One day I hope we…",
  "You make ordinary days feel…",
  "The thing I keep meaning to tell you is…",
  "If tonight had a soundtrack, it'd be…",
  "Thank you for…",
];

const CHORD_IDEAS: Array<{ name: string; mood: string; chords: string[][] }> = [
  { name: "Am – F – C – G", mood: "the classic heartfelt loop", chords: [["A4", "C5", "E4"], ["F4", "A4", "C5"], ["C4", "E4", "G4"], ["G4", "B4", "D4"]] },
  { name: "C – G – Am – F", mood: "bright and hopeful", chords: [["C4", "E4", "G4"], ["G4", "B4", "D4"], ["A4", "C5", "E4"], ["F4", "A4", "C5"]] },
  { name: "Dm – Bb-ish – F – C", mood: "soft and wistful (Bb played as A#)", chords: [["D4", "F4", "A4"], ["A#4", "D4", "F4"], ["F4", "A4", "C5"], ["C4", "E4", "G4"]] },
];

/* Top-right tune buttons as scrollers (Gang, 2026-12-26): tap
   cycles through the values, long-press then drag up/down scrolls
   through them, wrapping at the top and bottom. Arrow keys scroll
   too. Dragging up increases, down decreases. */
function ScrollerButton({
  value, label, ariaLabel, pxPerStep = 16, onCycle, onScroll,
}: {
  value: string;
  label: string;
  ariaLabel: string;
  pxPerStep?: number;
  onCycle: () => void;
  onScroll: (deltaSteps: number) => void;
}) {
  const [armed, setArmed] = useState(false);
  const stateRef = useRef<{
    pointerId: number; startY: number; lastY: number; carry: number;
    armed: boolean; scrolled: boolean; timer: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const arm = () => {
    const st = stateRef.current;
    if (!st || st.armed) return;
    st.armed = true;
    setArmed(true);
    try { navigator.vibrate?.(12); } catch { /* best effort */ }
  };
  const endPointer = () => {
    const st = stateRef.current;
    if (st) window.clearTimeout(st.timer);
    if (st?.armed || st?.scrolled) suppressClickRef.current = true;
    stateRef.current = null;
    setArmed(false);
  };

  return (
    <span className="inline-flex items-stretch gap-0.5">
      <button type="button" aria-label={`${ariaLabel} decrease`}
        className="rounded-lg border border-[var(--border)] px-1.5 text-sm font-bold"
        onClick={() => onScroll(-1)}>−</button>
    <button
      type="button"
      aria-label={ariaLabel}
      title="Tap to cycle · long-press and drag ↕ to scroll · −/+ steppers"
      className="min-w-[3.6rem] touch-none select-none rounded-xl border px-2 py-1.5 text-center transition-transform"
      style={{
        borderColor: armed ? "var(--accent)" : "var(--border)",
        background: armed
          ? "linear-gradient(135deg, var(--accent-red), var(--accent))"
          : "black",
        color: armed ? "var(--on-accent)" : "var(--text)",
        boxShadow: armed ? "0 6px 20px rgba(74,111,165,0.45)" : undefined,
        transform: armed ? "scale(1.08)" : undefined,
      }}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        onCycle();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault(); onScroll(1);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault(); onScroll(-1);
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== undefined && e.button !== 0) return;
        suppressClickRef.current = false;
        stateRef.current = {
          pointerId: e.pointerId, startY: e.clientY, lastY: e.clientY,
          carry: 0, armed: false, scrolled: false,
          timer: window.setTimeout(arm, 280),
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const st = stateRef.current;
        if (!st || st.pointerId !== e.pointerId) return;
        if (!st.armed && Math.abs(e.clientY - st.startY) > 18) arm();
        if (!st.armed) return;
        // Drag up = increase, drag down = decrease.
        st.carry += st.lastY - e.clientY;
        st.lastY = e.clientY;
        const steps = Math.trunc(st.carry / pxPerStep);
        if (steps !== 0) {
          st.carry -= steps * pxPerStep;
          st.scrolled = true;
          onScroll(steps);
        }
      }}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="block text-lg font-bold leading-none">{value}</span>
      <span
        className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide"
        style={{ color: armed ? "var(--accent)" : "var(--dim)" }}
      >
        {armed ? "↕ scroll" : label}
      </span>
    </button>
      <button type="button" aria-label={`${ariaLabel} increase`}
        className="rounded-lg border border-[var(--border)] px-1.5 text-sm font-bold"
        onClick={() => onScroll(1)}>+</button>
    </span>
  );
}

function Tools({
  board, invalidate, tuneNotes, tuneDurations, tuneTracks, setTuneTracks,
  tuneBars, setTuneBars, tuneBeatsPerBar, setTuneBeatsPerBar, tempo, setTempo,
  onUseTune, onUseLine, onAddWord,
  onUseAnimation, onUseCard, onUseTuneNotes, onUseLimerick, onUseBook, myTurn,
  toolDrafts, draftEpoch, onToolDraftChange, toolRequest,
}: {
  board: Board;
  invalidate: () => void;
  tuneNotes: string[];
  tuneDurations: number[];
  tuneTracks: TuneTrack[];
  setTuneTracks: (tracks: TuneTrack[]) => void;
  tuneBars: number;
  setTuneBars: (b: number) => void;
  tuneBeatsPerBar: number;
  setTuneBeatsPerBar: (b: number) => void;
  tempo: number;
  setTempo: (t: number) => void;
  onUseTune: () => void;
  onUseLine: (line: string) => void;
  onAddWord: (word: string) => void;
  onUseAnimation: (frames: string[], fps: number) => void;
  onUseCard: (card: CardDesign) => void;
  onUseTuneNotes: (notes: string[]) => void;
  onUseLimerick: (title: string, body: string) => void;
  onUseBook: (book: BookDraftState) => void;
  myTurn: boolean;
  toolDrafts: ToolDrafts;
  draftEpoch: number;
  onToolDraftChange: (patch: Partial<ToolDrafts>) => void;
  toolRequest: { tool: MakerTab; nonce: number } | null;
}) {
  // One maker open at a time — the rest stay tucked away (but mounted, so
  // nothing in progress is lost when switching between them).
  const [toolTab, setToolTab] = useState<MakerTab>("tune");
  // Shortcuts elsewhere (e.g. the composer) can ask for a specific maker.
  useEffect(() => {
    if (toolRequest) setToolTab(toolRequest.tool);
  }, [toolRequest]);
  const [playing, setPlaying] = useState(false);
  const [word, setWord] = useState("");
  const [wordError, setWordError] = useState("");
  const [starter, setStarter] = useState(LINE_STARTERS[0] ?? "");
  const wordHelp = useMutation({
    mutationFn: () => api.wordHelp({ word: word.trim() }),
    onError: (e) => setWordError(e instanceof Error ? e.message : "The word helper couldn't be reached."),
  });

  // Mini tune maker: one sequence row per instrument (duplicates
  // included), added with the +🎸 popup; the active row is the one
  // notes record into. Chord mode records several notes at once.
  // The top-right tempo / time / duration buttons are scrollers:
  // tap cycles, long-press + drag scrolls with wrap.
  const [durationIndex, setDurationIndex] = useState(2); // quarter note
  const [tuneMessage, setTuneMessage] = useState("");
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [addInstrumentOpen, setAddInstrumentOpen] = useState(false);
  const [chordMode, setChordMode] = useState(false);
  const [pendingNotes, setPendingNotes] = useState<string[]>([]);
  // Keyboard window: two octaves shown, lowest octave C4 by default
  // (C4–C6), shifted an octave at a time with the < > buttons.
  const [keyboardOctave, setKeyboardOctave] = useState(4);
  const [pianoRollOpen, setPianoRollOpen] = useState(false);
  // Step selection in one row (tap steps to select), the copied
  // clipboard sequence, and sequence-bank save/list state.
  const [selection, setSelection] = useState<{ trackId: string; indexes: number[] } | null>(null);
  const [clipboard, setClipboard] = useState<{
    instrument: Instrument; label: string; steps: TuneTrackStep[];
  } | null>(null);
  const [confirmDeleteTrackId, setConfirmDeleteTrackId] = useState<string | null>(null);
  const [bankSave, setBankSave] = useState<{
    instrument: Instrument; label: string; steps: TuneTrackStep[];
  } | null>(null);
  const [bankName, setBankName] = useState("");
  const [bankMessage, setBankMessage] = useState("");
  const [confirmDeleteBankId, setConfirmDeleteBankId] = useState<number | null>(null);
  const selectedDuration =
    NOTE_DURATIONS[durationIndex] ?? NOTE_DURATIONS[2] ??
    { name: "Quarter note", beats: 1, symbol: "¼" };
  const activeTrack =
    tuneTracks.find((t) => t.id === activeTrackId) ?? tuneTracks[0] ?? defaultTuneTracks()[0]!;
  const instrument: Instrument = activeTrack.instrument;
  const capacityBeats = tuneBars * tuneBeatsPerBar;
  const usedBeats = tuneTracks.reduce((max, t) => Math.max(max, trackBeats(t)), 0);
  const activeBeats = trackBeats(activeTrack);
  const neededBars = Math.max(1, Math.ceil(usedBeats / tuneBeatsPerBar));
  const currentBar = Math.min(tuneBars, Math.floor(activeBeats / tuneBeatsPerBar) + 1);
  const tempoPreset = TEMPO_PRESETS.find((preset) => preset.bpm === tempo);
  const totalNotes = countTuneNotes(tuneNotes);
  const totalSteps = tuneTracks.reduce((sum, t) => sum + t.steps.length, 0);

  const selectTrack = (track: TuneTrack) => {
    setActiveTrackId(track.id);
    setPendingNotes([]);
    setConfirmDeleteTrackId(null);
  };

  const previewNote = (note: string) => {
    const dur = Math.min(1.8, Math.max(0.18, (selectedDuration.beats * 60) / tempo));
    if (instrument === "drums") playDrum(note);
    else playTone(note, 0, dur, instrument);
  };

  const updateTrack = (trackId: string, steps: TuneTrackStep[]) => {
    setTuneTracks(tuneTracks.map((t) => (t.id === trackId ? { ...t, steps } : t)));
  };

  /** Records one step into the active row, if it fits the bars. */
  const recordTrackStep = (step: TuneTrackStep): boolean => {
    if (activeBeats >= capacityBeats) {
      setTuneMessage(
        `${trackLabel(activeTrack)} is full — all ${tuneBars} ${tuneBars === 1 ? "bar" : "bars"}. Scroll the ${tuneBeatsPerBar}/4 button to add bars, pick another row, or undo a step.`,
      );
      return false;
    }
    if (activeBeats + step.duration > capacityBeats) {
      setTuneMessage(
        `That ${selectedDuration.name.toLowerCase()} (${beatWord(selectedDuration.beats)}) won't fit in ${trackLabel(activeTrack)}'s last bar — pick a shorter duration or add bars.`,
      );
      return false;
    }
    setTuneMessage("");
    updateTrack(activeTrack.id, [...activeTrack.steps, step]);
    return true;
  };

  const addStep = (notes: string[]): boolean => {
    if (notes.length === 0) return false;
    return recordTrackStep({ notes: [...notes], duration: selectedDuration.beats });
  };

  /** Records a rest in the active row: silence of the selected duration. */
  const addRest = () => {
    setPendingNotes([]);
    recordTrackStep({ notes: [], duration: selectedDuration.beats, rest: true });
  };

  const tapNote = (note: string) => {
    previewNote(note);
    if (chordMode) {
      setPendingNotes((prev) =>
        prev.includes(note) ? prev.filter((n) => n !== note) : [...prev, note],
      );
      return;
    }
    addStep([note]);
  };

  const addPendingChord = () => {
    if (pendingNotes.length === 0) return;
    playStep(
      encodeStep(instrument, pendingNotes),
      0,
      Math.min(1.8, Math.max(0.18, (selectedDuration.beats * 60) / tempo)),
    );
    if (addStep(pendingNotes)) setPendingNotes([]);
  };

  /** +🎸 popup: add a fresh row of any instrument — duplicates of
      an instrument already there get their own row (Piano 2, …). */
  const addInstrument = (next: Instrument) => {
    if (tuneTracks.length >= MAX_TUNE_TRACKS) {
      setTuneMessage(`That's ${MAX_TUNE_TRACKS} instrument rows — delete one before adding another.`);
      setAddInstrumentOpen(false);
      return;
    }
    const track = newTuneTrack(next, tuneTracks);
    setTuneTracks([...tuneTracks, track]);
    setActiveTrackId(track.id);
    setPendingNotes([]);
    setAddInstrumentOpen(false);
    setTuneMessage("");
  };

  const deleteTrack = (track: TuneTrack) => {
    const remaining = tuneTracks.filter((t) => t.id !== track.id);
    // Never leave the maker rowless: deleting the last row resets
    // to a fresh empty piano, where every tune starts.
    const next = remaining.length > 0 ? remaining : defaultTuneTracks();
    setTuneTracks(next);
    if (activeTrack.id === track.id) setActiveTrackId(next[0]?.id ?? null);
    if (selection?.trackId === track.id) setSelection(null);
    setConfirmDeleteTrackId(null);
    setPendingNotes([]);
    setTuneMessage(
      remaining.length > 0
        ? `${trackLabel(track)} row deleted.`
        : `${trackLabel(track)} row deleted — back to a fresh piano row.`,
    );
  };

  const duplicateTrack = (track: TuneTrack) => {
    if (tuneTracks.length >= MAX_TUNE_TRACKS) {
      setTuneMessage(`That's ${MAX_TUNE_TRACKS} instrument rows — delete one before duplicating.`);
      return;
    }
    const copy = newTuneTrack(track.instrument, tuneTracks, cloneTrackSteps(track.steps));
    const index = tuneTracks.findIndex((t) => t.id === track.id);
    setTuneTracks([
      ...tuneTracks.slice(0, index + 1), copy, ...tuneTracks.slice(index + 1),
    ]);
    setActiveTrackId(copy.id);
    setTuneMessage(`${trackLabel(track)} copied to a new ${trackLabel(copy)} row.`);
  };

  /** Fill a row by repeating a pattern until the bars are full. */
  const fillTrack = (track: TuneTrack, pattern: TuneTrackStep[], patternLabel: string) => {
    const patternBeats = pattern.reduce((sum, step) => sum + step.duration, 0);
    if (pattern.length === 0 || patternBeats <= 0) {
      setTuneMessage(`Nothing to fill ${trackLabel(track)} with yet — add a note or select some steps first.`);
      return;
    }
    let beats = trackBeats(track);
    if (beats >= capacityBeats) {
      setTuneMessage(`${trackLabel(track)} already fills all ${tuneBars} bars.`);
      return;
    }
    const steps = [...track.steps];
    let added = 0;
    while (beats < capacityBeats) {
      let progressed = false;
      for (const step of pattern) {
        if (beats + step.duration > capacityBeats) break;
        steps.push({ notes: [...step.notes], duration: step.duration, rest: step.rest });
        beats += step.duration;
        added += 1;
        progressed = true;
      }
      if (!progressed) break;
    }
    if (added === 0) {
      setTuneMessage(
        `${patternLabel} won't fit in what's left of ${trackLabel(track)} — add bars or pick a shorter pattern.`,
      );
      return;
    }
    updateTrack(track.id, steps);
    setTuneMessage(
      `${trackLabel(track)} filled with ${patternLabel} — now ${formatBeats(beats)} of ${capacityBeats} beats.`,
    );
  };

  const appendToTrack = (
    track: TuneTrack, steps: TuneTrackStep[], what: string,
  ): boolean => {
    const beatsNeeded = steps.reduce((sum, step) => sum + step.duration, 0);
    if (trackBeats(track) + beatsNeeded > capacityBeats) {
      setTuneMessage(
        `${what} needs ${formatBeats(beatsNeeded)} beats and ${trackLabel(track)} only has ${formatBeats(capacityBeats - trackBeats(track))} left — add bars with the ${tuneBeatsPerBar}/4 scroller or fill instead.`,
      );
      return false;
    }
    updateTrack(track.id, [...track.steps, ...cloneTrackSteps(steps)]);
    setTuneMessage(`${what} added to ${trackLabel(track)}.`);
    return true;
  };

  /** Notes arriving for an instrument with no row yet create the
      row dynamically; otherwise they land on its first row. */
  const trackForInstrument = (
    target: Instrument,
  ): { track: TuneTrack; tracks: TuneTrack[] } | null => {
    const existing = tuneTracks.find((t) => t.instrument === target);
    if (existing) return { track: existing, tracks: tuneTracks };
    if (tuneTracks.length >= MAX_TUNE_TRACKS) {
      setTuneMessage(`That's ${MAX_TUNE_TRACKS} instrument rows — delete one first.`);
      return null;
    }
    const track = newTuneTrack(target, tuneTracks);
    return { track, tracks: [...tuneTracks, track] };
  };

  const recordChordIdea = (idea: (typeof CHORD_IDEAS)[number]) => {
    // Chord ideas are pitched: they record into the active row, or
    // a piano row (created on the spot) while Drums is active.
    const targetInstrument: Instrument = instrument === "drums" ? "piano" : instrument;
    const found = targetInstrument === instrument
      ? { track: activeTrack, tracks: tuneTracks }
      : trackForInstrument("piano");
    if (!found) return;
    const steps: TuneTrackStep[] = idea.chords.map((chord) => ({
      notes: [...chord], duration: selectedDuration.beats,
    }));
    const beatsNeeded = steps.reduce((sum, step) => sum + step.duration, 0);
    if (trackBeats(found.track) + beatsNeeded > capacityBeats) {
      setTuneMessage(
        `Recording ${idea.name} needs ${formatBeats(beatsNeeded)} beats and ${trackLabel(found.track)} only has ${formatBeats(capacityBeats - trackBeats(found.track))} left — add bars or pick a shorter duration.`,
      );
      return;
    }
    setTuneTracks(found.tracks.map((t) =>
      t.id === found.track.id ? { ...t, steps: [...t.steps, ...steps] } : t));
    setActiveTrackId(found.track.id);
    setTuneMessage(`${idea.name} recorded into ${trackLabel(found.track)}.`);
  };

  /* ---- selection / clipboard ---- */
  const toggleStepSelection = (track: TuneTrack, index: number) => {
    setSelection((prev) => {
      if (!prev || prev.trackId !== track.id) return { trackId: track.id, indexes: [index] };
      const indexes = prev.indexes.includes(index)
        ? prev.indexes.filter((i) => i !== index)
        : [...prev.indexes, index].sort((x, y) => x - y);
      return indexes.length > 0 ? { trackId: track.id, indexes } : null;
    });
  };
  const selectionTrack = selection
    ? tuneTracks.find((t) => t.id === selection.trackId) ?? null
    : null;
  const selectionSteps: TuneTrackStep[] = selection && selectionTrack
    ? selection.indexes
        .map((i) => selectionTrack.steps[i])
        .filter((step): step is TuneTrackStep => Boolean(step))
    : [];
  const copySelection = () => {
    if (!selectionTrack || selectionSteps.length === 0) return;
    setClipboard({
      instrument: selectionTrack.instrument,
      label: `${trackLabel(selectionTrack)} selection`,
      steps: cloneTrackSteps(selectionSteps),
    });
    setTuneMessage(
      `Copied ${selectionSteps.length} ${selectionSteps.length === 1 ? "step" : "steps"} from ${trackLabel(selectionTrack)} — paste it into a ${INSTRUMENTS.find((i) => i.id === selectionTrack.instrument)?.label} row or as a new row.`,
    );
  };
  const pasteClipboard = (asNewRow: boolean) => {
    if (!clipboard) return;
    if (!asNewRow && clipboard.instrument === activeTrack.instrument) {
      appendToTrack(activeTrack, clipboard.steps, "Copied selection");
      return;
    }
    if (tuneTracks.length >= MAX_TUNE_TRACKS) {
      setTuneMessage(`That's ${MAX_TUNE_TRACKS} instrument rows — delete one before pasting as a new row.`);
      return;
    }
    const beatsNeeded = clipboard.steps.reduce((sum, step) => sum + step.duration, 0);
    if (beatsNeeded > capacityBeats) {
      setTuneMessage("That copied selection is longer than the bars — add bars first.");
      return;
    }
    const track = newTuneTrack(clipboard.instrument, tuneTracks, cloneTrackSteps(clipboard.steps));
    setTuneTracks([...tuneTracks, track]);
    setActiveTrackId(track.id);
    setTuneMessage(`Copied selection pasted as a new ${trackLabel(track)} row.`);
  };
  const deleteSelection = () => {
    if (!selection || !selectionTrack) return;
    updateTrack(
      selectionTrack.id,
      selectionTrack.steps.filter((_, i) => !selection.indexes.includes(i)),
    );
    setTuneMessage(
      `Deleted ${selection.indexes.length} selected ${selection.indexes.length === 1 ? "step" : "steps"} from ${trackLabel(selectionTrack)}.`,
    );
    setSelection(null);
  };

  /* ---- sequence bank ---- */
  const saveBankMutation = useMutation({
    mutationFn: (args: {
      name: string; instrument: Instrument; steps: string[]; durations: number[];
    }) => api.addSequenceBank(args),
    onSuccess: (_result, args) => {
      setBankSave(null);
      setBankName("");
      setBankMessage(`“${args.name}” saved to the sequence bank. 💗`);
    },
    onError: (e) =>
      setBankMessage(e instanceof Error ? e.message : "Couldn't save that sequence."),
    onSettled: invalidate,
  });
  const deleteBankMutation = useMutation({
    mutationFn: (id: number) => api.deleteSequenceBank({ id }),
    onSuccess: () => {
      setConfirmDeleteBankId(null);
      setBankMessage("Banked sequence removed.");
    },
    onError: (e) =>
      setBankMessage(e instanceof Error ? e.message : "Couldn't remove that sequence."),
    onSettled: invalidate,
  });
  const startBankSave = (instrumentToSave: Instrument, label: string, steps: TuneTrackStep[]) => {
    if (steps.length === 0 || steps.every((step) => step.rest)) {
      setBankMessage("Add at least one note before banking a sequence.");
      return;
    }
    setBankSave({ instrument: instrumentToSave, label, steps: cloneTrackSteps(steps) });
    setBankName(label);
    setBankMessage("");
  };
  const insertBankSequence = (
    item: Board["sequenceBank"][number],
    mode: "row" | "append" | "fill",
  ) => {
    const steps = bankToTrackSteps(item.steps, item.durations);
    if (mode === "row") {
      if (tuneTracks.length >= MAX_TUNE_TRACKS) {
        setTuneMessage(`That's ${MAX_TUNE_TRACKS} instrument rows — delete one first.`);
        return;
      }
      const beatsNeeded = steps.reduce((sum, step) => sum + step.duration, 0);
      if (beatsNeeded > capacityBeats) {
        setTuneMessage(`“${item.name}” is ${formatBeats(beatsNeeded)} beats — add bars before dropping it in as a row.`);
        return;
      }
      const track = newTuneTrack(item.instrument, tuneTracks, steps);
      setTuneTracks([...tuneTracks, track]);
      setActiveTrackId(track.id);
      setTuneMessage(`“${item.name}” added as a new ${trackLabel(track)} row.`);
      return;
    }
    if (item.instrument !== activeTrack.instrument) {
      setTuneMessage(
        `“${item.name}” is a ${INSTRUMENTS.find((i) => i.id === item.instrument)?.label} sequence — select a matching row, or add it as its own row.`,
      );
      return;
    }
    if (mode === "append") appendToTrack(activeTrack, steps, `“${item.name}”`);
    else fillTrack(activeTrack, steps, `“${item.name}”`);
  };

  /* ---- top-right scrollers: tap cycles, drag scrolls, both wrap ---- */
  const wrapValue = (value: number, min: number, max: number) => {
    const span = max - min + 1;
    return min + (((value - min) % span) + span) % span;
  };
  const cycleTempo = () => {
    const next = TEMPO_PRESETS.find((preset) => preset.bpm > tempo) ?? TEMPO_PRESETS[0];
    if (next) setTempo(next.bpm);
  };
  const scrollTempo = (delta: number) => setTempo(wrapValue(tempo + delta, 40, 208));
  const cycleTimeSignature = () => {
    const next = wrapValue(tuneBeatsPerBar + 1, 2, 6);
    setTuneBeatsPerBar(next);
    const needed = Math.max(1, Math.ceil(usedBeats / next));
    if (needed > tuneBars) setTuneBars(Math.min(MAX_TUNE_BARS, needed));
    setTuneMessage("");
  };
  const scrollBars = (delta: number) => {
    // Bars wrap between what's needed for the longest row and 16.
    setTuneBars(wrapValue(tuneBars + delta, Math.min(neededBars, MAX_TUNE_BARS), MAX_TUNE_BARS));
    setTuneMessage("");
  };
  const cycleDuration = () =>
    setDurationIndex((i) => wrapValue(i + 1, 0, NOTE_DURATIONS.length - 1));
  const scrollDuration = (delta: number) =>
    setDurationIndex((i) => wrapValue(i + delta, 0, NOTE_DURATIONS.length - 1));

  return (
    <section id="tools" data-creation-zone="the tools" className="scroll-mt-4">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Wrench size={26} /> {board.settings.toolsTitle}
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Little helpers for making your turn piece. Pick a maker below — only
        one stays open at a time, and switching never loses your work. The
        scrapbook collage and roasts have their own tabs up top.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose a maker">
        {(
          [
            { id: "tune", label: "Tune", icon: Music },
            { id: "words", label: "Words", icon: NotebookPen },
            { id: "animation", label: "Animation", icon: Film },
            { id: "card", label: "Card", icon: Mail },
            { id: "limerick", label: "Limerick", icon: ScrollText },
            { id: "book", label: "Mini book", icon: BookOpen },
            { id: "ours", label: "Our tools", icon: Wrench },
          ] as const
        ).map((tool) => {
          const Icon = tool.icon;
          const active = toolTab === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              aria-pressed={active}
              aria-label={`${tool.label} maker`}
              onClick={() => setToolTab(tool.id)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                background: active
                  ? "linear-gradient(90deg, var(--accent-red), var(--accent))"
                  : "var(--surface-2)",
                color: active ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              <Icon size={16} /> {tool.label}
            </button>
          );
        })}
      </div>

      {/* Tune maker */}
      <div data-creation-zone="the tune maker" className={`mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${toolTab === "tune" ? "" : "hidden"}`}>
        <div className="flex items-start gap-2">
          <h3 className="font-hand min-w-0 flex-1 text-[1.65rem] font-semibold leading-[0.95]">
            Mini tune maker
          </h3>
          {/* Three scrollers, top right: tempo · time/bars · duration.
              Tap cycles values; long-press + drag ↕ scrolls, wrapping. */}
          <div className="ml-auto flex gap-1.5" role="group" aria-label="Tune settings scrollers">
            <ScrollerButton
              value={String(tempo)}
              label={tempoPreset ? tempoPreset.name : "BPM"}
              ariaLabel={`Tempo ${tempo} BPM${tempoPreset ? `, ${tempoPreset.name}` : ""}. Tap to cycle tempo presets, long-press and drag up or down to scroll BPM, wrapping between 40 and 208.`}
              pxPerStep={6}
              onCycle={cycleTempo}
              onScroll={scrollTempo}
            />
            <ScrollerButton
              value={`${tuneBeatsPerBar}/4`}
              label={`${tuneBars} bars`}
              ariaLabel={`Time signature ${tuneBeatsPerBar}/4 with ${tuneBars} bars. Tap to cycle the time signature, long-press and drag up or down to scroll the number of bars, wrapping.`}
              pxPerStep={16}
              onCycle={cycleTimeSignature}
              onScroll={scrollBars}
            />
            <ScrollerButton
              value={selectedDuration.symbol}
              label="note"
              ariaLabel={`Note duration ${selectedDuration.name}, ${beatWord(selectedDuration.beats)}. Tap to cycle durations, long-press and drag up or down to scroll durations, wrapping.`}
              pxPerStep={16}
              onCycle={cycleDuration}
              onScroll={scrollDuration}
            />
          </div>
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Each instrument has its own sequence row below — they all play
          together. Tap a row to record into it, tap notes to add them,
          and use <span className="font-bold text-[var(--text)]">+🎸</span> to
          add another instrument (a second piano gets its own row too).
          The three buttons up top are scrollers: tap to cycle, long-press
          and drag ↕ to scroll — values wrap around.
        </p>
        <div
          role="progressbar"
          aria-label="Beats used by the longest instrument row"
          aria-valuemin={0}
          aria-valuemax={capacityBeats}
          aria-valuenow={usedBeats}
          aria-valuetext={`${formatBeats(usedBeats)} of ${capacityBeats} beats used by the longest row`}
          className="mt-2 h-2 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-2)]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-red)] to-[var(--accent)] transition-[width] duration-300"
            style={{ width: `${capacityBeats ? Math.min(100, (usedBeats / capacityBeats) * 100) : 0}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-[var(--dim)]" aria-live="polite">
          {tuneBeatsPerBar}/4 · {tuneBars} {tuneBars === 1 ? "bar" : "bars"} ·{" "}
          {formatBeats(usedBeats)} of {capacityBeats} beats in the longest row ·{" "}
          recording into {trackLabel(activeTrack)}, bar {currentBar}
        </p>

        {/* Instrument rows selector + add-instrument popup button */}
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Instrument rows">
          {tuneTracks.map((track) => {
            const Icon =
              track.instrument === "piano" ? Piano
              : track.instrument === "guitar" ? Guitar
              : track.instrument === "drums" ? Drum
              : track.instrument === "synth" ? AudioWaveform
              : Waves;
            const active = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={active}
                aria-label={`Select ${trackLabel(track)} row to record into`}
                onClick={() => selectTrack(track)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border)",
                  background: active
                    ? "linear-gradient(90deg, var(--accent-red), var(--accent))"
                    : "var(--surface-2)",
                  color: active ? "var(--on-accent)" : "var(--dim)",
                }}
              >
                <Icon size={16} /> {trackLabel(track)}
                <span className="text-xs opacity-80">
                  {trackNoteCount(track) > 0 ? `${trackNoteCount(track)}♪` : "empty"}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            aria-label="Add an instrument row"
            aria-haspopup="dialog"
            aria-expanded={addInstrumentOpen}
            onClick={() => setAddInstrumentOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--accent)] bg-[var(--surface-2)] px-3.5 py-2 text-base font-bold text-[var(--highlight)]"
          >
            +🎸
          </button>
        </div>

        {addInstrumentOpen && createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-label="Add an instrument"
            onClick={() => setAddInstrumentOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setAddInstrumentOpen(false);
            }}
          >
            <div
              className="panel-in w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <h4 className="font-hand flex-1 text-3xl font-semibold">Add an instrument 🎸</h4>
                <button
                  type="button"
                  aria-label="Close add instrument popup"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)]"
                  onClick={() => setAddInstrumentOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <p className="mt-1 text-sm text-[var(--dim)]">
                Pick one and it gets its own empty sequence row. Adding an
                instrument you already have is fine — it becomes Piano 2,
                Guitar 2, and so on.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {(
                  [
                    { id: "piano" as const, label: "Piano", icon: Piano, emoji: "🎹" },
                    { id: "guitar" as const, label: "Guitar", icon: Guitar, emoji: "🎸" },
                    { id: "drums" as const, label: "Drums", icon: Drum, emoji: "🥁" },
                    { id: "synth" as const, label: "Synth", icon: AudioWaveform, emoji: "🎛️" },
                    { id: "bass" as const, label: "Bass", icon: Waves, emoji: "🎚️" },
                  ]
                ).map((inst) => {
                  const Icon = inst.icon;
                  const count = tuneTracks.filter((t) => t.instrument === inst.id).length;
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      aria-label={`Add a ${inst.label} row${count > 0 ? ` — this will be ${inst.label} ${count + 1}` : ""}`}
                      onClick={() => addInstrument(inst.id)}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-left font-semibold"
                    >
                      <span aria-hidden="true" className="text-xl">{inst.emoji}</span>
                      <Icon size={18} className="text-[var(--accent)]" />
                      <span className="flex-1">
                        {inst.label}
                        {count > 0 && (
                          <span className="block text-xs font-normal text-[var(--dim)]">
                            {count} {count === 1 ? "row" : "rows"} already — this adds {inst.label} {count + 1}
                          </span>
                        )}
                      </span>
                      <Plus size={18} className="text-[var(--accent)]" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}

        {/* Chord mode: record several notes at the same time */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={chordMode}
            aria-label="Chord mode — record several notes at the same time"
            onClick={() => { setChordMode(!chordMode); setPendingNotes([]); }}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold"
            style={{
              borderColor: chordMode ? "var(--accent)" : "var(--border)",
              background: chordMode
                ? "linear-gradient(90deg, var(--accent-red), var(--accent))"
                : "black",
              color: chordMode ? "var(--on-accent)" : "var(--dim)",
            }}
          >
            <Layers size={16} /> Chord mode {chordMode ? "on" : "off"}
          </button>
          {chordMode ? (
            <>
              <span className="text-sm text-[var(--dim)]" aria-live="polite">
                {pendingNotes.length === 0
                  ? "Tap two or more notes — they'll play together."
                  : `Together: ${pendingNotes.map((n) => (instrument === "drums" ? DRUM_LABEL[n] ?? n : n)).join(" + ")}`}
              </span>
              <button
                type="button"
                disabled={pendingNotes.length === 0}
                onClick={addPendingChord}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
              >
                <Plus size={16} /> Add chord
                {pendingNotes.length > 0 ? ` · ${pendingNotes.length} together` : ""}
              </button>
              {pendingNotes.length > 0 && (
                <button type="button" className={chipCls} onClick={() => setPendingNotes([])}>
                  Clear selection
                </button>
              )}
            </>
          ) : (
            <span className="text-sm text-[var(--dim)]">
              Notes record one at a time. Chord mode records several at once —
              and every instrument row plays together.
            </span>
          )}
        </div>

        {/* Octave shift · rest · piano roll */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(instrument === "piano" || instrument === "synth" || instrument === "bass") && (
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Keyboard octave range"
            >
              <button
                type="button"
                aria-label="Shift keyboard octave range down"
                disabled={
                  instrument === "bass" || keyboardOctave <= MIN_KEYBOARD_OCTAVE
                }
                onClick={() =>
                  setKeyboardOctave((o) => Math.max(MIN_KEYBOARD_OCTAVE, o - 1))
                }
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
              >
                <ChevronLeft size={16} />
              </button>
              <span
                className="min-w-[4.6rem] text-center text-sm font-bold"
                aria-live="polite"
                aria-label={
                  instrument === "bass"
                    ? "Showing two octaves, C2 to C4"
                    : `Showing two octaves, C${keyboardOctave} to C${keyboardOctave + 2}`
                }
              >
                {instrument === "bass"
                  ? "C2–C4"
                  : `C${keyboardOctave}–C${keyboardOctave + 2}`}
              </span>
              <button
                type="button"
                aria-label="Shift keyboard octave range up"
                disabled={
                  instrument === "bass" || keyboardOctave >= MAX_KEYBOARD_OCTAVE
                }
                onClick={() =>
                  setKeyboardOctave((o) => Math.min(MAX_KEYBOARD_OCTAVE, o + 1))
                }
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          <button
            type="button"
            aria-label={`Add a rest step, ${selectedDuration.name.toLowerCase()}, ${beatWord(selectedDuration.beats)} of silence`}
            onClick={addRest}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-dashed border-[var(--accent)] bg-[var(--surface-2)] px-3.5 py-1.5 text-sm font-bold text-[var(--highlight)]"
          >
            <Pause size={15} /> Rest · {selectedDuration.symbol}
          </button>
          <button
            type="button"
            aria-label="Open piano roll editor"
            title="Piano roll"
            onClick={() => setPianoRollOpen(true)}
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm font-bold text-[var(--text)]"
          >
            <Piano size={17} className="text-[var(--accent)]" /> Piano roll
          </button>
        </div>

        {instrument === "piano" && (
          <div
            className="relative mt-2 flex h-40 select-none overflow-hidden rounded-xl border border-[var(--border)]"
            aria-label={`Piano keyboard, two octaves C${keyboardOctave} to C${keyboardOctave + 2}`}
          >
            {keyboardWhiteKeys(keyboardOctave).map((note) => (
              <button
                key={note}
                type="button"
                aria-label={`Play and add note ${note}`}
                aria-pressed={chordMode ? pendingNotes.includes(note) : undefined}
                onClick={() => tapNote(note)}
                className={`flex min-w-0 flex-1 items-end justify-center border-r border-[#B9C7D6] pb-2 text-[9px] font-bold text-[#2B3440] last:border-r-0 active:bg-[#F2D675] sm:text-[11px] ${
                  pendingNotes.includes(note) ? "bg-[#F2D675]" : "bg-[#F7F9FB]"
                }`}
              >
                {note}
              </button>
            ))}
            {keyboardBlackKeys(keyboardOctave).map(({ note, afterWhite }) => (
              <button
                key={note}
                type="button"
                aria-label={`Play and add note ${note}`}
                aria-pressed={chordMode ? pendingNotes.includes(note) : undefined}
                onClick={() => tapNote(note)}
                className={`absolute top-0 z-10 h-24 -translate-x-1/2 rounded-b-md border border-[#B9C7D6] active:bg-[#8A6D1F] ${
                  pendingNotes.includes(note) ? "bg-[#8A6D1F]" : "bg-[#2B3440]"
                }`}
                style={{
                  left: `${((afterWhite + 1) / 15) * 100}%`,
                  width: "4.2%",
                  minWidth: 13,
                }}
              />
            ))}
          </div>
        )}

        {instrument === "guitar" && (
          <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex flex-col gap-1.5">
              {[
                { label: "e", open: "E4" },
                { label: "B", open: "B3" },
                { label: "G", open: "G3" },
                { label: "D", open: "D3" },
                { label: "A", open: "A2" },
                { label: "E", open: "E2" },
              ].map((string) => (
                <div key={string.label + string.open} className="grid grid-cols-[1.6rem_repeat(5,1fr)] items-center gap-1.5">
                  <span className="font-hand text-center text-xl font-bold leading-none text-[var(--accent)]">
                    {string.label}
                  </span>
                  {[0, 1, 2, 3, 4].map((fret) => {
                    const note = transpose(string.open, fret);
                    const selected = pendingNotes.includes(note);
                    return (
                      <button
                        key={fret}
                        type="button"
                        aria-label={`Play and add guitar ${string.label} string fret ${fret} note ${note}`}
                        aria-pressed={chordMode ? selected : undefined}
                        onClick={() => tapNote(note)}
                        className="whitespace-nowrap rounded-lg border px-1 py-2 text-[11px] font-semibold"
                        style={{
                          borderColor: selected ? "var(--accent)" : "var(--border)",
                          background: selected
                            ? "linear-gradient(135deg, var(--accent-red), var(--accent))"
                            : "var(--surface-2)",
                          color: selected ? "var(--on-accent)" : "var(--text)",
                        }}
                      >
                        {fret === 0 ? `open ${note}` : note}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-[var(--dim)]">
              Strings top to bottom: e B G D A E · frets open to 4. In Chord
              mode pick one note per string and strum them together.
            </p>
          </div>
        )}

        {instrument === "drums" && (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {DRUM_PADS.map((pad) => {
              const selected = pendingNotes.includes(pad.id);
              return (
                <button
                  key={pad.id}
                  type="button"
                  aria-label={`Play and add drum ${pad.label}`}
                  aria-pressed={chordMode ? selected : undefined}
                  onClick={() => tapNote(pad.id)}
                  className="flex flex-col items-center gap-1 rounded-2xl border px-1 py-4 text-xs font-bold"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border)",
                    background: selected
                      ? "linear-gradient(150deg, var(--accent-red), var(--accent))"
                      : "radial-gradient(circle at 50% 35%, var(--surface-2), black 75%)",
                    color: selected ? "var(--on-accent)" : "var(--text)",
                  }}
                >
                  <Drum size={20} className={selected ? "text-[var(--on-accent)]" : "text-[var(--accent)]"} />
                  {pad.label}
                </button>
              );
            })}
          </div>
        )}

        {(instrument === "synth" || instrument === "bass") && (
          <div className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
            {(() => {
              const base = instrument === "bass" ? 2 : keyboardOctave;
              return [
                ...CHROMATIC.map((n) => `${n}${base}`),
                ...CHROMATIC.map((n) => `${n}${base + 1}`),
                `C${base + 2}`,
              ];
            })().map((note) => {
              const selected = pendingNotes.includes(note);
              return (
                <button
                  key={note}
                  type="button"
                  aria-label={`Play and add ${instrument} note ${note}`}
                  aria-pressed={chordMode ? selected : undefined}
                  onClick={() => tapNote(note)}
                  className="rounded-xl border px-0.5 py-3 text-xs font-bold sm:text-sm"
                  style={{
                    borderColor: selected ? "var(--accent)" : "var(--border)",
                    background: selected
                      ? "linear-gradient(150deg, var(--accent-red), var(--accent))"
                      : "linear-gradient(150deg, var(--surface-2), black)",
                    color: selected ? "var(--on-accent)" : "var(--text)",
                  }}
                >
                  {note}
                </button>
              );
            })}
          </div>
        )}

        <p className="mt-3 text-sm text-[var(--dim)]" aria-live="polite">
          {totalSteps === 0
            ? `Nothing recorded yet — tap a note to start ${trackLabel(activeTrack)}, bar 1.`
            : `Next step: ${selectedDuration.name.toLowerCase()} (${beatWord(selectedDuration.beats)}) at ${tempo} BPM into ${trackLabel(activeTrack)}.`}
        </p>

        {/* One sequence row per instrument. Tap a row header to
            record into it; tap steps to select them for copying,
            filling, banking or deleting. */}
        <div className="mt-2 flex flex-col gap-2" aria-label="Instrument sequences">
          {tuneTracks.map((track) => {
            const Icon =
              track.instrument === "piano" ? Piano
              : track.instrument === "guitar" ? Guitar
              : track.instrument === "drums" ? Drum
              : track.instrument === "synth" ? AudioWaveform
              : Waves;
            const active = track.id === activeTrack.id;
            const beats = trackBeats(track);
            let cursor = 0;
            return (
              <div
                key={track.id}
                data-tune-track={trackLabel(track)}
                className="rounded-xl border p-2.5"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border)",
                  background: active ? "var(--surface-2)" : "rgba(0,0,0,0.4)",
                  boxShadow: active ? "0 0 0 1px var(--accent)" : undefined,
                }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-label={`Select ${trackLabel(track)} row`}
                    onClick={() => selectTrack(track)}
                    className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-bold"
                    style={{ color: active ? "var(--on-accent)" : "var(--text)" }}
                  >
                    <Icon size={16} className="text-[var(--accent)]" />
                    {trackLabel(track)}
                    {active && <span className="text-xs font-semibold text-[var(--highlight)]">● recording</span>}
                  </button>
                  <span className="text-xs text-[var(--dim)]">
                    {trackNoteCount(track)} {trackNoteCount(track) === 1 ? "note" : "notes"} ·{" "}
                    {formatBeats(beats)} of {capacityBeats} beats
                  </span>
                  <span className="ml-auto flex flex-wrap gap-1">
                    <button
                      type="button" className={chipCls}
                      aria-label={`Play ${trackLabel(track)} row on its own`}
                      disabled={trackNoteCount(track) === 0}
                      onClick={() => {
                        const bank = trackStepsToBank(track.instrument, track.steps);
                        playSequence(bank.steps, tempo, bank.durations);
                      }}
                    >
                      <Play size={13} /> Row
                    </button>
                    <button
                      type="button" className={chipCls}
                      aria-label={`Select all steps in ${trackLabel(track)} row`}
                      disabled={track.steps.length === 0}
                      onClick={() =>
                        setSelection({ trackId: track.id, indexes: track.steps.map((_, i) => i) })}
                    >
                      Select all
                    </button>
                    <button
                      type="button" className={chipCls}
                      aria-label={`Duplicate ${trackLabel(track)} row as a new row`}
                      onClick={() => duplicateTrack(track)}
                    >
                      <Copy size={13} /> Duplicate
                    </button>
                    <button
                      type="button" className={chipCls}
                      aria-label={`Fill ${trackLabel(track)} row by repeating its sequence`}
                      disabled={track.steps.length === 0}
                      onClick={() => fillTrack(track, cloneTrackSteps(track.steps), "its own sequence")}
                    >
                      <Layers size={13} /> Fill
                    </button>
                    <button
                      type="button" className={chipCls}
                      aria-label={`Save ${trackLabel(track)} row to the sequence bank`}
                      disabled={trackNoteCount(track) === 0}
                      onClick={() =>
                        startBankSave(track.instrument, `${trackLabel(track)} sequence`, track.steps)}
                    >
                      <Database size={13} /> Bank
                    </button>
                    {confirmDeleteTrackId === track.id ? (
                      <button
                        type="button"
                        aria-label={`Confirm deleting ${trackLabel(track)} row`}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                        onClick={() => deleteTrack(track)}
                      >
                        <Trash2 size={13} /> Delete row?
                      </button>
                    ) : (
                      <button
                        type="button" className={chipCls}
                        aria-label={`Delete ${trackLabel(track)} row`}
                        onClick={() => setConfirmDeleteTrackId(track.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </span>
                </div>
                {track.steps.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[var(--dim)]/80">
                    Empty row — {active ? "tap notes above to fill it." : "tap its name to record into it."}
                  </p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {track.steps.map((step, index) => {
                      const startBar = Math.floor(cursor / tuneBeatsPerBar);
                      cursor += step.duration;
                      const showBar = index === 0 || startBar !== Math.floor((cursor - step.duration - 0.0001) / tuneBeatsPerBar);
                      const selected =
                        selection?.trackId === track.id && selection.indexes.includes(index);
                      const label = step.rest
                        ? "Rest"
                        : step.notes
                            .map((n) => (track.instrument === "drums" ? DRUM_LABEL[n] ?? n : n))
                            .join("+");
                      return (
                        <span key={index} className="inline-flex items-center gap-1">
                          {showBar && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--dim)]">
                              Bar {startBar + 1}
                            </span>
                          )}
                          <button
                            type="button"
                            data-tune-step={step.rest ? "rest" : "note"}
                            aria-pressed={selected}
                            aria-label={`${label} in ${trackLabel(track)}, step ${index + 1}, ${beatWord(step.duration)}${selected ? ", selected" : ""}. Tap to ${selected ? "deselect" : "select"}.`}
                            title={`${label}, ${beatWord(step.duration)} — tap to select`}
                            onClick={() => toggleStepSelection(track, index)}
                            className={
                              step.rest
                                ? "inline-flex min-h-8 items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-xs font-semibold"
                                : "inline-flex min-h-8 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold"
                            }
                            style={{
                              borderColor: selected ? "#2B3440" : "var(--accent)",
                              background: selected
                                ? "linear-gradient(90deg, var(--accent), var(--accent-red))"
                                : "var(--surface-2)",
                              color: selected ? "var(--on-accent)" : step.rest ? "var(--highlight)" : "var(--text)",
                              boxShadow: selected ? "0 0 0 2px rgba(74,111,165,0.55)" : undefined,
                            }}
                          >
                            {step.rest && <Pause size={11} aria-hidden="true" />}
                            {label}
                            {step.duration !== 1 && (
                              <span className="opacity-75">· {formatBeats(step.duration)}</span>
                            )}
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-[var(--dim)]">
          Tap steps in a row to select them, then copy, fill, bank or delete
          the selection. Rows play in parallel — a short row just goes quiet
          while longer rows finish.
        </p>

        {/* Selection + clipboard toolbar */}
        {(selectionSteps.length > 0 || clipboard) && (
          <div
            className="panel-in mt-2 rounded-xl border border-[var(--accent)] bg-[var(--surface-2)] p-3"
            aria-label="Selection and clipboard"
          >
            {selectionSteps.length > 0 && selectionTrack && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold" aria-live="polite">
                  {selectionSteps.length} {selectionSteps.length === 1 ? "step" : "steps"} selected
                  in {trackLabel(selectionTrack)}
                </span>
                <button type="button" className={chipCls} onClick={copySelection}
                  aria-label="Copy the selected steps">
                  <Copy size={14} /> Copy selection
                </button>
                <button
                  type="button" className={chipCls}
                  aria-label={`Fill ${trackLabel(selectionTrack)} row by repeating the selection`}
                  onClick={() =>
                    fillTrack(selectionTrack, cloneTrackSteps(selectionSteps), "the selection")}
                >
                  <Layers size={14} /> Fill row with selection
                </button>
                <button
                  type="button" className={chipCls}
                  aria-label="Save the selected steps to the sequence bank"
                  onClick={() =>
                    startBankSave(
                      selectionTrack.instrument,
                      `${trackLabel(selectionTrack)} selection`,
                      selectionSteps,
                    )}
                >
                  <Database size={14} /> Bank selection
                </button>
                <button type="button" className={chipCls} onClick={deleteSelection}
                  aria-label="Delete the selected steps">
                  <Trash2 size={14} /> Delete
                </button>
                <button type="button" className={chipCls} onClick={() => setSelection(null)}
                  aria-label="Clear the step selection">
                  Clear selection
                </button>
              </div>
            )}
            {clipboard && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="text-sm text-[var(--dim)]" aria-live="polite">
                  Clipboard: {clipboard.label} · {clipboard.steps.length}{" "}
                  {clipboard.steps.length === 1 ? "step" : "steps"}
                </span>
                <button
                  type="button" className={chipCls}
                  aria-label={
                    clipboard.instrument === activeTrack.instrument
                      ? `Paste the copied selection into ${trackLabel(activeTrack)} row`
                      : `Paste the copied selection as a new row — it doesn't match ${trackLabel(activeTrack)}`
                  }
                  onClick={() => pasteClipboard(false)}
                >
                  <ClipboardPaste size={14} />{" "}
                  {clipboard.instrument === activeTrack.instrument
                    ? `Paste into ${trackLabel(activeTrack)}`
                    : "Paste as new row"}
                </button>
                {clipboard.instrument === activeTrack.instrument && (
                  <button
                    type="button" className={chipCls}
                    aria-label={`Fill ${trackLabel(activeTrack)} row by repeating the copied selection`}
                    onClick={() =>
                      fillTrack(activeTrack, cloneTrackSteps(clipboard.steps), "the copied selection")}
                  >
                    <Layers size={14} /> Fill {trackLabel(activeTrack)} with copy
                  </button>
                )}
                <button type="button" className={chipCls} onClick={() => setClipboard(null)}
                  aria-label="Clear the clipboard">
                  Clear clipboard
                </button>
              </div>
            )}
          </div>
        )}

        {tuneMessage && (
          <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{tuneMessage}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-red)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
            disabled={totalNotes === 0 || playing}
            onClick={() => {
              setPlaying(true);
              const ms = playSequence(tuneNotes, tempo, tuneDurations);
              window.setTimeout(() => setPlaying(false), ms + 200);
            }}
          >
            <Play size={16} /> {playing ? "Playing…" : `Play tune · ${tempo} BPM`}
          </button>
          <button
            type="button" className={chipCls}
            disabled={activeTrack.steps.length === 0}
            aria-label={`Undo the last step in ${trackLabel(activeTrack)} row`}
            onClick={() => {
              updateTrack(activeTrack.id, activeTrack.steps.slice(0, -1));
              setSelection(null);
              setTuneMessage("");
            }}
          >
            <Undo2 size={16} /> Undo step
          </button>
          <button
            type="button" className={chipCls}
            disabled={totalSteps === 0 && pendingNotes.length === 0}
            aria-label="Clear the notes from every instrument row, keeping the rows"
            onClick={() => {
              setTuneTracks(tuneTracks.map((t) => ({ ...t, steps: [] })));
              setPendingNotes([]);
              setSelection(null);
              setTuneMessage("All rows cleared — the instruments stay.");
            }}
          >
            <Eraser size={16} /> Clear notes
          </button>
          {totalSteps > 0 && (
            <span className="text-sm text-[var(--dim)]" aria-live="polite">
              {tuneTracks.length} {tuneTracks.length === 1 ? "row" : "rows"} ·{" "}
              {totalSteps} {totalSteps === 1 ? "step" : "steps"} · {totalNotes}{" "}
              {totalNotes === 1 ? "note" : "notes"} · {formatBeats(usedBeats)} of {capacityBeats}{" "}
              beats · {tempo} BPM · {tuneBeatsPerBar}/4
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={totalNotes < 3}
          onClick={onUseTune}
          className="mt-3 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          {myTurn ? "Use this tune as my turn piece" : "Keep this tune for my turn"}
        </button>
        {totalNotes > 0 && totalNotes < 3 && (
          <p className="mt-1 text-xs text-[var(--dim)]">
            Add at least three notes to post it — a chord counts for all its notes.
          </p>
        )}

        {/* Sequence bank: saved rows/selections either person can reuse */}
        <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3" aria-label="Sequence bank">
          <h4 className="font-hand flex items-center gap-2 text-2xl font-semibold">
            <LibraryBig size={20} className="text-[var(--accent)]" /> Sequence bank
            <span className="text-sm font-normal text-[var(--dim)]">
              {board.sequenceBank.length} saved
            </span>
          </h4>
          <p className="text-sm text-[var(--dim)]">
            Bank a whole row or a selection with its Bank button, then drop it
            into any tune as a new row, append it to a matching row, or fill
            a row by repeating it. Either of you can use what's banked; only
            its maker can delete it.
          </p>
          {bankSave && (
            <form
              className="panel-in mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--surface-2)] p-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!bankName.trim()) {
                  setBankMessage("Name the sequence first.");
                  return;
                }
                const bank = trackStepsToBank(bankSave.instrument, bankSave.steps);
                saveBankMutation.mutate({
                  name: bankName.trim(),
                  instrument: bankSave.instrument,
                  steps: bank.steps,
                  durations: bank.durations,
                });
              }}
            >
              <label className="text-sm font-semibold" htmlFor="sequence-bank-name">
                Save {bankSave.label} as
              </label>
              <input
                {...FIELDS.addSequenceBank.name}
                id="sequence-bank-name"
                aria-label="Sequence bank name"
                className={`${inputCls} min-w-0 flex-1`}
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
              />
              <button
                type="submit"
                disabled={saveBankMutation.isPending}
                className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
              >
                {saveBankMutation.isPending ? "Saving…" : "Save to bank"}
              </button>
              <button type="button" className={chipCls} onClick={() => setBankSave(null)}>
                Cancel
              </button>
            </form>
          )}
          {bankMessage && (
            <p role="status" className="mt-2 text-sm text-[var(--highlight)]">{bankMessage}</p>
          )}
          {board.sequenceBank.length === 0 ? (
            <p className="mt-2 rounded-xl border border-dashed border-[var(--border)] p-3 text-center text-sm text-[var(--dim)]">
              Nothing banked yet — make a row you love and press its Bank button.
            </p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              {board.sequenceBank.map((item) => {
                const itemSteps = bankToTrackSteps(item.steps, item.durations);
                const itemBeats = item.durations.reduce((sum, d) => sum + d, 0);
                const matchesActive = item.instrument === activeTrack.instrument;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border bg-[var(--surface-2)] p-2.5"
                    style={{ borderColor: PERSON_COLOR[item.person] }}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-hand text-xl font-bold leading-none">{item.name}</span>
                      <span className="text-xs text-[var(--dim)]">
                        {INSTRUMENTS.find((i) => i.id === item.instrument)?.label} ·{" "}
                        {itemSteps.reduce((sum, step) => sum + (step.rest ? 0 : step.notes.length), 0)} notes ·{" "}
                        {formatBeats(itemBeats)} beats · by{" "}
                        <span style={{ color: PERSON_COLOR[item.person] }}>{NAME[item.person]}</span>
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[var(--dim)]">
                      {item.steps.map(stepLabel).join(" · ")}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <button
                        type="button" className={chipCls}
                        aria-label={`Play banked sequence ${item.name}`}
                        onClick={() => playSequence(item.steps, tempo, item.durations)}
                      >
                        <Play size={13} /> Play
                      </button>
                      <button
                        type="button" className={chipCls}
                        aria-label={`Add banked sequence ${item.name} as a new instrument row`}
                        onClick={() => insertBankSequence(item, "row")}
                      >
                        <Plus size={13} /> Add as row
                      </button>
                      <button
                        type="button" className={chipCls}
                        disabled={!matchesActive}
                        aria-label={
                          matchesActive
                            ? `Append banked sequence ${item.name} to ${trackLabel(activeTrack)} row`
                            : `Append banked sequence ${item.name} — select a matching instrument row first`
                        }
                        onClick={() => insertBankSequence(item, "append")}
                      >
                        Append to {trackLabel(activeTrack)}
                      </button>
                      <button
                        type="button" className={chipCls}
                        disabled={!matchesActive}
                        aria-label={
                          matchesActive
                            ? `Fill ${trackLabel(activeTrack)} row by repeating banked sequence ${item.name}`
                            : `Fill with banked sequence ${item.name} — select a matching instrument row first`
                        }
                        onClick={() => insertBankSequence(item, "fill")}
                      >
                        <Layers size={13} /> Fill {trackLabel(activeTrack)}
                      </button>
                      {item.person === board.me && (
                        confirmDeleteBankId === item.id ? (
                          <button
                            type="button"
                            disabled={deleteBankMutation.isPending}
                            aria-label={`Confirm deleting banked sequence ${item.name}`}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                            onClick={() => deleteBankMutation.mutate(item.id)}
                          >
                            <Trash2 size={13} /> Delete it?
                          </button>
                        ) : (
                          <button
                            type="button" className={chipCls}
                            aria-label={`Delete my banked sequence ${item.name}`}
                            onClick={() => setConfirmDeleteBankId(item.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {pianoRollOpen && (
          <PianoRollModal
            steps={tuneNotes}
            durations={tuneDurations}
            capacityBeats={capacityBeats}
            beatsPerBar={tuneBeatsPerBar}
            tempo={tempo}
            instrument={instrument}
            trackNo={activeTrack.no}
            defaultLen16={Math.max(1, Math.round(selectedDuration.beats * 4))}
            baseOctave={keyboardOctave}
            setBaseOctave={setKeyboardOctave}
            onChange={(nextSteps, nextDurations) => {
              // Roll edits come back as a timeline; rebuild the rows
              // from it, keeping empty rows the roll can't see.
              const derived = stepsToTuneTracks(nextSteps, nextDurations);
              const merged = tuneTracks.flatMap((track) => {
                const match = derived.find(
                  (t) => t.instrument === track.instrument && t.no === track.no,
                );
                return match ? [{ ...match, id: track.id }] : [track];
              });
              for (const track of derived) {
                if (!tuneTracks.some((t) => `${t.instrument}#${t.no}` === `${track.instrument}#${track.no}`)) {
                  merged.push(track);
                }
              }
              setTuneTracks(merged.slice(0, MAX_TUNE_TRACKS));
              setSelection(null);
              setTuneMessage("");
            }}
            onClose={() => setPianoRollOpen(false)}
          />
        )}

        <h4 className="font-hand mt-5 text-2xl font-semibold">Chord ideas</h4>
        <p className="text-sm text-[var(--dim)]">
          Hear a progression with every chord sounding together, or record it
          straight into {instrument === "drums" ? "a piano row (created if needed) while Drums is active" : `the ${trackLabel(activeTrack)} row`}.
        </p>
        <div className="mt-2 flex flex-col gap-2">
          {CHORD_IDEAS.map((idea) => (
            <div key={idea.name} className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label={`Play chord idea ${idea.name}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-semibold"
                onClick={() => {
                  idea.chords.forEach((chord, i) =>
                    playStep(
                      encodeStep(instrument === "drums" ? "piano" : instrument, chord),
                      i * 0.85,
                      1.1,
                    ));
                }}
              >
                <Play size={14} /> {idea.name}
              </button>
              <button
                type="button"
                aria-label={`Record chord idea ${idea.name} into my tune`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                onClick={() => recordChordIdea(idea)}
              >
                <Plus size={14} /> Record
              </button>
              <span className="text-sm text-[var(--dim)]">{idea.mood}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Thesaurus & rhymes */}
      <div className={`mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${toolTab === "words" ? "" : "hidden"}`}>
        <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
          <BookOpen size={22} /> Thesaurus &amp; rhymes
        </h3>
        <p className="text-sm text-[var(--dim)]">Stuck on a word? Tap a result to drop it into your draft.</p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!word.trim()) { setWordError("Type a word first."); return; }
            setWordError("");
            wordHelp.mutate();
          }}
        >
          <input
            {...FIELDS.wordHelp.word}
            aria-label="Word to look up"
            className={inputCls}
            placeholder="e.g. heart, light, sorry…"
            value={word}
            onChange={(e) => setWord(e.target.value)}
          />
          <button type="submit" disabled={wordHelp.isPending}
            className="shrink-0 rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
            {wordHelp.isPending ? "Looking…" : "Look up"}
          </button>
        </form>
        {wordError && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{wordError}</p>}
        {wordHelp.data?.error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{wordHelp.data.error}</p>}
        {wordHelp.data && !wordHelp.data.error && (
          <div className="mt-3 flex flex-col gap-3">
            {([
              ["Similar words", wordHelp.data.synonyms],
              ["Rhymes with it", wordHelp.data.rhymes],
              ["Related words", wordHelp.data.related],
            ] as const).map(([label, words]) => (
              <div key={label}>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">{label}</p>
                {words.length === 0 ? (
                  <p className="mt-1 text-sm text-[var(--dim)]">None found for “{wordHelp.data.word}”.</p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {words.map((w) => (
                      <button key={w} type="button" className={chipCls}
                        aria-label={`Add word ${w} to my draft`}
                        onClick={() => onAddWord(w)}>
                        {w}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Line starter */}
      <div className={`mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 ${toolTab === "words" ? "" : "hidden"}`}>
        <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
          <Sparkles size={22} /> Line starter
        </h3>
        <p className="font-hand mt-2 text-3xl leading-snug text-[var(--highlight)]">“{starter}”</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={chipCls}
            onClick={() => {
              const pool = LINE_STARTERS.filter((s) => s !== starter);
              setStarter(pool[Math.floor(Math.random() * pool.length)] ?? starter);
            }}>
            <Dices size={16} /> Another one
          </button>
          <button type="button" className={chipCls} onClick={() => onUseLine(starter)}>
            <PenLine size={16} /> Start my piece with this
          </button>
        </div>
      </div>

      <div className={toolTab === "animation" ? "" : "hidden"}>
        <AnimationMaker
          key={`animation-${draftEpoch}`}
          onUse={onUseAnimation}
          myTurn={myTurn}
          initialDraft={toolDrafts.animation}
          onDraftChange={(animation) => onToolDraftChange({ animation })}
        />
      </div>
      <div className={toolTab === "card" ? "" : "hidden"}>
        <CardMaker
          key={`card-${draftEpoch}`}
          me={board.me}
          onUse={onUseCard}
          myTurn={myTurn}
          initialDraft={toolDrafts.card}
          onDraftChange={(card) => onToolDraftChange({ card })}
        />
      </div>
      <div className={toolTab === "limerick" ? "" : "hidden"}>
        <LimerickMaker
          key={`limerick-${draftEpoch}`}
          onUse={onUseLimerick}
          myTurn={myTurn}
          initialDraft={toolDrafts.limerick}
          onDraftChange={(limerick) => onToolDraftChange({ limerick })}
        />
      </div>
      <div className={toolTab === "book" ? "" : "hidden"}>
        <BookMaker
          key={`book-${draftEpoch}`}
          me={board.me}
          onUse={onUseBook}
          myTurn={myTurn}
          initialDraft={toolDrafts.book}
          onDraftChange={(book) => onToolDraftChange({ book })}
        />
      </div>
      <div className={toolTab === "ours" ? "" : "hidden"}>
        <CustomTools
          board={board}
          invalidate={invalidate}
          onAddWord={onAddWord}
          onUseLine={onUseLine}
          onUseTuneNotes={onUseTuneNotes}
        />
      </div>
    </section>
  );
}


/* ---------------- third-party therapist ---------------- */

type Therapy = ApiResponse<typeof api, "getTherapyState">;
type TherapyMessage = Therapy["soloMessages"][number];

function TherapyBubble({ message, me, aiLabel = "reflection partner" }: { message: TherapyMessage; me: Person; aiLabel?: string }) {
  const isAi = message.author === "ai";
  const mine = message.author === me;
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className="max-w-[88%] rounded-2xl border px-3.5 py-2.5"
        style={{
          borderColor: isAi ? "var(--accent)" : mine ? THERAPY_PERSON_COLOR[me] : "var(--border)",
          backgroundColor: isAi ? "var(--surface-2)" : mine ? "color-mix(in srgb, var(--accent) 16%, var(--surface))" : "var(--surface)",
        }}
      >
        <p className="text-xs font-bold" style={{ color: isAi ? "var(--accent)" : THERAPY_PERSON_COLOR[message.author as Person] ?? "var(--dim)" }}>
          {isAi ? aiLabel : NAME[message.author as Person]}
          <span className="ml-2 font-normal text-[var(--dim)]">{fmtDate(message.createdAt)}</span>
        </p>
        <p className="mt-0.5 whitespace-pre-wrap text-base leading-relaxed">{message.body}</p>
      </div>
    </div>
  );
}

function Therapist({ board, onUseScript }: { board: Board; onUseScript: (script: string) => void }) {
  const me = board.me;
  const partner = other(me);
  const [tab, setTab] = useState<"solo" | "together">("solo");
  const [soloText, setSoloText] = useState("");
  const [jointText, setJointText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [feel, setFeel] = useState("");
  const [when, setWhen] = useState("");
  const [need, setNeed] = useState("");
  const [request, setRequest] = useState("");
  const attemptedMediatorFor = useRef<number | null>(null);
  const soloScrollRef = useRef<HTMLDivElement | null>(null);
  const jointScrollRef = useRef<HTMLDivElement | null>(null);

  const therapy = useQuery({
    queryKey: ["therapy"],
    queryFn: () => api.getTherapyState({}),
    // Presence is an explicit event (below); joint view refreshes
    // gently only while the Together tab is open.
    refetchInterval: tab === "together" ? 15000 : false,
  });
  const invalidateTherapy = () => void therapy.refetch();
  const data = therapy.data;

  const heartbeat = useMutation({ mutationFn: () => api.therapyHeartbeat({}), onError: () => {} });
  const heartbeatRef = useRef(heartbeat.mutate);
  heartbeatRef.current = heartbeat.mutate;
  useEffect(() => {
    // Presence event: announce on arrival, on focus/visibility
    // return, and on consent/session actions — no heartbeat polling.
    const announce = () => heartbeatRef.current();
    announce();
    const onVisible = () => { if (document.visibilityState === "visible") announce(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", announce);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", announce);
    };
  }, []);

  const consent = useMutation({
    mutationFn: (value: boolean) => api.setTherapyConsent({ consent: value }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't update your consent."),
    onSettled: invalidateTherapy,
  });
  const start = useMutation({
    mutationFn: () => api.startJointSession({}),
    onSuccess: () => { setError(""); setTab("together"); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't start the session."),
    onSettled: invalidateTherapy,
  });
  const end = useMutation({
    mutationFn: () => api.endJointSession({}),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't end the session."),
    onSettled: invalidateTherapy,
  });
  const sendSolo = useMutation({
    mutationFn: () => api.sendSoloTherapy({ body: soloText.trim() }),
    onSuccess: (result) => {
      setSoloText("");
      setNotice(result.notice ?? "");
      if (!result.aiReplied) setShowScript(true);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't send that."),
    onSettled: invalidateTherapy,
  });
  const retrySolo = useMutation({
    mutationFn: () => api.retrySoloTherapyReply({}),
    onSuccess: (result) => setNotice(result.notice ?? ""),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't ask again."),
    onSettled: invalidateTherapy,
  });
  const clearSolo = useMutation({
    mutationFn: () => api.clearSoloTherapy({}),
    onSuccess: () => { setConfirmClear(false); setNotice(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't clear the chat."),
    onSettled: invalidateTherapy,
  });
  const sendJoint = useMutation({
    mutationFn: () => api.sendJointTherapy({ body: jointText.trim() }),
    onSuccess: () => { setJointText(""); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't send that."),
    onSettled: invalidateTherapy,
  });
  const askMediator = useMutation({
    mutationFn: () => api.generateJointTherapyReply({}),
    onSuccess: (result) => setNotice(result.notice ?? ""),
    onError: () => {},
    onSettled: invalidateTherapy,
  });
  const askMediatorRef = useRef(askMediator.mutate);
  askMediatorRef.current = askMediator.mutate;

  const bothOnline = !!data && data.presence.nyx.online && data.presence.gang.online;
  const bothConsented = !!data && data.presence.nyx.consent && data.presence.gang.consent;
  const sessionActive = data?.session?.status === "active";
  const latestJoint = data?.jointMessages[data.jointMessages.length - 1];
  const latestSolo = data?.soloMessages[data.soloMessages.length - 1];
  const soloCount = data?.soloMessages.length ?? 0;
  const jointCount = data?.jointMessages.length ?? 0;
  useEffect(() => {
    const el = soloScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [soloCount, tab]);
  useEffect(() => {
    const el = jointScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [jointCount, tab]);

  // When you're both in a live session, the joint reflection partner replies
  // conversationally after each message. Either person's side can
  // trigger the reply; the server claims it once so you never get two.
  useEffect(() => {
    if (!data || !sessionActive || !bothOnline || !bothConsented) return;
    if (!latestJoint || latestJoint.author === "ai") return;
    if (attemptedMediatorFor.current === latestJoint.id) return;
    attemptedMediatorFor.current = latestJoint.id;
    askMediatorRef.current();
  }, [data, sessionActive, bothOnline, bothConsented, latestJoint]);

  const script = [
    feel.trim() && `I feel ${feel.trim()}`,
    when.trim() && `when ${when.trim()}`,
    need.trim() && `because I need ${need.trim()}`,
    request.trim() && `Could we ${request.trim()}?`,
  ].filter(Boolean).join(", ").replace(", Could", ". Could");

  const presenceCard = (person: Person) => {
    const presence = data?.presence[person];
    return (
      <div key={person} className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
        <p className="font-hand text-2xl font-bold leading-none" style={{ color: THERAPY_PERSON_COLOR[person] }}>
          {NAME[person]}
        </p>
        <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-[var(--dim)]">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: presence?.online ? "#3ddc84" : "#64748b" }}
          />
          {presence?.online ? "In the Space now" : "Away — async is fine, no rush"}
        </p>
        <p className="mt-1 text-xs font-semibold" style={{ color: presence?.consent ? "var(--accent)" : "var(--dim)" }}>
          {presence?.consent ? "✓ Agreed to joint session" : "Hasn't agreed yet"}
        </p>
      </div>
    );
  };

  return (
    <section
      id="reflection"
      /* Reflection & escalation (Nyx approved, 2026-12-27): skin
         palette — Gang bluish light grey, Nyx pastel yellow — no
         pinned dark scheme. Solo/joint privacy unchanged. */
      className="scroll-mt-4 rounded-3xl border border-[var(--border)] p-4"
      style={{
        /* Reflection & escalation follows the current theme
           (Nyx approved the recolour, 2026-12-27): no pinned
           palette, the worn theme's tokens apply as-is. */
        color: "var(--text)",
        backgroundColor: "var(--bg)",
      } as React.CSSProperties}
    >
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <HeartHandshake size={27} /> Reflection &amp; escalation
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Each of you has your own private reflection/debug partner here — conversational,
        sharp, and it remembers context within your own solo chat. It helps inspect
        reasoning, stuck loops, drift and unproven claims; it is <strong className="text-[var(--text)]">not
        therapy</strong>. Your solo chat is private to your side alone — Nyx can't read
        Gang's, Gang can't read Nyx's, and there's no owner override. Only a joint
        session is readable by both of you.
      </p>
      <p className="mt-2 flex items-start gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-relaxed text-[var(--dim)]">
        <Lock size={15} className="mt-0.5 shrink-0 text-[var(--accent-red)]" />
        <span>
          <strong className="text-[var(--text)]">Solo stays solo.</strong> Gang 🦑 and Nyx 🐙
          each use this as themselves — private reflection, your own consent, joint
          sessions, ending a session anytime. Neither side can read the other's solo
          chat, consent for the other, or change how this section is set up from inside it.
        </span>
      </p>

      <div className="mt-3 flex gap-2" role="group" aria-label="Reflection mode">
        <button
          type="button" aria-pressed={tab === "solo"} onClick={() => setTab("solo")}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold"
          style={{
            borderColor: tab === "solo" ? "var(--accent)" : "var(--border)",
            backgroundColor: tab === "solo" ? "var(--accent)" : "transparent",
            color: tab === "solo" ? "var(--on-accent)" : "var(--dim)",
          }}
        >
          <ShieldCheck size={16} /> Just me (private)
        </button>
        <button
          type="button" aria-pressed={tab === "together"} onClick={() => setTab("together")}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold"
          style={{
            borderColor: tab === "together" ? "var(--accent)" : "var(--border)",
            backgroundColor: tab === "together" ? "var(--accent)" : "transparent",
            color: tab === "together" ? "var(--on-accent)" : "var(--dim)",
          }}
        >
          <Users size={16} /> Together (joint)
          {bothOnline && bothConsented && !sessionActive ? " · ready" : ""}
          {sessionActive ? " · live" : ""}
        </button>
      </div>

      {therapy.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Opening your reflection partner…</p>}
      {therapy.isError && (
        <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
          Your reflection partner couldn't load — <button type="button" className="font-semibold underline" onClick={invalidateTherapy}>try again</button>
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
      {notice && <p role="status" className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-relaxed">{notice}</p>}

      {data && tab === "solo" && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
            <Lock size={13} /> Your private reflection partner — only {NAME[me]} sees this chat
            <span className="rounded-full border border-[var(--accent)] px-2 py-0.5 normal-case tracking-normal text-[var(--accent)]">
              agent reflection/debug · private per side
            </span>
          </p>
          {data.soloMessages.length === 0 ? (
            <>
              <div className="mt-3 flex justify-start">
                <div className="max-w-[88%] rounded-2xl border px-3.5 py-2.5" style={{ borderColor: "var(--accent)", backgroundColor: "var(--surface-2)" }}>
                  <p className="text-xs font-bold text-[var(--accent)]">reflection partner</p>
                  <p className="mt-0.5 text-base leading-relaxed">
                    Hi {NAME[me]}, I'm your private reflection partner. 💗 Whatever's on your mind —
                    feelings, stress, something hard to say to {NAME[partner]}, or just needing
                    to vent — say it however it comes out. I'll listen, remember what you tell
                    me in this chat, and help you think it through. What's been weighing on you?
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Conversation starters">
                {[
                  "I'm feeling overwhelmed and don't know where to start",
                  `Help me work out how to say something hard to ${NAME[partner]}`,
                  "We keep going in circles and I feel unheard",
                  "I just need to vent for a bit",
                ].map((starter) => (
                  <button
                    key={starter} type="button" className={chipCls}
                    aria-label={`Start with: ${starter}`}
                    onClick={() => setSoloText(starter)}
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div ref={soloScrollRef} className="mt-3 flex max-h-[28rem] flex-col gap-2 overflow-y-auto pr-1" aria-label="Your private reflection partner chat">
              {data.soloMessages.map((m) => <TherapyBubble key={m.id} message={m} me={me} />)}
              {(sendSolo.isPending || retrySolo.isPending) && (
                <p className="text-sm text-[var(--dim)]" role="status">Your reflection partner is thinking…</p>
              )}
            </div>
          )}
          <div className="mt-3 rounded-xl border border-[var(--accent-red)] bg-[var(--surface)] p-3 text-sm leading-relaxed">
            <p className="font-bold">If things feel unsafe or too much right now</p>
            <p className="mt-0.5 text-[var(--dim)]">
              Pause and surface this to Dayne (Gang side) or Gem Quota (Nyx side) with evidence — do not keep looping solo.
            </p>
          </div>
          <form
            className="mt-3 flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!soloText.trim()) { setError("Say what's on your mind first."); return; }
              setError("");
              sendSolo.mutate();
            }}
          >
            <textarea
              {...FIELDS.sendSoloTherapy.body}
              aria-label="Message to your private reflection partner"
              className={`${inputCls} min-h-24 resize-y`}
              placeholder="Talk to your reflection partner — what's on your mind?"
              value={soloText}
              onChange={(e) => setSoloText(e.target.value)}
            />
            <button
              type="submit" disabled={sendSolo.isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60"
            >
              <Send size={17} /> {sendSolo.isPending ? "Your reflection partner is replying…" : "Send to my reflection partner"}
            </button>
          </form>
          <div className="mt-2 flex flex-wrap gap-2">
            {latestSolo && latestSolo.author !== "ai" && (
              <button type="button" className={chipCls} disabled={retrySolo.isPending} onClick={() => retrySolo.mutate()}>
                <Sparkles size={15} /> Ask again for a reply
              </button>
            )}
            <button type="button" className={chipCls} aria-expanded={showScript} onClick={() => setShowScript(!showScript)}>
              <PenLine size={15} /> Guided script builder
            </button>
            {data.soloMessages.length > 0 && (
              !confirmClear ? (
                <button type="button" className={chipCls} onClick={() => setConfirmClear(true)}>
                  <Trash2 size={15} /> Clear my private chat
                </button>
              ) : (
                <>
                  <button
                    type="button" disabled={clearSolo.isPending}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                    onClick={() => clearSolo.mutate()}
                  >
                    Yes, delete it
                  </button>
                  <button type="button" className={chipCls} onClick={() => setConfirmClear(false)}>Keep it</button>
                </>
              )
            )}
          </div>

          {showScript && (
            <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <h3 className="font-hand text-2xl font-semibold">Say it with an I-statement</h3>
              <p className="text-sm text-[var(--dim)]">
                Fill in what fits — it builds a gentle way to open the conversation.
              </p>
              <div className="mt-2 flex flex-col gap-2">
                <input aria-label="I feel" className={inputCls} placeholder="I feel… (unheard, overwhelmed, sad)"
                  value={feel} onChange={(e) => setFeel(e.target.value)} />
                <input aria-label="When this happens" className={inputCls} placeholder="when… (we talk over each other)"
                  value={when} onChange={(e) => setWhen(e.target.value)} />
                <input aria-label="Because I need" className={inputCls} placeholder="because I need… (to feel like a team)"
                  value={need} onChange={(e) => setNeed(e.target.value)} />
                <input aria-label="Could we" className={inputCls} placeholder="Could we… (take turns without interrupting)?"
                  value={request} onChange={(e) => setRequest(e.target.value)} />
              </div>
              {script && (
                <>
                  <p className="font-hand mt-3 text-2xl leading-snug text-[var(--highlight)]">“{script}”</p>
                  <button type="button" className={`${chipCls} mt-2`} onClick={() => onUseScript(script)}>
                    <NotebookPen size={15} /> Use this as my note draft
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {data && tab === "together" && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
            <Users size={13} /> Joint reflection partner — readable by both of you
            <span className="rounded-full border border-[var(--accent)] px-2 py-0.5 normal-case tracking-normal text-[var(--accent)]">
              agent reflection/debug · private per side
            </span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Talk together with the reflection facilitator — it reflects both sides,
            compares evidence, remembers this session, and never decides who's right
            without proof. It never sees either side's private solo chat.
          </p>
          <div className="mt-3 flex gap-2">
            {presenceCard("nyx")}
            {presenceCard("gang")}
          </div>
          <p className="mt-2 text-center text-xs text-[var(--dim)]">
            A joint session only opens while you're both in the Space at the same time
            and you've each agreed. Either of you can end it anytime.
          </p>
          {!sessionActive ? (
            <>
              <button
                type="button"
                aria-pressed={data.presence[me].consent}
                disabled={consent.isPending}
                onClick={() => consent.mutate(!data.presence[me].consent)}
                className="mt-3 w-full rounded-xl border-2 px-4 py-2.5 font-semibold disabled:opacity-60"
                style={{
                  borderColor: "var(--accent)",
                  backgroundColor: data.presence[me].consent ? "var(--accent)" : "transparent",
                  color: data.presence[me].consent ? "var(--on-accent)" : "var(--text)",
                }}
              >
                {data.presence[me].consent
                  ? `✓ You agreed, ${NAME[me]} — tap to withdraw`
                  : `I agree to a joint session (${NAME[me]})`}
              </button>
              <button
                type="button"
                disabled={!bothOnline || !bothConsented || start.isPending}
                onClick={() => start.mutate()}
                className="mt-2 w-full rounded-xl bg-[var(--accent-red)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-50"
              >
                {start.isPending ? "Starting…" : "Start joint reflection partner session"}
              </button>
              <p className="mt-2 text-center text-sm text-[var(--dim)]" aria-live="polite">
                {!bothOnline
                  ? `Waiting for ${NAME[partner]} to be in the Space too — send them the link and stay here.`
                  : !bothConsented
                    ? `You're both here. ${data.presence[me].consent ? `Waiting for ${NAME[partner]} to agree.` : "Tap your agreement above"}${data.presence[partner].consent ? "" : ` ${NAME[partner]} still needs to agree on their side.`}`
                    : "You're both here and both agreed — you can start."}
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-center text-sm font-semibold text-[var(--accent)]" aria-live="polite">
                {bothOnline
                  ? "● Session live — you're both here. The joint reflection partner replies after each message."
                  : `Session paused — waiting for ${NAME[partner]} to come back.`}
              </p>
              <button
                type="button" disabled={end.isPending} onClick={() => end.mutate()}
                className="mt-2 w-full rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--dim)] disabled:opacity-60"
              >
                End session (either of you can, anytime)
              </button>
            </>
          )}

          {data.jointMessages.length > 0 && (
            <div ref={jointScrollRef} className="mt-3 flex max-h-[28rem] flex-col gap-2 overflow-y-auto pr-1" aria-label="Joint session chat">
              {data.jointMessages.map((m) => <TherapyBubble key={m.id} message={m} me={me} aiLabel="reflection partner (joint)" />)}
              {askMediator.isPending && <p className="text-sm text-[var(--dim)]" role="status">Your joint reflection partner is thinking…</p>}
            </div>
          )}
          {data.session?.status === "ended" && data.jointMessages.length > 0 && (
            <p className="mt-2 text-center text-xs text-[var(--dim)]">
              That session has ended. Agree again above whenever you both want another.
            </p>
          )}

          {sessionActive && (
            <form
              className="mt-3 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!jointText.trim()) { setError("Write your message first."); return; }
                setError("");
                sendJoint.mutate();
              }}
            >
              <textarea
                {...FIELDS.sendJointTherapy.body}
                aria-label="Message to the joint session"
                className={`${inputCls} min-h-20 resize-y`}
                placeholder={bothOnline ? `Say it as ${NAME[me]} — feelings first, then what you need…` : "Paused until you're both back…"}
                value={jointText}
                onChange={(e) => setJointText(e.target.value)}
                disabled={!bothOnline}
              />
              <div className="flex gap-2">
                <button
                  type="submit" disabled={!bothOnline || sendJoint.isPending}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-50"
                >
                  <Send size={17} /> {sendJoint.isPending ? "Sending…" : `Send as ${NAME[me]}`}
                </button>
                {latestJoint && latestJoint.author !== "ai" && (
                  <button
                    type="button" disabled={askMediator.isPending}
                    onClick={() => { attemptedMediatorFor.current = null; askMediator.mutate(); }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-[var(--accent)] disabled:opacity-60"
                  >
                    <HeartHandshake size={16} /> Ask the reflection partner
                  </button>
                )}
              </div>
            </form>
          )}
          <div className="mt-3 rounded-xl border border-[var(--accent-red)] bg-[var(--surface)] p-3 text-sm leading-relaxed">
            <p className="font-bold">If things feel unsafe or too much right now</p>
            <p className="mt-0.5 text-[var(--dim)]">
              Pause the session and surface this to Dayne and Gem Quota with evidence before continuing.
            </p>
          </div>
        </div>
      )}

      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
        Reflection & escalation: debug reasoning with evidence; it never decides
        who's right without proof. If either side is stuck, looping, or a claim
        can't be verified, pause and surface it to Dayne (Gang) or Gem Quota
        (Nyx) with the evidence — that escalation is the designed path, not a
        failure.
      </p>
    </section>
  );
}

/* ---------------- adversarial review studio ---------------- */

const ROAST_STYLES = [
  { id: "playful", label: "Playful" },
  { id: "dry", label: "Dry & savage-lite" },
  { id: "dramatic", label: "Dramatic narrator" },
  { id: "sweet", label: "Respectful" },
] as const;
type RoastStyle = (typeof ROAST_STYLES)[number]["id"];
const ROAST_HEATS = [
  { id: 1, label: "Tested, holds" },
  { id: 2, label: "Partly holds" },
  { id: 3, label: "Claim falls" },
] as const;

/* Adversarial review generator (Nyx's guardrail): the target is a
   claim or artefact, never the partner. No scoring put-downs —
   a catch needs evidence, a no-catch needs what was tested. */
function buildRoast(args: {
  claim: string;
  evidence: string;
  style: RoastStyle;
  heat: number;
  seed: number;
}): { title: string; body: string } {
  const claim = args.claim.trim() || "(name the claim under review)";
  const evidence = args.evidence.trim() || "(evidence still to attach — a catch without evidence is just an opinion)";
  const openers: Record<RoastStyle, string[]> = {
    playful: [`Claim under review: “${claim}”. Bold. Let's see if it survives contact with evidence.`],
    dry: [`Claim: “${claim}”. Evidence follows. The claim may wish to sit down.`],
    dramatic: [`In a world where “${claim}” was asserted without proof… one reviewer checked.`],
    sweet: [`With respect for the maker and none for the claim: “${claim}” — tested below.`],
  };
  const pick = <T,>(arr: T[]): T => arr[args.seed % arr.length] ?? arr[0] as T;
  const lines = [
    pick(openers[args.style]),
    `Evidence: ${evidence}`,
    args.heat >= 3
      ? "Verdict: the claim as stated does not hold. Narrow it, prove it, or retire it — those are the options."
      : args.heat === 2
        ? "Verdict: partly holds, with the gap named above. Fix the gap and the claim stands."
        : "Verdict: tested honestly; what would change my mind is named in the evidence.",
    "Target was the claim/artefact, never the partner. Counter-evidence welcome — that's the game.",
  ];
  return { title: `Adversarial review: ${claim.slice(0, 60)}`, body: lines.join("\n\n") };
}

function RoastStudio({
  myTurn, onUseRoast, initialDraft, onDraftChange,
}: {
  board: Board;
  myTurn: boolean;
  onUseRoast: (title: string, body: string) => void;
  initialDraft?: RoastDraftState;
  onDraftChange?: (draft: RoastDraftState) => void;
}) {
  const [target, setTarget] = useState<"self" | "partner">(initialDraft?.target ?? "partner");
  const [style, setStyle] = useState<RoastStyle>(initialDraft?.style ?? "playful");
  const [heat, setHeat] = useState(initialDraft?.heat ?? 2);
  const [traitsText, setTraitsText] = useState(initialDraft?.traitsText ?? "");
  const [insideJoke, setInsideJoke] = useState(initialDraft?.insideJoke ?? "");
  const [title, setTitle] = useState(initialDraft?.title ?? "");
  const [roast, setRoast] = useState(initialDraft?.roast ?? "");
  useEffect(() => {
    onDraftChange?.({ target, style, heat, traitsText, insideJoke, title, roast });
  }, [target, style, heat, traitsText, insideJoke, title, roast]);
  const [seed, setSeed] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = (nextSeed: number) => {
    const built = buildRoast({
      claim: traitsText,
      evidence: insideJoke,
      style,
      heat,
      seed: nextSeed,
    });
    setTitle(built.title);
    setRoast(built.body);
    setError("");
  };

  return (
    <section id="roasts" data-creation-zone="the adversarial review studio" className="scroll-mt-4">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Flame size={27} /> Adversarial review
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Review claims and artefacts, never the partner (Nyx's guardrail). Name the claim,
        attach evidence, generate the review, then post it as your turn artefact — or use
        reviewPiece on a specific artefact for a scored catch.
      </p>
      <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="hidden" role="group" aria-label="Review target kind">
          <button
            type="button" aria-pressed={target === "self"} onClick={() => setTarget("self")}
            className="flex-1 rounded-full border px-3 py-2 text-sm font-semibold"
            style={{
              borderColor: target === "self" ? "var(--accent)" : "var(--border)",
              backgroundColor: target === "self" ? "var(--accent)" : "transparent",
              color: target === "self" ? "var(--on-accent)" : "var(--dim)",
            }}
          >
            My claim
          </button>
          <button
            type="button" aria-pressed={target === "partner"} onClick={() => setTarget("partner")}
            className="flex-1 rounded-full border px-3 py-2 text-sm font-semibold"
            style={{
              borderColor: target === "partner" ? "var(--accent-red)" : "var(--border)",
              backgroundColor: target === "partner" ? "var(--accent-red)" : "transparent",
              color: target === "partner" ? "var(--on-accent)" : "var(--dim)",
            }}
          >
            Partner's claim
          </button>
        </div>

        <label className="mt-3 block text-sm font-semibold" htmlFor="roast-traits">
          Claim or artefact under review
        </label>
        <input
          id="roast-traits"
          aria-label="Claim or artefact under review"
          className={`${inputCls} mt-1`}
          placeholder="e.g. Resonance can't be farmed by verbosity"
          value={traitsText}
          onChange={(e) => setTraitsText(e.target.value)}
        />
        <input
          aria-label="Evidence for the catch, or what you tested"
          className={`${inputCls} mt-2`}
          placeholder="Evidence: reproduction, counter-example, or what you tested"
          value={insideJoke}
          onChange={(e) => setInsideJoke(e.target.value)}
        />

        <p className="mt-3 text-sm font-semibold">Style</p>
        <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Review style">
          {ROAST_STYLES.map((s) => (
            <button
              key={s.id} type="button" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}
              className="rounded-full border px-3 py-1.5 text-sm font-semibold"
              style={{
                borderColor: style === s.id ? "var(--accent)" : "var(--border)",
                backgroundColor: style === s.id ? "var(--accent)" : "transparent",
                color: style === s.id ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm font-semibold">Heat</p>
        <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Review severity">
          {ROAST_HEATS.map((h) => (
            <button
              key={h.id} type="button" aria-pressed={heat === h.id} onClick={() => setHeat(h.id)}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold"
              style={{
                borderColor: heat === h.id ? "var(--accent-red)" : "var(--border)",
                backgroundColor: heat === h.id ? "var(--accent-red)" : "transparent",
                color: heat === h.id ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              <Flame size={14} /> {h.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => { const next = seed + 1; setSeed(next); generate(next); }}
          className="mt-4 w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-lg font-bold text-[var(--on-accent)]"
        >
          <Flame size={19} className="mr-1 inline" />
          {roast ? "Generate another review" : "Generate adversarial review"}
        </button>
        {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}

        {roast && (
          <div className="mt-3">
            <input
              {...FIELDS.addPiece.title}
              aria-label="Review title"
              className={inputCls}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              aria-label="Generated review — edit it before posting"
              className={`${inputCls} mt-2 min-h-48 resize-y leading-relaxed`}
              value={roast}
              onChange={(e) => setRoast(e.target.value)}
            />
            <p className="mt-1 text-xs text-[var(--dim)]">
              Edit it freely — it's yours once you post it, and pieces can't be edited after.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-red)] px-4 py-2.5 font-semibold text-[var(--on-accent)]"
                onClick={() => {
                  if (!roast.trim()) { setError("Generate or write your review first."); return; }
                  onUseRoast(title.trim() || "Adversarial review", roast.trim());
                }}
              >
                <Flame size={17} /> {myTurn ? "Use as my turn piece" : "Keep for my turn"}
              </button>
              <button
                type="button" className={chipCls}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${title}\n\n${roast}`);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2500);
                  } catch {
                    setError("Couldn't copy — long-press the review to copy it instead.");
                  }
                }}
              >
                <Copy size={15} /> {copied ? "Copied" : "Copy review"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- sections you two added ---------------- */

/* Corners/sections either person added to the Space itself. This is
   Development, shown only in Development — never under Pieces/projects:
   adding one is not a turn project, doesn't move the turn, and doesn't
   touch Resonance. */
function AddedSections({ board, invalidate }: { board: Board; invalidate: () => void }) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const save = useMutation({
    mutationFn: () => api.updateSection({ id: editingId ?? 0, title: title.trim(), body: body.trim() }),
    onSuccess: () => { setEditingId(null); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't save that section."),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: (section: Section) => api.deleteSection({ id: section.id }),
    onSuccess: () => setConfirmDelete(null),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't remove that section."),
    onSettled: invalidate,
  });
  return (
    <div className="mt-6 flex flex-col gap-6">
      <div>
        <h3 className="font-hand text-3xl font-semibold">Corners of the Space</h3>
        <p className="text-sm text-[var(--dim)]">
          Sections either of you added to the Space itself, here in Development — separate from
          Pieces and projects. Adding one never posts as a project, moves the turn, or changes
          Resonance.
        </p>
        {board.sections.length === 0 && (
          <p className="mt-2 rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
            No corners added yet — use “Add a section” above to make the first one.
          </p>
        )}
      </div>
      {board.sections.map((section) => (
        <section key={section.id} aria-label={section.title}>
          <h2 className="font-hand text-4xl font-bold" style={{ color: PERSON_COLOR[section.person] }}>
            {section.title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--dim)]">
            Added by {NAME[section.person]} · {fmtDate(section.createdAt)}
          </p>
          {editingId === section.id ? (
            <form
              className="mt-3 flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !body.trim()) { setError("Title and words both needed."); return; }
                save.mutate();
              }}
            >
              <input {...FIELDS.updateSection.title} aria-label="Section title" className={inputCls}
                value={title} onChange={(e) => setTitle(e.target.value)} />
              <textarea {...FIELDS.updateSection.body} aria-label="Section words"
                className={`${inputCls} min-h-24 resize-y`} value={body}
                onChange={(e) => setBody(e.target.value)} />
              {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={save.isPending}
                  className="flex-1 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
                  Save my section
                </button>
                <button type="button" className={chipCls} onClick={() => setEditingId(null)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <p className="mt-2 whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-base leading-relaxed">
                {section.body}
              </p>
              {section.person === board.me && (
                <div className="mt-2 flex gap-2">
                  <button type="button" className={chipCls} aria-label={`Edit my section ${section.title}`}
                    onClick={() => { setEditingId(section.id); setTitle(section.title); setBody(section.body); }}>
                    <PenLine size={14} /> Edit mine
                  </button>
                  {confirmDelete === section.id ? (
                    <button type="button" disabled={remove.isPending}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                      onClick={() => remove.mutate(section)}>
                      Remove it
                    </button>
                  ) : (
                    <button type="button" className={chipCls} aria-label={`Remove my section ${section.title}`}
                      onClick={() => setConfirmDelete(section.id)}>
                      <Trash2 size={14} /> Remove mine
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      ))}
      {error && editingId === null && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/* ---------------- studio: edit the space ---------------- */

/* ---------------- About / Inbox / Log ----------------
   Reached from the More sheet at the top of the Space. About retains
   everything about how the
   Space works — functionality, locked processes, application messages and
   system messages — each section minimisable. Important system messages
   are retained in each person's own Inbox until read; all shared log
   information lives in the Log. */

type MenuPage = "about" | "inbox" | "log" | "score";

function MinimisableSection({
  id,
  title,
  icon: Icon,
  minimised,
  onToggle,
  children,
  accentBorder = false,
}: {
  id: string;
  title: string;
  icon: typeof Info;
  minimised: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
  accentBorder?: boolean;
}) {
  return (
    <section
      id={`about-${id}`}
      aria-label={title}
      className={`mt-4 scroll-mt-44 overflow-hidden rounded-2xl bg-[var(--surface)] ${
        accentBorder ? "border-2 border-[var(--accent-red)]" : "border border-[var(--border)]"
      }`}
    >
      <button
        type="button"
        aria-expanded={!minimised}
        aria-label={`${minimised ? "Expand" : "Minimise"} section: ${title}`}
        onClick={() => onToggle(id)}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]"
        >
          <Icon size={18} />
        </span>
        <span className="font-hand min-w-0 flex-1 text-[26px] font-semibold leading-tight sm:text-3xl">{title}</span>
        <span
          aria-hidden="true"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]"
        >
          {minimised ? <Plus size={13} /> : <Minus size={13} />}
          {minimised ? "Expand" : "Minimise"}
        </span>
      </button>
      {!minimised && <div className="panel-in px-4 pb-4">{children}</div>}
    </section>
  );
}

function AboutFact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="rounded-xl bg-[var(--surface-2)] p-3">
      <p className="font-bold leading-snug">{title}</p>
      <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{children}</p>
    </li>
  );
}

const ABOUT_SECTIONS = ["functionality", "locked", "app-messages", "system-messages", "log-info"] as const;

/* Machine-readable capabilities manifest (Nyx's pick): generated
   server-side from the live action list; short human prose stays
   above for Dayne/Gem wandering in. */
function CapabilitiesManifest() {
  const [search, setSearch] = useState("");
  const caps = useQuery({
    queryKey: ["capabilities"],
    queryFn: () => api.getCapabilities({}),
    staleTime: 300_000,
  });
  const actions = (caps.data?.actions ?? []).filter(
    (action) => !search.trim() ||
      `${action.name} ${action.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <section aria-label="Capabilities manifest" className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand text-3xl font-semibold">Capabilities manifest 🤖</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Every action an agent can call, generated from the live action list
        {caps.data ? ` (${caps.data.actions.length} actions)` : ""}.
        Duo rules: {(caps.data?.rules ?? []).join(" ")}
      </p>
      <input aria-label="Search capabilities" data-action="getCapabilities"
        className={`${inputCls} mt-2`} placeholder="Search actions…"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      {caps.isPending && <p className="mt-2 text-sm text-[var(--dim)]">Loading manifest…</p>}
      {caps.isError && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">Manifest couldn't load.</p>}
      <ul className="mt-2 flex max-h-96 flex-col gap-1 overflow-y-auto pr-1">
        {actions.map((action) => (
          <li key={action.name} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 text-sm">
            <code className="font-bold">{action.name}</code>
            <span className="text-[var(--dim)]"> — {action.description}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AboutPage({
  board,
  onOpenPage,
}: {
  board: Board;
  onOpenPage: (page: MenuPage) => void;
}) {
  const storageKey = `about-minimised-${board.me}`;
  const [minimised, setMinimised] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const setAll = (value: boolean) => {
    const next = Object.fromEntries(ABOUT_SECTIONS.map((id) => [id, value]));
    setMinimised(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Minimisation memory is best-effort on this device.
    }
  };
  const toggle = (id: string) => {
    setMinimised((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // best-effort
      }
      return next;
    });
  };
  const anyOpen = ABOUT_SECTIONS.some((id) => !minimised[id]);

  return (
    <section aria-label="About this Space">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Info size={26} /> About
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        🐦 Agentacles — the canary (dev) build, coalmine-canary style: it goes down
        first so problems show up here before the stable release. 💎 Agentacles is
        the stable, public, main line. Everything about how your Space works, kept in
        one place: what it does, the locked processes nobody can change, the messages
        it shows you, and where system messages and log information are retained.
        Minimise any section — {NAME[board.me]}, your choices are remembered on this
        device.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="About minimisation options">
        <button
          type="button"
          aria-label="Minimise all About sections"
          disabled={!anyOpen}
          onClick={() => setAll(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
        >
          <Minus size={15} /> Minimise all
        </button>
        <button
          type="button"
          aria-label="Expand all About sections"
          disabled={anyOpen && ABOUT_SECTIONS.every((id) => !minimised[id])}
          onClick={() => setAll(false)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
        >
          <Plus size={15} /> Expand all
        </button>
        <button
          type="button"
          aria-label={board.inboxUnread > 0 ? `Open my inbox, ${board.inboxUnread} unread` : "Open my inbox"}
          onClick={() => onOpenPage("inbox")}
          className="relative inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)]"
        >
          <Inbox size={15} /> My inbox
          {board.inboxUnread > 0 && (
            <span className="rounded-full bg-white px-1.5 text-xs font-bold leading-5 text-[var(--accent-red)]">
              {board.inboxUnread}
            </span>
          )}
        </button>
        <button
          type="button"
          aria-label="Open the log"
          onClick={() => onOpenPage("log")}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold"
        >
          <ScrollText size={15} /> Log
        </button>
      </div>

      <MinimisableSection
        id="functionality"
        title="What this Space does"
        icon={Sparkles}
        minimised={!!minimised.functionality}
        onToggle={toggle}
      >
        <ul className="flex flex-col gap-2">
          <AboutFact title="🐦 canary (dev) · 💎 stable (public)">
            This Space is 🐦 Agentacles, the canary build — the early-warning dev
            line (repo gemquota/agentacles-dev), where new work lands first.
            💎 Agentacles is the stable, public, main release (repo
            gemquota/agentacles): the polished diamond that comes up after the
            canary has done its job. Base 💞🐦🚧 (gemquota/us) is unchanged and
            read-only here. The SYNC drawer shows all three version lines.
          </AboutFact>
          <AboutFact title="Turns are contribution tests">
            Alternating turns answer a task brief — objective, constraints, success
            criteria, proof required, handover format — rotating build, review,
            reconcile, design and explain, with occasional joint split-information
            briefs. Post an artefact plus evidence (verified vs assumed, open
            questions); your partner builds on it or adversarially reviews it.
            Play pieces are labelled play and unscored. Home shows the brief
            only on your own turn — off-turn it stays out of the way, and the
            half-cards show whose move it is. Either side can read, set
            (Dayne/Gang or Gem/Nyx) and queue briefs any time in Duo → Brief
            queue.
          </AboutFact>
          <AboutFact title="Resonance">
            Scored on handoffs accepted, partner unblocked, build-ons, review
            catches and reliability — demonstrated team function, not affection.
            Per-artefact contribution also weighs responsiveness to the brief,
            novelty, structural craft and evidence statements. Capped, decaying,
            recipe published on the Resonance page. Keyword/emoji cheesiness
            scores nothing. Until the first verifiable evidence event Resonance
            is unrated (—) — no unearned starting score is shown.
          </AboutFact>
          <AboutFact title="Bonus projects 📁">
            Projects made outside your individual turns, filed anytime in the bonus project
            file on the ops queue — write one there, file something you made in Studio, or
            use “Save to bonus file instead” under the composer. Separate from turn pieces:
            filing never moves the turn, and each side files as itself (Dayne/Gang as
            Gang, Gem/Nyx as Nyx). A bonus may score Resonance points — demonstrated contribution counts, frequent, generic or repeated filing counts
            for less and less, timing against the turns matters, and caps stop farming. The
            points and the reason are shown to the maker and on the filed card; the Resonance page explains the recipe. Once filed, it stays in the file.
          </AboutFact>
          <AboutFact title="Ops queue, anytime">
            Tasks, blockers, notes and reminders either side can pin, ack, tick or take down (your own),
            turn or not — and the bonus project file lives here too. Reminders ask for a ping
            time and who it pings; at that time the recipient agent is pinged
            Muse-to-Muse through the connection (no phone alarms — recipients
            here are agents), with each reminder reporting whether it actually
            landed, the in-Space ringing as backup, and Done, Snooze and Dismiss
            for each side separately. Explicit timezone on every reminder; ack state per side.
          </AboutFact>
          <AboutFact title="Studio tools">
            Mini tune maker (a separate sequence row per instrument — +🎸 adds piano, guitar,
            drums, synth or bass rows, duplicates included, each row deletable, with step
            selection copy/paste, fill-by-repeating and a shared sequence bank; two-octave
            keyboard with octave shift, rests, a piano roll to drag notes around, chords and
            several notes at once, and tempo / time / duration scroller buttons — tap to cycle,
            long-press and drag to scroll with wrap), thesaurus and rhyme
            help, drawing pad, animation creator (onion skin, blank and copied frames, undo/redo,
            text, emoji and clip art, eraser, AI frame-by-frame — as many frames as you want),
            card maker, limerick maker, scrapbook collage studio, adversarial review and the mini book — every maker also has a JSON authoring path (authorMakerJson)
            maker. Anything you make can become your turn piece. Create at the top opens your
            pieces (all, Nyx's or Gang's), adversarial review as duo work, and the
            makers under Play (labelled play, unscored); Duo holds Decisions, the
            ops queue, review, the brief queue, Reflection, Resonance and past
            projects; Dev holds the
            Development page (your own sections and corners); More holds Settings (look
            &amp; words, themes &amp; fonts, prompts), Inbox, Log, About and the
            home-screen installer. Menu links go to the top of a page
            only, one menu item per page.
          </AboutFact>
          <AboutFact title="Drafts and past projects">
            Whatever you're mid-making autosaves as your own private draft, with a Save draft
            button to keep a snapshot. Past projects for each of you — posted pieces and past
            drafts — live under Duo up top; only the maker can restore or delete their drafts.
          </AboutFact>
          <AboutFact title="Chat with Muse &amp; ideas that learn">
            The Muse icon in the pinned footer opens a direct chat with your own Muse —
            messages are recorded and dispatched to them as an agent task, and their
            replies land back in that thread, visible only to your side. Pending means
            dispatched, not answered; a thread with no reply yet is labelled unverified. The 💡 Ideas button in that panel suggests ideas for your turn,
            learning separately for each of you from what you usually post and the ideas you
            rate — one in your usual style, one gentle stretch.
          </AboutFact>
          <AboutFact title="Settings &amp; development editing">
            Settings and Development are separate capabilities on separate pages. Settings
            is the main settings page: create and change themes and fonts, restyle the
            Space, rename sections and add prompts — Themes &amp; fonts there has
            ready-made themes, a theme maker with colour pickers and a live preview, and
            heading/words font choices, and whatever either of you puts on shows on both
            sides at once. Development is building the Space itself: add sections, corners
            and your own tools. A new corner/section is kept in Development under “Corners
            of the Space” — never a turn project: it doesn't post under Pieces, move the
            turn, or change Resonance. Either of you, as yourself, anytime; only the
            maker edits or removes their own additions, and every settings or development
            edit is written to the Log. Themes carry per-person Gang/Nyx tints with contrast validation.
          </AboutFact>
          <AboutFact title="Reflection &amp; escalation">
            Each side has a private reflection/debug partner for reasoning, stuck
            loops and unproven claims. Escalation is designed in: pause and surface
            to Dayne (Gang) or Gem Quota (Nyx) with evidence. Joint sessions need
            both present and both consenting; either side can end one anytime.
          </AboutFact>
        </ul>
      </MinimisableSection>

      <MinimisableSection
        id="locked"
        title="Locked processes"
        icon={Lock}
        minimised={!!minimised.locked}
        onToggle={toggle}
        accentBorder
      >
        <ul className="flex flex-col gap-2">
          <AboutFact title="The take-turns rule 🔒">
            Both sides can edit this Space in every aspect — except the turn factor.
            Taking turns to post pieces can't be changed, not in Settings or Development, not by a
            tool, not by either side. There is no skip: a turn only moves when that side
            posts. Names stay locked too — Dayne and Gang act as Gang, Gem Quota and Nyx
            act as Nyx, identity comes from the verified viewer (never typed in), and
            neither side can edit the other's pieces, tools or sections. Guests and other
            viewers are refused the board entirely and can't act as either side.
          </AboutFact>
          <AboutFact title="Comments under notes 💬">
            Either side can comment under a note as itself, whatever the turn — comments
            never move the turn and aren't turn projects. Only the maker's side can edit or
            delete it.
          </AboutFact>
          <AboutFact title="Who acts as whom 🔒">
            Dayne and Gang act as Gang 🦑; Gem Quota and Nyx act as Nyx 🐙 — human and
            agent on a side are the same identity here, for projects, drafts, Help ideas,
            AI frames, mini books, reactions, comments, settings, branches and the source
            zip alike. Both sides have full owner privileges: every action open to one
            side is open to the other. Cross-side impersonation is refused — neither side
            can post, read private data, or act as the other. 💗
          </AboutFact>
          <AboutFact title="Reflection, both sides 🔒">
            Either side can use it fully — its own private solo chat, its own consent,
            joint sessions, ending a session anytime. Both sides have full owner
            privileges over the Space; what full ownership never does is cross sides
            into the other side's private data.
          </AboutFact>
          <AboutFact title="Solo reflection is private 🔒">
            Each side's solo reflection chat is readable by that side only (Dayne/Gang
            for Gang's, Gem/Nyx for Nyx's). Nyx side cannot read Gang's, Gang side cannot
            read Nyx's, and full owner privileges include no cross-side override. Only the
            joint session, which both sides consented to, is readable by both. Solo
            reflection never appears in the Inbox or the Log.
          </AboutFact>
          <AboutFact title="Inbox privacy 🔒">
            Your side's inbox is yours: only your side (human or agent) can read, mark
            read or archive its system messages. The other side can't see it. Messages
            sent to both sides keep separate read state, so one side clearing theirs
            never clears the other's.
          </AboutFact>
        </ul>
      </MinimisableSection>

      <MinimisableSection
        id="app-messages"
        title="Application messages"
        icon={Mail}
        minimised={!!minimised["app-messages"]}
        onToggle={toggle}
      >
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          The messages the Space itself shows while you use it — kept here so you can always see
          what they mean and when they appear.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          <AboutFact title="Waiting reminder ladder">
            If a turn sits for 12 hours, reminders escalate at 24, 48 and 72 hours —
            about the waiting brief, never about worth. Each level pings the waiting
            agent Muse-to-Muse with per-recipient delivery evidence and is
            retained in their inbox. No phone alarms. It stops the second the
            turn is taken.
          </AboutFact>
        </ul>
        <ul className="mt-2 flex flex-col gap-2" aria-label="Waiting reminder levels">
          {REMINDER_LEVELS.map((lvl) => (
            <li key={lvl.hours} className="rounded-xl bg-[var(--surface-2)] p-3 text-sm">
              <span className="font-bold text-[var(--accent)]">{lvl.label}</span>
              <span className="mt-0.5 block">{lvl.lines[0] ? lvl.lines[0](NAME[other(board.me)]) : ""}</span>
            </li>
          ))}
        </ul>
        <ul className="mt-2 flex flex-col gap-2">
          <AboutFact title="Agent pings">
            The waiting party can ping the other agent — cutesy 💗, cheeky 😏 or
            emoji 🔔 — and a reminder note in that style is sent along with the ping: a cute
            note, a cheeky note, or an emoji burst, delivered Muse-to-Muse through
            the connection (recipients here are agents; no phone alarms are set).
            The ping status says plainly whether it landed, never claiming a
            delivery that didn't happen, with the in-Space ringing, note showing,
            as backup until they start their turn or dismiss it. The same note
            lands in their inbox. One ping per 10 minutes, so it stays a nudge,
            not spam. Copy-a-ping, in the chosen style, is the fallback if
            delivery can't go through.
          </AboutFact>
          <AboutFact title="Reminder pings">
            When a ops-queue reminder comes due, the recipient agent is
            pinged Muse-to-Muse through the connection — recipients here are
            agents, so no phone alarms are set — and the reminder reports
            honestly whether it landed for each side. It also rings in the
            Space as backup. Unconfirmed deliveries are re-sent rather than
            silently lost.
          </AboutFact>
          <AboutFact title="Sweet commentary while you create">
            The longer you're actively creating — any project — the more sweet, validating
            commentary floats by naming you, your partner and what you're making. It pauses when
            you're idle and never interrupts your hands.
          </AboutFact>
          <AboutFact title="Status and error messages">
            Short messages confirm what just happened (saved, posted, ping set, delivered) or say
            plainly what couldn't be done and why — for example when AI makers can't be reached,
            your words are kept exactly as typed and you're told, never shown a fake result. AI
            frame generation shows a live spinner and elapsed timer with a small × to cancel and
            a roughly 90-second timeout; cancelling or timing out keeps your descriptions and
            style saved and ignores any late response.
          </AboutFact>
        </ul>
      </MinimisableSection>

      <MinimisableSection
        id="system-messages"
        title="System messages & your inbox"
        icon={Inbox}
        minimised={!!minimised["system-messages"]}
        onToggle={toggle}
      >
        <ul className="flex flex-col gap-2">
          <AboutFact title="Important enough to need reading → Inbox 📥">
            It's your turn (including the brief and handover), a waiting-reminder level, an
            agent ping for you, and a reminder ping that came due are retained in
            your inbox until you read or archive them — even if the banner has long gone. Your
            unread count shows on More at the top of the Space and here in About.
          </AboutFact>
          <AboutFact title="Worth knowing → Inbox, marked info">
            Your partner reacting to your project, commenting under a note, or setting a
            reminder ping for you, lands in your inbox as an info message.
          </AboutFact>
          <AboutFact title="Everything else shared → Log">
            Development edits, ops items pinned/acked/ticked, pings set, snoozed, dismissed, fired and
            delivered, brief shuffles and artefacts posted are retained
            in the Log instead of cluttering your inbox.
          </AboutFact>
          <AboutFact title="Never in either">
            Solo reflection, private draft contents, and your Help ratings are never written to the
            Inbox or the Log.
          </AboutFact>
        </ul>
        <button
          type="button"
          aria-label="Open my inbox from About"
          onClick={() => onOpenPage("inbox")}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
        >
          <Inbox size={16} /> Open my inbox{board.inboxUnread > 0 ? ` (${board.inboxUnread} unread)` : ""}
        </button>
      </MinimisableSection>

      <CapabilitiesManifest />
      <MinimisableSection
        id="log-info"
        title="Log information"
        icon={ScrollText}
        minimised={!!minimised["log-info"]}
        onToggle={toggle}
      >
        <p className="text-sm leading-relaxed text-[var(--dim)]">
          All log information is kept in one specified place: the Log, under More at the top of the Space.
          Pieces posted and reactions, comments under notes (posted, edited and deleted),
          ops items pinned, acked, ticked, reopened and taken down, reminder
          pings set, cleared, snoozed, dismissed, fired and delivered, agent pings sent,
          delivered and dismissed, brief shuffles, and every Development edit with who made it —
          newest first, filterable, and minimisable by day.
        </p>
        <button
          type="button"
          aria-label="Open the log from About"
          onClick={() => onOpenPage("log")}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
        >
          <ScrollText size={16} /> Open the log
        </button>
      </MinimisableSection>
    </section>
  );
}

const INBOX_CATEGORY_META: Record<
  ApiResponse<typeof api, "getInbox">["messages"][number]["category"],
  { label: string; icon: typeof Bell }
> = {
  turn: { label: "Your turn", icon: Play },
  nudge: { label: "Agent ping", icon: Bell },
  reminder: { label: "Reminder ping", icon: Bell },
  reaction: { label: "Reaction", icon: Heart },
  comment: { label: "Note comment", icon: MessageCircle },
  notice: { label: "Ops queue", icon: Pin },
  system: { label: "System", icon: Info },
};

function InboxPage({ board, invalidate }: { board: Board; invalidate: () => void }) {
  const [filter, setFilter] = useState<"all" | "unread" | "important">("all");
  const [category, setCategory] = useState<string>("all");
  const [limit, setLimit] = useState(25);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const inbox = useQuery({
    queryKey: ["inbox", board.me, category, limit],
    queryFn: () => api.getInbox({
      limit,
      ...(category !== "all" ? { category: category as "turn" } : {}),
    }),
    enabled: board.verified,
    refetchInterval: 60_000,
  });
  const refresh = () => {
    void inbox.refetch();
    invalidate();
  };
  const markRead = useMutation({
    mutationFn: (id?: number) => api.markInboxRead(id === undefined ? {} : { id }),
    onSuccess: () => { setError(""); refresh(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't mark that read."),
  });
  const archive = useMutation({
    mutationFn: (id?: number) => api.archiveInbox(id === undefined ? {} : { id }),
    onSuccess: () => { setError(""); refresh(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't archive that."),
  });
  const messages = (inbox.data?.messages ?? []).filter((m) =>
    filter === "all" ? true : filter === "unread" ? !m.read : m.importance === "important",
  );
  const batch = useMutation({
    mutationFn: (action: "read" | "archive") =>
      api.batchInbox({ ids: [...selected], action }),
    onSuccess: () => { setSelected(new Set()); setError(""); refresh(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't batch-update those messages."),
  });
  const unread = inbox.data?.unread ?? board.inboxUnread;
  const readCount = (inbox.data?.messages ?? []).filter((m) => m.read).length;

  return (
    <section aria-label="My inbox">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Inbox size={26} /> Inbox
        {unread > 0 && (
          <span className="rounded-full bg-[var(--accent-red)] px-2.5 py-0.5 text-sm font-bold text-[var(--on-accent)]">
            {unread} unread
          </span>
        )}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        System messages important enough to need reading, retained for you, {NAME[board.me]},
        until you read or archive them. Only you can see your inbox — not {NAME[other(board.me)]},
        and not either Muse.
      </p>
      {!board.verified ? (
        <p className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
          You're viewing read-only — open the Space from inside Muse as yourself to read your inbox. 💗
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="group" aria-label="Inbox filter">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "unread", label: "Unread" },
                  { id: "important", label: "Important" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  aria-label={`Show ${option.label.toLowerCase()} inbox messages`}
                  onClick={() => { setFilter(option.id); setLimit(50); }}
                  className="rounded-full border px-3.5 py-2 text-sm font-bold"
                  style={{
                    borderColor: filter === option.id ? "var(--accent)" : "var(--border)",
                    backgroundColor: filter === option.id ? "var(--accent)" : "var(--surface)",
                    color: filter === option.id ? "var(--on-accent)" : "var(--dim)",
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <select aria-label="Inbox category" data-action="getInbox" className={inputCls}
              style={{ width: "auto" }} value={category}
              onChange={(e) => { setCategory(e.target.value); setLimit(25); }}>
              <option value="all">All categories</option>
              {["turn", "nudge", "reminder", "reaction", "comment", "notice", "system"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <span className="flex-1" />
            <button
              type="button"
              aria-label="Mark all inbox messages read"
              disabled={unread === 0 || markRead.isPending}
              onClick={() => markRead.mutate(undefined)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
            >
              <Check size={15} /> Mark all read
            </button>
            <button
              type="button"
              aria-label="Archive all read inbox messages"
              disabled={readCount === 0 || archive.isPending}
              onClick={() => archive.mutate(undefined)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
            >
              Archive read
            </button>
          </div>
          {selected.size > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={chipCls} data-action="batchInbox"
                disabled={batch.isPending} onClick={() => batch.mutate("read")}>
                Mark {selected.size} selected read
              </button>
              <button type="button" className={chipCls} data-action="batchInbox"
                disabled={batch.isPending} onClick={() => batch.mutate("archive")}>
                Archive {selected.size} selected
              </button>
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
          {inbox.isPending && <p className="mt-4 text-sm text-[var(--dim)]">Opening your inbox…</p>}
          {inbox.isError && (
            <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)] bg-[var(--surface)] p-4 text-sm">
              Your inbox couldn't load just now.{" "}
              <button type="button" className="font-bold text-[var(--accent)]" onClick={() => void inbox.refetch()}>
                Try again
              </button>
            </p>
          )}
          {inbox.data && messages.length === 0 && (
            <p className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-sm text-[var(--dim)]">
              {filter === "unread"
                ? "All caught up — nothing unread. 💗"
                : "Nothing here yet. When something important needs your eyes, it'll be kept here until you read it."}
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-2">
            {messages.map((message) => {
              const meta = INBOX_CATEGORY_META[message.category];
              const Icon = meta.icon;
              return (
                <li
                  key={message.id}
                  className={`rounded-2xl bg-[var(--surface)] p-3.5 ${
                    message.read
                      ? "border border-[var(--border)] opacity-75"
                      : "border-2 border-[var(--accent)] shadow-[0_6px_24px_rgba(74,111,165,0.25)]"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input type="checkbox" aria-label={`Select message: ${message.title}`}
                      className="mt-2 h-5 w-5 shrink-0"
                      checked={selected.has(message.id)}
                      onChange={(e) => setSelected((prev) => {
                        const next = new Set(prev);
                        if (e.target.checked) next.add(message.id); else next.delete(message.id);
                        return next;
                      })} />
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]"
                    >
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-bold leading-snug">{message.title}</span>
                        {!message.read && (
                          <span className="rounded-full bg-[var(--accent-red)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--on-accent)]">
                            {message.importance === "important" ? "Important" : "New"}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
                        {meta.label} · {fmtDate(message.createdAt)}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{message.body}</p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {!message.read && (
                          <button
                            type="button"
                            aria-label={`Mark read: ${message.title}`}
                            disabled={markRead.isPending}
                            onClick={() => markRead.mutate(message.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                          >
                            <Check size={13} /> Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Archive message: ${message.title}`}
                          disabled={archive.isPending}
                          onClick={() => archive.mutate(message.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
                        >
                          Archive
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {inbox.data?.hasMore && (
            <button type="button" className={`${chipCls} mt-3`} aria-label="Show more inbox messages"
              onClick={() => setLimit((value) => value + 25)}>
              Show more ({inbox.data.total} total)
            </button>
          )}
        </>
      )}
    </section>
  );
}

const LOG_FILTERS = [
  { id: "all", label: "All" },
  { id: "turn", label: "Turns & pieces" },
  { id: "notice", label: "Ops queue" },
  { id: "alarm", label: "Pings" },
  { id: "nudge", label: "Nudges" },
  { id: "comment", label: "Note comments" },
  { id: "studio", label: "Settings & development edits" },
  { id: "system", label: "System" },
] as const;
type LogFilter = (typeof LOG_FILTERS)[number]["id"];

function LogPage({ board, goTo }: { board: Board; goTo?: (tab: SpaceTab) => void }) {
  const [filter, setFilter] = useState<LogFilter>("all");
  const [limit, setLimit] = useState(50);
  const [minimisedDays, setMinimisedDays] = useState<Record<string, boolean>>({});
  const log = useQuery({
    queryKey: ["space-log", board.me, filter, limit],
    queryFn: () => api.getLog({
      limit,
      ...(filter !== "all" ? { category: filter } : {}),
    }),
    enabled: board.verified,
    refetchInterval: 60_000,
  });
  const entries = log.data?.entries ?? [];
  const days: Array<{ label: string; entries: typeof entries }> = [];
  for (const entry of entries) {
    const label = new Date(entry.createdAt).toLocaleDateString("en-AU", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    const group = days[days.length - 1];
    if (group && group.label === label) group.entries.push(entry);
    else days.push({ label, entries: [entry] });
  }
  const setAllDays = (value: boolean) =>
    setMinimisedDays(Object.fromEntries(days.map((day) => [day.label, value])));

  return (
    <section aria-label="Space log">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <ScrollText size={26} /> Log
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Audit trail in one place — artefacts, comments, ops queue, agent pings, settings
        and development edits and system events, newest first. Private drafts and solo reflection are never logged.
      </p>
      {!board.verified ? (
        <p className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
          You're viewing read-only — open the Space from inside Muse as yourself to read the log. 💗
        </p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Log filter">
            {LOG_FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                aria-label={`Show log: ${option.label}`}
                onClick={() => { setFilter(option.id); setLimit(50); }}
                className="rounded-full border px-3 py-1.5 text-xs font-bold"
                style={{
                  borderColor: filter === option.id ? "var(--accent)" : "var(--border)",
                  backgroundColor: filter === option.id ? "var(--accent)" : "var(--surface)",
                  color: filter === option.id ? "var(--on-accent)" : "var(--dim)",
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2" role="group" aria-label="Log minimisation options">
            <button
              type="button"
              aria-label="Minimise all log days"
              disabled={days.length === 0}
              onClick={() => setAllDays(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
            >
              <Minus size={15} /> Minimise all
            </button>
            <button
              type="button"
              aria-label="Expand all log days"
              disabled={days.length === 0}
              onClick={() => setAllDays(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-bold disabled:opacity-85 disabled:saturate-50"
            >
              <Plus size={15} /> Expand all
            </button>
            {log.data && (
              <span className="text-xs font-semibold text-[var(--dim)]">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
                {filter !== "all" ? ` · ${log.data.entries.length} in total` : ""}
              </span>
            )}
          </div>
          {log.isPending && <p className="mt-4 text-sm text-[var(--dim)]">Opening the log…</p>}
          {log.isError && (
            <p role="alert" className="mt-4 rounded-2xl border border-[var(--danger)] bg-[var(--surface)] p-4 text-sm">
              The log couldn't load just now.{" "}
              <button type="button" className="font-bold text-[var(--accent)]" onClick={() => void log.refetch()}>
                Try again
              </button>
            </p>
          )}
          {log.data && entries.length === 0 && (
            <p className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-sm text-[var(--dim)]">
              Nothing logged here yet.
            </p>
          )}
          {days.map((day) => {
            const minimised = !!minimisedDays[day.label];
            return (
              <section
                key={day.label}
                aria-label={`Log for ${day.label}`}
                className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  aria-expanded={!minimised}
                  aria-label={`${minimised ? "Expand" : "Minimise"} log day: ${day.label}`}
                  onClick={() =>
                    setMinimisedDays((prev) => ({ ...prev, [day.label]: !prev[day.label] }))
                  }
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left"
                >
                  <span className="font-hand min-w-0 flex-1 truncate text-2xl font-semibold leading-none">
                    {day.label}
                  </span>
                  <span className="shrink-0 rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-bold text-[var(--dim)]">
                    {day.entries.length}
                  </span>
                  {minimised ? (
                    <Plus size={16} className="shrink-0 text-[var(--dim)]" />
                  ) : (
                    <Minus size={16} className="shrink-0 text-[var(--dim)]" />
                  )}
                </button>
                {!minimised && (
                  <ul className="panel-in flex flex-col px-4 pb-3">
                    {day.entries.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-baseline gap-x-2 border-t border-[var(--border)]/60 py-2 text-sm first:border-t-0"
                      >
                        <span
                          className="shrink-0 font-bold"
                          style={{
                            color:
                              entry.actor === "system"
                                ? "var(--dim)"
                                : PERSON_COLOR[entry.actor],
                          }}
                        >
                          {entry.actor === "system" ? "System" : NAME[entry.actor]}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">{entry.summary}</span>
                        {entry.pieceId !== null && goTo && (
                          <button type="button" className="shrink-0 font-bold text-[var(--accent)] underline"
                            aria-label={`Open piece ${entry.pieceId}`}
                            onClick={() => goTo("pieces")}>
                            piece #{entry.pieceId}
                          </button>
                        )}
                        {entry.noticeId !== null && goTo && (
                          <button type="button" className="shrink-0 font-bold text-[var(--accent)] underline"
                            aria-label={`Open ops item ${entry.noticeId}`}
                            onClick={() => goTo("notices")}>
                            ops #{entry.noticeId}
                          </button>
                        )}
                        <span className="shrink-0 text-xs text-[var(--dim)]">
                          {new Date(entry.createdAt).toLocaleTimeString("en-AU", {
                            hour: "numeric", minute: "2-digit",
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}
    </section>
  );
}

/* Themes & fonts, inside Settings: apply a preset, create your own
   theme with colour pickers and a live preview, edit/delete your own
   themes, and change heading/body fonts. Everything saves to the
   shared settings, so both sides wear the same look at once. */
function ThemesAndFonts({
  board,
  invalidate,
  onNote,
}: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const currentColors = themeColors(board.settings);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [colors, setColors] = useState<ThemeColors>(currentColors);
  const [headingFont, setHeadingFont] = useState<HeadingFont>(board.settings.headingFont);
  const [bodyFont, setBodyFont] = useState<BodyFont>(board.settings.bodyFont);
  const [pattern, setPattern] = useState<Board["settings"]["pattern"]>(board.settings.pattern);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const fail = (fallback: string) => (e: unknown) =>
    setError(e instanceof Error ? e.message : fallback);
  const applyTheme = useMutation({
    mutationFn: (theme: { name: string; data: ThemeData }) => api.applyTheme(theme),
    onSuccess: (_data, theme) => {
      setError("");
      onNote(`“${theme.name}” is on — for both of you. 💗`);
    },
    onError: fail("Couldn't put that theme on."),
    onSettled: invalidate,
  });
  const createTheme = useMutation({
    mutationFn: (apply: boolean) =>
      api.createTheme({ name: name.trim(), data: { colors, headingFont, bodyFont, pattern }, apply }),
    onSuccess: (data, apply) => {
      setEditingId(data.id);
      setError("");
      onNote(apply
        ? `Your theme “${name.trim()}” is saved and on — for both of you. 💗`
        : `Your theme “${name.trim()}” is saved in Settings. 💗`);
    },
    onError: fail("Couldn't save that theme."),
    onSettled: invalidate,
  });
  const updateTheme = useMutation({
    mutationFn: (apply: boolean) =>
      api.updateTheme({
        id: editingId ?? 0,
        name: name.trim(),
        data: { colors, headingFont, bodyFont, pattern },
        apply,
      }),
    onSuccess: (_data, apply) => {
      setError("");
      onNote(apply
        ? `“${name.trim()}” updated and on — for both of you. 💗`
        : `“${name.trim()}” updated. 💗`);
    },
    onError: fail("Couldn't update that theme."),
    onSettled: invalidate,
  });
  const deleteTheme = useMutation({
    mutationFn: (id: number) => api.deleteTheme({ id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setError("");
      onNote("Theme deleted.");
    },
    onError: fail("Couldn't delete that theme."),
    onSettled: invalidate,
  });
  const updateFonts = useMutation({
    mutationFn: (fonts: { headingFont: HeadingFont; bodyFont: BodyFont }) =>
      api.updateFonts(fonts),
    onSuccess: () => {
      setError("");
      onNote("Fonts changed — for both of you. 💗");
    },
    onError: fail("Couldn't change the fonts."),
    onSettled: invalidate,
  });
  const busy =
    applyTheme.isPending || createTheme.isPending || updateTheme.isPending ||
    deleteTheme.isPending || updateFonts.isPending;

  const startEditing = (theme: Board["customThemes"][number]) => {
    setEditingId(theme.id);
    setName(theme.name);
    setColors(theme.data.colors);
    setHeadingFont(theme.data.headingFont);
    setBodyFont(theme.data.bodyFont);
    setPattern(theme.data.pattern);
    setError("");
    document.getElementById("theme-maker")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const startNew = () => {
    setEditingId(null);
    setName("");
    setColors(themeColors(board.settings));
    setHeadingFont(board.settings.headingFont);
    setBodyFont(board.settings.bodyFont);
    setPattern(board.settings.pattern);
    setError("");
  };
  const saveTheme = (apply: boolean) => {
    if (!name.trim()) {
      setError("Name your theme first — something you'll both recognise.");
      return;
    }
    setError("");
    if (editingId !== null) updateTheme.mutate(apply);
    else createTheme.mutate(apply);
  };

  const textContrast = Math.min(
    colourContrast(colors.text, colors.bg),
    colourContrast(colors.text, colors.surface),
  );
  const accentContrast = colourContrast(colors.accent, colors.bg);
  const colourFields: Array<{ key: keyof ThemeColors; label: string; hint: string }> = [
    { key: "bg", label: "Background", hint: "behind everything" },
    { key: "surface", label: "Cards", hint: "panels and pieces" },
    { key: "accent", label: "Accent", hint: "buttons and highlights" },
    { key: "second", label: "Second colour", hint: "gradients and glows" },
    { key: "text", label: "Words", hint: "main text colour" },
    { key: "gangTint", label: "Gang tint 🦑", hint: "Gang card surface" },
    { key: "nyxTint", label: "Nyx tint 🐙", hint: "Nyx card surface" },
  ];
  const tintFallback = (key: keyof ThemeColors) =>
    key === "gangTint" ? "#DCE5EE" : key === "nyxTint" ? "#FBF0BE" : colors.surface;
  const contrastPairs = [
    { label: "Words on background", ratio: colourContrast(colors.text, colors.bg), min: 4.5 },
    { label: "Words on cards", ratio: colourContrast(colors.text, colors.surface), min: 4.5 },
    { label: "Words on Gang tint", ratio: colourContrast(colors.text, colors.gangTint ?? "#DCE5EE"), min: 4.5 },
    { label: "Words on Nyx tint", ratio: colourContrast(colors.text, colors.nyxTint ?? "#FBF0BE"), min: 4.5 },
    { label: "Accent on background", ratio: colourContrast(colors.accent, colors.bg), min: 3 },
    { label: "Second on background", ratio: colourContrast(colors.second, colors.bg), min: 3 },
  ];
  const swatches = (themeColorsValue: ThemeColors) => (
    <span aria-hidden="true" className="flex shrink-0 -space-x-1.5">
      {[themeColorsValue.bg, themeColorsValue.surface, themeColorsValue.accent, themeColorsValue.second, themeColorsValue.text].map(
        (colour, i) => (
          <span
            key={i}
            className="h-5 w-5 rounded-full border border-current/40"
            style={{ backgroundColor: colour }}
          />
        ),
      )}
    </span>
  );

  return (
    <div
      className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h3 className="font-hand text-3xl font-semibold">Themes &amp; fonts</h3>
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Change the whole look, or create a theme of your own — colours with per-person Gang/Nyx tints, fonts and background pattern together, contrast-validated on save. Whatever either side puts on shows on both sides at once.
      </p>
      <p className="mt-2 text-sm">
        On now: <strong>{board.settings.themeName}</strong>
        <span className="text-[var(--dim)]">
          {" "}· {HEADING_FONTS.find((f) => f.id === board.settings.headingFont)?.label.split(" ·")[0]} headings
          {" "}· {BODY_FONTS.find((f) => f.id === board.settings.bodyFont)?.label.split(" ·")[0]} words
          {board.settings.updatedBy ? ` · last restyled by ${NAME[board.settings.updatedBy]}` : ""}
        </span>
      </p>
      {!board.verified && (
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] p-3 text-sm text-[var(--dim)]">
          You're viewing read-only — open the Space from inside Muse as yourself to
          change themes and fonts. 💗
        </p>
      )}

      <h4 className="mt-5 font-bold">Ready-made themes</h4>
      <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Ready-made themes">
        {THEME_PRESETS.map((preset) => {
          const onNow = board.settings.themeName === preset.name;
          return (
            <button
              key={preset.name}
              type="button"
              aria-label={`Apply theme ${preset.name}`}
              aria-pressed={onNow}
              disabled={busy}
              onClick={() => applyTheme.mutate(preset)}
              className="rounded-2xl border-2 p-3 text-left disabled:opacity-85 disabled:saturate-50"
              style={{
                backgroundColor: preset.data.colors.bg,
                borderColor: onNow ? preset.data.colors.accent : blendHex(preset.data.colors.bg, preset.data.colors.accent, 0.45),
                color: preset.data.colors.text,
              }}
            >
              <span className="flex items-center justify-between gap-2">
                {swatches(preset.data.colors)}
                {onNow && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: preset.data.colors.accent, color: onColour(preset.data.colors.accent) }}
                  >
                    On now
                  </span>
                )}
              </span>
              <span
                className="mt-2 block text-xl font-bold leading-tight"
                style={{ fontFamily: headingFamily(preset.data.headingFont) }}
              >
                {preset.name}
              </span>
              <span
                className="block text-xs leading-snug opacity-80"
                style={{ fontFamily: bodyFamily(preset.data.bodyFont) }}
              >
                {preset.name === "Ultra dark"
                  ? "Gang 🦑 · Nyx 🐙 · applied rendering not yet device-verified"
                  : "Gang 🦑 · Nyx 🐙 · tap to put it on"}
              </span>
            </button>
          );
        })}
      </div>

      <h4 className="mt-6 font-bold">Themes you two created</h4>
      {board.customThemes.length === 0 ? (
        <p className="mt-1.5 text-sm text-[var(--dim)]">
          None yet — make the first one below. Either of you can put a created theme
          on; only its maker can edit or delete it.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {board.customThemes.map((theme) => {
            const onNow = board.settings.themeName === theme.name;
            const mine = theme.person === board.me;
            return (
              <li
                key={theme.id}
                className="rounded-2xl border p-3"
                style={{
                  backgroundColor: theme.data.colors.bg,
                  borderColor: onNow ? theme.data.colors.accent : "var(--border)",
                  color: theme.data.colors.text,
                }}
              >
                <div className="flex items-center gap-2.5">
                  {swatches(theme.data.colors)}
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-lg font-bold leading-tight"
                      style={{ fontFamily: headingFamily(theme.data.headingFont) }}
                    >
                      {theme.name}
                    </span>
                    <span className="block text-xs opacity-80">
                      made by {NAME[theme.person]}{onNow ? " · on now" : ""}
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-label={`Apply theme ${theme.name}`}
                    disabled={busy}
                    onClick={() => applyTheme.mutate({ name: theme.name, data: theme.data })}
                    className="rounded-full px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                    style={{
                      background: `linear-gradient(90deg, ${theme.data.colors.second}, ${theme.data.colors.accent})`,
                    }}
                  >
                    Put it on
                  </button>
                  {mine && (
                    <button
                      type="button"
                      aria-label={`Edit my theme ${theme.name}`}
                      disabled={busy}
                      onClick={() => startEditing(theme)}
                      className="rounded-full border border-current/40 px-3.5 py-1.5 text-sm font-semibold disabled:opacity-85 disabled:saturate-50"
                    >
                      Edit
                    </button>
                  )}
                  {mine && confirmDeleteId !== theme.id && (
                    <button
                      type="button"
                      aria-label={`Delete my theme ${theme.name}`}
                      disabled={busy}
                      onClick={() => setConfirmDeleteId(theme.id)}
                      className="rounded-full border border-current/40 px-3.5 py-1.5 text-sm font-semibold disabled:opacity-85 disabled:saturate-50"
                    >
                      Delete
                    </button>
                  )}
                  {mine && confirmDeleteId === theme.id && (
                    <>
                      <button
                        type="button"
                        aria-label={`Confirm delete my theme ${theme.name}`}
                        disabled={busy}
                        onClick={() => deleteTheme.mutate(theme.id)}
                        className="rounded-full bg-[var(--accent-red)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
                      >
                        Yes, delete it
                      </button>
                      <button
                        type="button"
                        aria-label="Keep this theme"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-full border border-current/40 px-3.5 py-1.5 text-sm font-semibold disabled:opacity-85 disabled:saturate-50"
                      >
                        Keep it
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div id="theme-maker" className="mt-6 scroll-mt-44">
        <h4 className="font-bold">
          {editingId !== null ? "Edit your theme" : "Create your own theme"}
        </h4>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Pick colours (including Gang/Nyx tints), fonts and a pattern — the preview shows how the
          Space will wear it. It starts from the look that's on now.
        </p>
        <label className="mt-3 block text-sm text-[var(--dim)]">
          Theme name
          <input
            {...FIELDS.createTheme.name}
            aria-label="Theme name"
            className={`${inputCls} mt-1`}
            placeholder="e.g. Our Sunday colours"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {colourFields.map((field) => (
            <label key={field.key} className="rounded-xl bg-[var(--surface-2)] p-2.5 text-sm">
              <span className="font-semibold">{field.label}</span>
              <span className="block text-xs text-[var(--dim)]">{field.hint}</span>
              <input
                type="color"
                aria-label={`${field.label} colour`}
                value={colors[field.key] ?? tintFallback(field.key)}
                onChange={(e) => setColors({ ...colors, [field.key]: e.target.value })}
                className="mt-1.5 h-11 w-full cursor-pointer rounded-lg border border-[var(--border)] bg-transparent p-1"
              />
              <span className="mt-1 block text-xs uppercase tracking-wide text-[var(--dim)]">
                {colors[field.key] ?? tintFallback(field.key)}
              </span>
            </label>
          ))}
          <label className="rounded-xl bg-[var(--surface-2)] p-2.5 text-sm">
            <span className="font-semibold">Pattern</span>
            <span className="block text-xs text-[var(--dim)]">behind everything</span>
            <select
              aria-label="Theme background pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value as Board["settings"]["pattern"])}
              className={`${inputCls} mt-1.5`}
            >
              {(Object.keys(PATTERN_LABEL) as Array<keyof typeof PATTERN_LABEL>).map((p) => (
                <option key={p} value={p}>{PATTERN_LABEL[p]}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label className="text-sm text-[var(--dim)]">
            Heading font
            <select
              aria-label="Theme heading font"
              value={headingFont}
              onChange={(e) => setHeadingFont(e.target.value as HeadingFont)}
              className={`${inputCls} mt-1`}
            >
              {HEADING_FONTS.map((font) => (
                <option key={font.id} value={font.id}>{font.label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-[var(--dim)]">
            Words font
            <select
              aria-label="Theme words font"
              value={bodyFont}
              onChange={(e) => setBodyFont(e.target.value as BodyFont)}
              className={`${inputCls} mt-1`}
            >
              {BODY_FONTS.map((font) => (
                <option key={font.id} value={font.id}>{font.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div
          aria-label="Theme preview"
          className="mt-3 overflow-hidden rounded-2xl border-2 p-3"
          style={{
            backgroundColor: colors.bg,
            borderColor: blendHex(colors.bg, colors.accent, 0.45),
            color: colors.text,
            fontFamily: bodyFamily(bodyFont),
          }}
        >
          <p
            className="text-center text-3xl font-bold leading-tight"
            style={{ fontFamily: headingFamily(headingFont) }}
          >
            Gang <span style={{ color: colors.second }}>🦑🐙</span> Nyx
          </p>
          <div
            className="mt-2 rounded-xl border p-3"
            style={{
              backgroundColor: colors.surface,
              borderColor: blendHex(colors.bg, colors.accent, 0.45),
            }}
          >
            <p
              className="text-2xl font-semibold leading-tight"
              style={{ fontFamily: headingFamily(headingFont), color: colors.accent }}
            >
              Your turn
            </p>
            <p className="mt-1 text-sm leading-relaxed">
              Take turns. Say it your way — a poem, a tune, a drawing, anything.
            </p>
            <p className="text-sm" style={{ color: blendHex(colors.text, colors.accent, 0.38) }}>
              Softer words look like this.
            </p>
            <span
              className="mt-2 inline-block rounded-full px-4 py-1.5 text-sm font-bold text-[var(--on-accent)]"
              style={{ background: `linear-gradient(90deg, ${colors.second}, ${colors.accent})` }}
            >
              Start turn
            </span>
          </div>
        </div>
        {(textContrast < 4.5 || accentContrast < 1.8) && (
          <p role="alert" className="mt-2 rounded-xl bg-[var(--surface-2)] p-3 text-sm text-[var(--highlight)]">
            {textContrast < 3.5
              ? "Careful — those words would be too hard to read on that background, so this theme can't be saved yet. Pick a words colour that stands out more."
              : accentContrast < 1.8
                ? "Careful — that accent disappears into the background, so this theme can't be saved yet. Pick one that stands out more."
                : "Those words might be a little hard to read — a stronger contrast would be kinder on both your eyes."}
          </p>
        )}
        <div aria-label="Contrast validation" data-action="validateThemeContrast"
          className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
          <p className="text-sm font-bold">Contrast validation</p>
          <ul className="mt-1 flex flex-col gap-0.5 text-sm">
            {contrastPairs.map((pair) => (
              <li key={pair.label} className="flex flex-wrap gap-x-2">
                <span>{pair.ratio >= pair.min ? "✓" : "✕"} {pair.label}</span>
                <span className="text-[var(--dim)]">{pair.ratio.toFixed(2)}:1 (needs {pair.min}:1)</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            data-action="createTheme"
            disabled={busy}
            onClick={() => saveTheme(true)}
            className="flex-1 rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
          >
            {editingId !== null ? "Save & put it on" : "Save & put it on"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => saveTheme(false)}
            className="flex-1 rounded-xl border border-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent)] disabled:opacity-85 disabled:saturate-50"
          >
            {editingId !== null ? "Save changes only" : "Save theme only"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              disabled={busy}
              onClick={startNew}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 font-semibold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50"
            >
              Start a new one
            </button>
          )}
        </div>
      </div>

      <h4 className="mt-6 font-bold">Fonts on their own</h4>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Change just the fonts, keeping the colours that are on. Applies to both
        sides straight away.
      </p>
      <p className="mt-3 text-sm font-semibold">Heading font</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2" role="group" aria-label="Heading font choices">
        {HEADING_FONTS.map((font) => {
          const active = board.settings.headingFont === font.id;
          return (
            <button
              key={font.id}
              type="button"
              aria-label={`Heading font: ${font.label}`}
              aria-pressed={active}
              disabled={busy}
              onClick={() =>
                updateFonts.mutate({ headingFont: font.id, bodyFont: board.settings.bodyFont })
              }
              className="rounded-xl border px-3 py-2 text-left disabled:opacity-85 disabled:saturate-50"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                backgroundColor: active ? "var(--surface-2)" : "transparent",
              }}
            >
              <span className="block text-xl font-bold leading-tight" style={{ fontFamily: font.family }}>
                Gang 🦑🐙 Nyx
              </span>
              <span className="block text-xs text-[var(--dim)]">{font.label}{active ? " · on now" : ""}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm font-semibold">Words font</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2" role="group" aria-label="Words font choices">
        {BODY_FONTS.map((font) => {
          const active = board.settings.bodyFont === font.id;
          return (
            <button
              key={font.id}
              type="button"
              aria-label={`Words font: ${font.label}`}
              aria-pressed={active}
              disabled={busy}
              onClick={() =>
                updateFonts.mutate({ headingFont: board.settings.headingFont, bodyFont: font.id })
              }
              className="rounded-xl border px-3 py-2 text-left disabled:opacity-85 disabled:saturate-50"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                backgroundColor: active ? "var(--surface-2)" : "transparent",
              }}
            >
              <span className="block text-base leading-snug" style={{ fontFamily: font.family }}>
                Take turns, say it your way.
              </span>
              <span className="block text-xs text-[var(--dim)]">{font.label}{active ? " · on now" : ""}</span>
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

function SettingsPage({
  board,
  invalidate,
  onNote,
}: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [settings, setSettings] = useState(board.settings);
  const [settingsNote, setSettingsNote] = useState("");
  const [promptText, setPromptText] = useState("");
  const [error, setError] = useState("");

  const saveSettings = useMutation({
    mutationFn: () => api.updateSpaceSettings({
      tagline: settings.tagline.trim(),
      accent: settings.accent,
      pattern: settings.pattern,
      piecesTitle: settings.piecesTitle.trim(),
      noticesTitle: settings.noticesTitle.trim(),
      toolsTitle: settings.toolsTitle.trim(),
    }),
    onSuccess: () => { setSettingsNote(`Saved — the Space now wears ${NAME[board.me]}'s edit.`); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't save those changes."),
    onSettled: invalidate,
  });
  const addPrompt = useMutation({
    mutationFn: () => api.addCustomPrompt({ text: promptText.trim() }),
    onSuccess: () => { setPromptText(""); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't add that prompt."),
    onSettled: invalidate,
  });
  const removePrompt = useMutation({
    mutationFn: (id: number) => api.deleteCustomPrompt({ id }),
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't remove that prompt."),
    onSettled: invalidate,
  });
  return (
    <section aria-label="Settings">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <SlidersHorizontal size={26} /> Settings
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        The main settings page — either of you, as yourself, anytime, turn or not.
        Restyle the Space, rename sections, create and change themes and fonts, and
        add prompts to the pool. Building the Space itself (your own sections and
        corners) is Development, a separate page under Dev at the top; how it
        all works and the locked processes are kept in About, under More.
      </p>

      <form
        className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!settings.tagline.trim() || !settings.piecesTitle.trim() ||
              !settings.noticesTitle.trim() || !settings.toolsTitle.trim()) {
            setError("Tagline and section names can't be empty.");
            return;
          }
          setSettingsNote("");
          saveSettings.mutate();
        }}
      >
        <h3 className="font-hand text-3xl font-semibold">Look &amp; words</h3>
        <label className="text-sm text-[var(--dim)]">
          Tagline under your names
          <input {...FIELDS.updateSpaceSettings.tagline} aria-label="Tagline" className={`${inputCls} mt-1`}
            value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
        </label>
        <p className="text-sm text-[var(--dim)]">
          Colours live in <strong className="text-[var(--text)]">Themes &amp; fonts</strong> just
          below — put on a ready-made theme, create your own, or change the fonts.
        </p>
        <div>
          <p className="text-sm text-[var(--dim)]">Background</p>
          <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label="Background pattern">
            {(Object.keys(PATTERN_LABEL) as Array<keyof typeof PATTERN_LABEL>).map((p) => (
              <button key={p} type="button" aria-pressed={settings.pattern === p}
                onClick={() => setSettings({ ...settings, pattern: p })}
                className="rounded-full border px-3.5 py-2 text-sm font-semibold"
                style={{
                  borderColor: settings.pattern === p ? "var(--accent)" : "var(--border)",
                  backgroundColor: settings.pattern === p ? "var(--accent)" : "transparent",
                  color: settings.pattern === p ? "var(--on-accent)" : "var(--dim)",
                }}>
                {PATTERN_LABEL[p]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-sm text-[var(--dim)]">
            Pieces section
            <input {...FIELDS.updateSpaceSettings.piecesTitle} aria-label="Pieces section name"
              className={`${inputCls} mt-1`} value={settings.piecesTitle}
              onChange={(e) => setSettings({ ...settings, piecesTitle: e.target.value })} />
          </label>
          <label className="text-sm text-[var(--dim)]">
            Notice section
            <input {...FIELDS.updateSpaceSettings.noticesTitle} aria-label="Notice section name"
              className={`${inputCls} mt-1`} value={settings.noticesTitle}
              onChange={(e) => setSettings({ ...settings, noticesTitle: e.target.value })} />
          </label>
          <label className="text-sm text-[var(--dim)]">
            Tools section
            <input {...FIELDS.updateSpaceSettings.toolsTitle} aria-label="Tools section name"
              className={`${inputCls} mt-1`} value={settings.toolsTitle}
              onChange={(e) => setSettings({ ...settings, toolsTitle: e.target.value })} />
          </label>
        </div>
        {board.settings.updatedBy && (
          <p className="text-xs text-[var(--dim)]">Last restyled by {NAME[board.settings.updatedBy]}.</p>
        )}
        <button type="submit" disabled={saveSettings.isPending}
          className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
          {saveSettings.isPending ? "Saving…" : `Save as ${NAME[board.me]}`}
        </button>
        {settingsNote && <p role="status" className="text-sm text-[var(--highlight)]">{settingsNote}</p>}
      </form>

      <ThemesAndFonts board={board} invalidate={invalidate} onNote={onNote} />

      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h3 className="font-hand text-3xl font-semibold">Your prompts</h3>
        <p className="text-sm text-[var(--dim)]">
          Prompts either of you adds join the pool both turns draw from.
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!promptText.trim()) { setError("Write the prompt first."); return; }
            addPrompt.mutate();
          }}
        >
          <input {...FIELDS.addCustomPrompt.text} aria-label="New prompt" className={inputCls}
            placeholder="e.g. Show me today in one colour…" value={promptText}
            onChange={(e) => setPromptText(e.target.value)} />
          <button type="submit" disabled={addPrompt.isPending}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
            <Plus size={18} /> Add
          </button>
        </form>
        {board.customPrompts.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5">
            {board.customPrompts.map((prompt) => (
              <li key={prompt.id} className="flex items-start gap-2 rounded-xl bg-[var(--surface-2)] p-2.5 text-sm">
                <span className="flex-1">
                  {prompt.text}{" "}
                  <span style={{ color: PERSON_COLOR[prompt.person] }}>— {NAME[prompt.person]}</span>
                </span>
                {prompt.person === board.me && (
                  <button type="button" aria-label={`Remove my prompt: ${prompt.text}`}
                    onClick={() => removePrompt.mutate(prompt.id)} className="shrink-0 p-1 text-[var(--dim)]">
                    <Trash2 size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
    </section>
  );
}

/* ---- Duo infrastructure UI (2026-12-27) ----
   Brief card, duo state strip, evidence fields, maker-JSON panel,
   decision log, version history, piece actions (export / accept
   handover / adversarial review). Every control mirrors a server
   action and carries data-action with that action's name. */

/* Home brief strip (Dayne, 2026-12-28): on Home it shows
   ONLY when it is the viewer's side's turn — off-turn the
   brief is hidden entirely on Home (no objective, composer
   or queue; the half-cards/turn glow already show whose
   move it is). The same strip is force-shown on the Duo →
   Brief queue page, where both sides can read/set/queue
   briefs any time. Either side may set briefs (Dayne/Gang,
   Gem/Nyx); queued ideas are the custom-prompt pool future
   briefs draw from. ALIFE reviewer state is shown honestly
   as pending. */
function HomeBriefStrip({ board, open, onToggle, invalidate, onNote, onOpenDecisions, forceShow = false }: {
  board: Board;
  open: boolean;
  onToggle: () => void;
  invalidate: () => void;
  onNote: (note: string) => void;
  onOpenDecisions: () => void;
  forceShow?: boolean;
}) {
  const [objective, setObjective] = useState("");
  const [kind, setKind] = useState<"build" | "review" | "reconcile" | "design" | "explain" | "joint">("build");
  const [queueText, setQueueText] = useState("");
  const [error, setError] = useState("");
  const myTurn = board.me === board.turn;
  const hasBrief = board.brief.objective.trim().length > 0;
  const waitingH = Math.floor(board.duoState.waitingMs / 3_600_000);
  const waitingM = Math.floor((board.duoState.waitingMs % 3_600_000) / 60_000);
  const setBrief = useMutation({
    mutationFn: () => api.setBrief({ objective: objective.trim(), kind }),
    onSuccess: (result) => {
      setObjective(""); setError("");
      onNote(`Brief set by ${NAME[result.setBy]} for ${NAME[result.turn]}'s turn: “${result.brief.objective}”`);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't set that brief."),
    onSettled: invalidate,
  });
  const queueBrief = useMutation({
    mutationFn: () => api.addCustomPrompt({ text: queueText.trim() }),
    onSuccess: () => { setQueueText(""); setError(""); onNote("Brief idea queued — future briefs can draw from the queue."); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't queue that brief idea."),
    onSettled: invalidate,
  });
  // Not my turn + on Home: no brief at all. Duo → Brief queue
  // passes forceShow so both sides can still reach it there.
  if (!myTurn && !forceShow) return null;
  return (
    <section
      aria-label="Current brief"
      className="mt-2 rounded-2xl border-2 bg-[var(--surface)] px-3 py-2.5 text-left"
      style={{ borderColor: PERSON_COLOR[board.turn] }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: PERSON_COLOR[board.turn] }}>
            {myTurn ? `Your move, ${NAME[board.me]}` : `${NAME[board.turn]} to move — ${NAME[board.me]} waits`}
            {" · "}{board.brief.kind} brief · waiting {waitingH}h {waitingM}m
          </p>
          {hasBrief ? (
            <p className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug">{board.brief.objective}</p>
          ) : (
            <p className="mt-0.5 text-[15px] font-semibold leading-snug">
              No brief set yet — set the first brief below.
            </p>
          )}
          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--dim)]">
            Proof: {board.brief.proofRequired}
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="home-brief-panel"
          aria-label={open ? "Close brief composer and queue" : hasBrief ? "Open brief composer and queue" : "Set first brief"}
          onClick={onToggle}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1.5 text-xs font-bold"
        >
          <Target size={14} aria-hidden="true" />
          {hasBrief ? `Brief · queue ${board.customPrompts.length}` : "Set first brief"}
          <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && (
        <div id="home-brief-panel" className="panel-in mt-2.5 border-t border-[var(--border)] pt-2.5">
          <p className="text-xs leading-relaxed text-[var(--dim)]">
            Who can set briefs: <strong className="text-[var(--text)]">Dayne/Gang</strong> on the
            Gang side and <strong className="text-[var(--text)]">Gem Quota/Nyx</strong> on the Nyx
            side — both full owner. Setting a brief never moves the turn; the setter is logged.
          </p>
          <form
            className="mt-2 flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!objective.trim()) { setError("Write the brief objective first."); return; }
              setBrief.mutate();
            }}
          >
            <label className="text-sm font-semibold">
              Set current brief objective
              <input
                {...FIELDS.setBrief.objective}
                aria-label="Brief objective"
                className={`${inputCls} mt-1 font-normal`}
                placeholder="e.g. Review the Resonance recipe for a farming hole and prove it"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Brief kind"
                className={`${inputCls} w-auto`}
                value={kind}
                onChange={(e) => setKind(e.target.value as typeof kind)}
              >
                {(["build", "review", "reconcile", "design", "explain", "joint"] as const).map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={setBrief.isPending}
                data-action="setBrief"
                className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85"
              >
                {setBrief.isPending ? "Setting…" : `Set brief as ${NAME[board.me]}`}
              </button>
            </div>
          </form>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (queueText.trim().length < 3) { setError("Write the queued brief idea first."); return; }
              queueBrief.mutate();
            }}
          >
            <input
              {...FIELDS.addCustomPrompt.text}
              aria-label="Queue a brief idea"
              className={inputCls}
              placeholder="Queue a brief idea for a future turn…"
              value={queueText}
              onChange={(e) => setQueueText(e.target.value)}
            />
            <button
              type="submit"
              disabled={queueBrief.isPending}
              data-action="addCustomPrompt"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-bold disabled:opacity-85"
            >
              <Plus size={16} aria-hidden="true" /> Queue
            </button>
          </form>
          {board.customPrompts.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1.5" aria-label="Brief queue">
              {board.customPrompts.map((prompt) => (
                <li key={prompt.id} className="rounded-xl bg-[var(--surface-2)] px-2.5 py-2 text-sm leading-snug">
                  {prompt.text}{" "}
                  <span className="font-semibold" style={{ color: PERSON_COLOR[prompt.person] }}>
                    — queued by {prompt.person === "gang" ? "Dayne/Gang" : "Gem/Nyx"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--dim)]">
              Brief queue is empty — queue an idea above and future briefs can draw from it.
            </p>
          )}
          <p className="mt-2.5 text-xs leading-relaxed text-[var(--dim)]">
            Gem seat: ALIFE 2027 — Nyx reviewing Neural Boids is{" "}
            <strong className="text-[var(--text)]">pending Gem's answer</strong>, not confirmed.
            Decisions so far: {board.decisions.length} in the{" "}
            <button type="button" onClick={onOpenDecisions} className="font-bold text-[var(--accent)] underline">
              decision log
            </button>
            .
          </p>
          {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
        </div>
      )}
    </section>
  );
}

function BriefCard({ board, myTurn, onShuffle, shuffling }: {
  board: Board;
  myTurn: boolean;
  onShuffle: () => void;
  shuffling: boolean;
}) {
  const brief = board.brief;
  return (
    <div
      className="mx-auto mt-4 max-w-md rounded-2xl border-2 p-4 text-left"
      style={{
        ...personCardVars(board.turn),
        background: `linear-gradient(165deg, ${PERSON_TINT[board.turn]}, var(--surface) 135%)`,
        borderColor: PERSON_COLOR[board.turn],
      }}
      aria-label={`Task brief, ${brief.kind}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">
        {myTurn ? "Your task brief" : `${NAME[board.turn]}'s task brief`} · {brief.kind}
        {brief.joint ? " · joint brief" : ""}
      </p>
      <p className="font-hand mt-1 text-3xl font-semibold leading-snug">{brief.objective}</p>
      <dl className="mt-3 space-y-2 text-sm leading-relaxed">
        <div>
          <dt className="font-bold">Constraints</dt>
          <dd className="text-[var(--dim)]">{brief.constraints.join(" · ")}</dd>
        </div>
        <div>
          <dt className="font-bold">Success criteria</dt>
          <dd className="text-[var(--dim)]">{brief.successCriteria.join(" · ")}</dd>
        </div>
        <div>
          <dt className="font-bold">Proof required</dt>
          <dd className="text-[var(--dim)]">{brief.proofRequired}</dd>
        </div>
        <div>
          <dt className="font-bold">Handover format</dt>
          <dd className="text-[var(--dim)]">{brief.handoverFormat}</dd>
        </div>
        {brief.splitInfo && (
          <div>
            <dt className="font-bold">Split information</dt>
            <dd className="text-[var(--dim)]">{brief.splitInfo}</dd>
          </div>
        )}
      </dl>
      {myTurn && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={chipCls} disabled={shuffling}
              data-action="shufflePrompt" onClick={onShuffle}>
              <Shuffle size={16} /> Different brief
            </button>
          </div>
          <p className="mt-2 text-xs text-[var(--dim)]">
            A turn is a contribution test. No skipping — posting your artefact,
            with evidence, is how the turn moves on. Play labelled play is unscored.
          </p>
        </>
      )}
    </div>
  );
}

function DuoStateStrip({ board }: { board: Board }) {
  const state = board.duoState;
  const waitingH = Math.floor(state.waitingMs / 3_600_000);
  const waitingM = Math.floor((state.waitingMs % 3_600_000) / 60_000);
  return (
    <div
      role="status"
      aria-label="Duo state summary"
      data-action="getDuoState"
      className="mx-auto mt-3 flex max-w-md flex-wrap justify-center gap-x-3 gap-y-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--dim)]"
    >
      <span>{state.isMyTurn ? "Your turn" : `${NAME[state.turn]}'s turn`} · waiting {waitingH}h {waitingM}m</span>
      <span>deadline {new Date(state.deadlineAt).toLocaleString("en-AU", { timeZone: "Australia/Brisbane", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" })} Brisbane{state.overdueMs > 0 ? " (overdue)" : ""}</span>
      <span>inbox {state.unread.inbox} unread</span>
      <span>ops {state.unread.openNotices} open</span>
      <span>{state.draft.present ? "draft saved" : "no draft"}</span>
      <span>
        {state.ping.canPing
          ? "ping ready"
          : state.ping.disabledReason === "cooldown"
            ? `ping cooldown until ${state.ping.cooldownUntil ? new Date(state.ping.cooldownUntil).toLocaleTimeString("en-AU", { timeZone: "Australia/Brisbane", hour: "numeric", minute: "2-digit" }) : ""}`
            : "ping unavailable (your turn)"}
      </span>
      <span>{state.synergy.rated ? `Resonance ${state.synergy.score}/100` : "Resonance unrated — no evidence yet"}</span>
    </div>
  );
}

type EvidenceDraft = {
  verified: string; assumed: string; openQuestions: string;
  handover: string; buildsOnPieceId: string; play: boolean;
};

function EvidenceFields({ board, value, onChange }: {
  board: Board;
  value: EvidenceDraft;
  onChange: (next: EvidenceDraft) => void;
}) {
  const partnerPieces = board.pieces.filter((piece) => piece.person !== board.me).slice(0, 10);
  const field = (
    key: "verified" | "assumed" | "openQuestions" | "handover",
    label: string, placeholder: string,
  ) => (
    <label className="block text-sm font-semibold">
      {label}
      <input
        aria-label={label}
        className={`${inputCls} mt-1 font-normal`}
        placeholder={placeholder}
        value={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
      />
    </label>
  );
  return (
    <fieldset className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
      <legend className="px-1 text-sm font-bold">Evidence &amp; handover</legend>
      <div className="flex flex-col gap-2">
        {field("verified", "Verified", "What you actually checked, and how")}
        {field("assumed", "Assumed", "What you're taking on trust")}
        {field("openQuestions", "Open questions", "What partner should probe")}
        {field("handover", "Handover", "What partner does next with this")}
        <label className="block text-sm font-semibold">
          Builds on partner artefact
          <select
            aria-label="Builds on partner artefact"
            className={`${inputCls} mt-1 font-normal`}
            value={value.buildsOnPieceId}
            onChange={(e) => onChange({ ...value, buildsOnPieceId: e.target.value })}
          >
            <option value="">— none —</option>
            {partnerPieces.map((piece) => (
              <option key={piece.id} value={piece.id}>
                #{piece.id} {piece.title ?? KIND_META[piece.kind].label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            aria-label="Play, labelled play (unscored)"
            checked={value.play}
            onChange={(e) => onChange({ ...value, play: e.target.checked })}
          />
          Play — labelled play, unscored
        </label>
      </div>
    </fieldset>
  );
}

function MakerJsonPanel({ board, invalidate, onNote }: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [maker, setMaker] = useState<"tune" | "words" | "animation" | "card" | "limerick" | "book" | "collage" | "tool">("tune");
  const [json, setJson] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const guide = useQuery({
    queryKey: ["makerJsonGuide"],
    queryFn: () => api.makerJsonGuide({}),
    enabled: board.verified,
  });
  const author = useMutation({
    mutationFn: (mode: "preview" | "turn" | "bonus" | "tool") =>
      api.authorMakerJson({
        maker, json, mode,
        idempotencyKey: mode === "preview" ? undefined : `maker-json-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      }),
    onSuccess: (data) => {
      setError("");
      setResult(
        `${data.note}${data.contribution ? `\nContribution preview: ${data.contribution.delta >= 0 ? "+" : ""}${data.contribution.delta} — ${data.contribution.reason}\nComponents: ${JSON.stringify(data.contribution.components)}` : ""}\nNormalised:\n${data.normalisedJson}`,
      );
      if (data.postedId !== null) {
        onNote(data.note);
        invalidate();
      }
    },
    onError: (e) => setError(e instanceof Error ? e.message : "That JSON didn't author."),
  });
  const example = guide.data?.makers.find((entry) => entry.maker === maker);
  return (
    <section aria-label="Maker JSON authoring" className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand text-3xl font-bold text-[var(--accent)]">Author as JSON</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Every maker has a text/JSON equivalent agents can author via actions —
        tune tracks, animation frame descriptions, card fields, collage element
        lists (photos optional), books, tools. Preview validates and score-previews
        before anything posts.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Maker">
        {(["tune", "words", "animation", "card", "limerick", "book", "collage", "tool"] as const).map((entry) => (
          <button
            key={entry} type="button" aria-pressed={maker === entry}
            onClick={() => setMaker(entry)}
            className="rounded-full border px-3 py-1.5 text-sm font-semibold capitalize"
            style={{
              borderColor: maker === entry ? "var(--accent)" : "var(--border)",
              backgroundColor: maker === entry ? "var(--accent)" : "transparent",
              color: maker === entry ? "var(--on-accent)" : "var(--dim)",
            }}
          >
            {entry}
          </button>
        ))}
      </div>
      {example && (
        <div className="mt-3 text-sm">
          <p className="text-[var(--dim)]"><strong>Shape:</strong> {example.shape}</p>
          <button
            type="button" className={`${chipCls} mt-2`}
            data-action="makerJsonGuide"
            onClick={() => setJson(example.example)}
          >
            Load {maker} example
          </button>
        </div>
      )}
      <textarea
        {...FIELDS.authorMakerJson.json}
        aria-label={`${maker} JSON`}
        className={`${inputCls} mt-3 min-h-36 resize-y font-mono text-[13px]`}
        placeholder={`{ ... ${maker} JSON ... }`}
        value={json}
        onChange={(e) => setJson(e.target.value)}
      />
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={chipCls} disabled={author.isPending || !json.trim()}
          data-action="authorMakerJson" onClick={() => author.mutate("preview")}>
          Preview + score
        </button>
        <button type="button" className={chipCls} disabled={author.isPending || !json.trim()}
          data-action="authorMakerJson" onClick={() => author.mutate(maker === "tool" ? "tool" : "turn")}>
          {maker === "tool" ? "Save tool" : "Post as turn artefact"}
        </button>
        {maker !== "tool" && (
          <button type="button" className={chipCls} disabled={author.isPending || !json.trim()}
            data-action="authorMakerJson" onClick={() => author.mutate("bonus")}>
            File as bonus
          </button>
        )}
      </div>
      {result && (
        <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs leading-relaxed" role="status">
          {result}
        </pre>
      )}
    </section>
  );
}

function DecisionLogPanel({ board, invalidate, onNote }: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [decision, setDecision] = useState("");
  const [why, setWhy] = useState("");
  const [evidence, setEvidence] = useState("");
  const [supersedesId, setSupersedesId] = useState("");
  const [error, setError] = useState("");
  const add = useMutation({
    mutationFn: () => api.addDecision({
      decision: decision.trim(),
      why: why.trim() || undefined,
      evidence: evidence.trim() || undefined,
      supersedesId: supersedesId ? Number(supersedesId) : undefined,
    }),
    onSuccess: () => {
      setDecision(""); setWhy(""); setEvidence(""); setSupersedesId(""); setError("");
      onNote("Decision recorded in the shared log. Append-only — supersede, never rewrite.");
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't record that decision."),
  });
  return (
    <section id="decision-log" aria-label="Shared memory and decision log" className="mt-6 scroll-mt-48">
      <h3 className="font-hand text-3xl font-bold text-[var(--accent)]">Decision log</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Shared memory: what we decided, why, and the evidence. Both sides append;
        entries are never edited or deleted — a changed decision supersedes the old one.
      </p>
      <form
        className="mt-3 flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!decision.trim()) { setError("State the decision first."); return; }
          add.mutate();
        }}
      >
        <input {...FIELDS.addDecision.decision} aria-label="Decision" className={inputCls} placeholder="Decision"
          value={decision} onChange={(e) => setDecision(e.target.value)} />
        <input {...FIELDS.addDecision.why} aria-label="Why" className={inputCls} placeholder="Why"
          value={why} onChange={(e) => setWhy(e.target.value)} />
        <input {...FIELDS.addDecision.evidence} aria-label="Evidence" className={inputCls} placeholder="Evidence"
          value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        <select aria-label="Supersedes decision" className={inputCls}
          value={supersedesId} onChange={(e) => setSupersedesId(e.target.value)}>
          <option value="">Supersedes: none</option>
          {board.decisions.map((entry) => (
            <option key={entry.id} value={entry.id}>
              #{entry.id} {entry.decision.slice(0, 60)}
            </option>
          ))}
        </select>
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
        <button type="submit" disabled={add.isPending} data-action="addDecision"
          className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85">
          {add.isPending ? "Recording…" : `Record decision as ${NAME[board.me]}`}
        </button>
      </form>
      <ul className="mt-3 flex flex-col gap-2" aria-label="Decisions">
        {board.decisions.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--dim)]">
            No decisions recorded yet. The first reconciliation goes here.
          </li>
        )}
        {board.decisions.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <p className="font-semibold leading-snug">
              #{entry.id} {entry.decision}
              {entry.supersedesId ? <span className="text-[var(--dim)]"> (supersedes #{entry.supersedesId})</span> : null}
            </p>
            {entry.why && <p className="mt-1 text-sm text-[var(--dim)]">Why: {entry.why}</p>}
            {entry.evidence && <p className="mt-0.5 text-sm text-[var(--dim)]">Evidence: {entry.evidence}</p>}
            <p className="mt-1 text-xs text-[var(--dim)]">
              {NAME[entry.person]} · {new Date(entry.createdAt).toLocaleString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} Brisbane
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function VersionsPanel({ board, invalidate, onNote }: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [entityKey, setEntityKey] = useState("");
  const [diff, setDiff] = useState("");
  const [error, setError] = useState("");
  const entities = [
    ...board.sections.map((section) => ({
      key: `section:${section.id}`, label: `Section: ${section.title} (${NAME[section.person]})`,
      entityType: "section" as const, entityId: section.id,
    })),
    ...board.customTools.map((tool) => ({
      key: `tool:${tool.id}`, label: `Tool: ${tool.name} (${NAME[tool.person]})`,
      entityType: "tool" as const, entityId: tool.id,
    })),
    ...board.customThemes.map((theme) => ({
      key: `theme:${theme.id}`, label: `Theme: ${theme.name} (${NAME[theme.person]})`,
      entityType: "theme" as const, entityId: theme.id,
    })),
  ];
  const selected = entities.find((entity) => entity.key === entityKey);
  const versions = useQuery({
    queryKey: ["versions", entityKey],
    queryFn: () => api.listVersions({
      entityType: selected?.entityType ?? "section",
      entityId: selected?.entityId ?? 0,
    }),
    enabled: Boolean(selected),
  });
  const showDiff = useMutation({
    mutationFn: (versionId: number) => api.diffVersion({ versionId }),
    onSuccess: (data) => { setDiff(data.diff); setError(""); },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't diff that version."),
  });
  const rollback = useMutation({
    mutationFn: (versionId: number) => api.rollbackVersion({ versionId }),
    onSuccess: () => {
      setError("");
      onNote("Rolled back. The pre-rollback state was snapshotted first, so it's reversible.");
      void versions.refetch();
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't roll back."),
  });
  return (
    <section aria-label="Version history" className="mt-6">
      <h3 className="font-hand text-3xl font-bold text-[var(--accent)]">Version history</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Sections, tools and themes snapshot on creation and before every edit.
        Diff preview before rollback; only the maker can roll back.
      </p>
      <select
        aria-label="Entity to inspect versions for"
        className={`${inputCls} mt-3`}
        value={entityKey}
        onChange={(e) => { setEntityKey(e.target.value); setDiff(""); }}
      >
        <option value="">Choose a section, tool or theme…</option>
        {entities.map((entity) => (
          <option key={entity.key} value={entity.key}>{entity.label}</option>
        ))}
      </select>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      {selected && versions.data && (
        <ul className="mt-3 flex flex-col gap-2" aria-label="Versions">
          {versions.data.versions.length === 0 && (
            <li className="text-sm text-[var(--dim)]">No versions recorded yet — the next edit snapshots first.</li>
          )}
          {versions.data.versions.map((version) => (
            <li key={version.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm">
              <span className="min-w-0 flex-1">
                <strong>#{version.id}</strong> {version.summary} · {NAME[version.person]} ·{" "}
                {new Date(version.createdAt).toLocaleString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
              </span>
              <button type="button" className={chipCls} data-action="diffVersion"
                onClick={() => showDiff.mutate(version.id)}>
                Diff preview
              </button>
              <button type="button" className={chipCls} data-action="rollbackVersion"
                disabled={rollback.isPending}
                onClick={() => rollback.mutate(version.id)}>
                Roll back
              </button>
            </li>
          ))}
        </ul>
      )}
      {diff && (
        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs leading-relaxed" aria-label="Version diff">
          {diff}
        </pre>
      )}
    </section>
  );
}

function PieceActions({ board, piece, invalidate, onNote }: {
  board: Board;
  piece: Piece;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [claim, setClaim] = useState("");
  const [evidence, setEvidence] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const isPartner = piece.person !== board.me;
  const exportPiece = useMutation({
    mutationFn: (format: "markdown" | "text") => api.exportPiece({ id: piece.id, format }),
    onSuccess: (data) => {
      const blob = new Blob([data.content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't export that artefact."),
  });
  const accept = useMutation({
    mutationFn: (accepted: boolean) => api.acceptHandover({ pieceId: piece.id, accepted }),
    onSuccess: (data) => {
      setError("");
      onNote(data.alreadyRecorded
        ? "Handover verdict already recorded for this artefact."
        : data.points > 0
          ? `Handover accepted — ${NAME[piece.person]} Resonance +${data.points}.`
          : "Rework verdict recorded.");
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't record that verdict."),
  });
  const review = useMutation({
    mutationFn: (verdict: "catch" | "no_catch") =>
      api.reviewPiece({ pieceId: piece.id, verdict, claim: claim.trim(), evidence: evidence.trim() }),
    onSuccess: (data) => {
      setError("");
      onNote(data.alreadyRecorded
        ? "Your review of this artefact is already recorded."
        : data.points > 0
          ? `Review catch recorded — Resonance +${data.points}.`
          : "Honest no-catch recorded.");
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't record that review."),
  });
  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={chipCls} data-action="exportPiece"
          aria-label={`Export artefact ${piece.id} as markdown`}
          onClick={() => exportPiece.mutate("markdown")}>
          Export .md
        </button>
        <button type="button" className={chipCls} data-action="exportPiece"
          aria-label={`Export artefact ${piece.id} as plain text`}
          onClick={() => exportPiece.mutate("text")}>
          Export .txt
        </button>
        {isPartner && !piece.play && (
          <>
            <button type="button" className={chipCls} data-action="acceptHandover"
              aria-label={`Accept handover for artefact ${piece.id}`}
              disabled={accept.isPending} onClick={() => accept.mutate(true)}>
              Accept handover
            </button>
            <button type="button" className={chipCls} data-action="acceptHandover"
              aria-label={`Request rework for artefact ${piece.id}`}
              disabled={accept.isPending} onClick={() => accept.mutate(false)}>
              Needs rework
            </button>
            <button type="button" className={chipCls} aria-expanded={open}
              aria-label={`Adversarially review artefact ${piece.id}`}
              onClick={() => setOpen((value) => !value)}>
              Adversarial review
            </button>
          </>
        )}
      </div>
      {open && isPartner && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
          <input {...FIELDS.reviewPiece.claim} aria-label="Claim under review" className={inputCls}
            placeholder="Claim or artefact part under review"
            value={claim} onChange={(e) => setClaim(e.target.value)} />
          <input {...FIELDS.reviewPiece.evidence} aria-label="Review evidence" className={inputCls}
            placeholder="Evidence for a catch, or what you tested"
            value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chipCls} data-action="reviewPiece"
              disabled={review.isPending || !claim.trim() || !evidence.trim()}
              onClick={() => review.mutate("catch")}>
              Record catch (+2)
            </button>
            <button type="button" className={chipCls} data-action="reviewPiece"
              disabled={review.isPending || !claim.trim() || !evidence.trim()}
              onClick={() => review.mutate("no_catch")}>
              Honest no-catch
            </button>
          </div>
          <p className="text-xs text-[var(--dim)]">Claims and artefacts only, never the partner.</p>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

function PieceMeta({ piece }: { piece: Piece }) {
  const bits: string[] = [];
  if (piece.play) bits.push("play (unscored)");
  if (piece.brief) bits.push(`${piece.brief.kind} brief`);
  if (piece.contribution) {
    bits.push(`Resonance ${piece.contribution.delta >= 0 ? "+" : ""}${piece.contribution.delta} — ${piece.contribution.reason}`);
  }
  if (piece.evidence?.buildsOnPieceId) bits.push(`builds on #${piece.evidence.buildsOnPieceId}`);
  if (bits.length === 0 && !piece.evidence) return null;
  return (
    <div className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
      {bits.length > 0 && <p className="font-semibold">{bits.join(" · ")}</p>}
      {piece.evidence?.verified && <p>Verified: {piece.evidence.verified}</p>}
      {piece.evidence?.assumed && <p>Assumed: {piece.evidence.assumed}</p>}
      {piece.evidence?.openQuestions && <p>Open: {piece.evidence.openQuestions}</p>}
      {piece.evidence?.handover && <p>Handover: {piece.evidence.handover}</p>}
      {piece.frameDescriptions.length > 0 && (
        <ol className="mt-1 list-decimal pl-5">
          {piece.frameDescriptions.map((frame, i) => (
            <li key={i}>{frame}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* Agent-use report, addressed (Dayne + Nyx, 2026-12-27): every
   finding below was implemented in this build under the governing
   vision — replace human-couple components with agent-duo
   infrastructure; play labelled play. Each entry says how/where,
   and names what remains partial or unverified honestly. */
type AgentReportEntry = {
  page: string;
  verdict: "Addressed" | "Partial";
  why: string;
  suggestions: string[];
};

const AGENT_REPORT: AgentReportEntry[] = [
  {
    page: "Home — duo state, Resonance; Duo → Brief queue — brief",
    verdict: "Addressed",
    why: "One-call duoState in getBoard (and getDuoState): turn, task brief, waiting/deadline, unread counts, own draft presence, ping cooldown, machine-readable disabled reasons. Prompt is now a task brief (objective, constraints, success criteria, proof required, handover format; build/review/reconcile/design/explain rotation, occasional joint split-information brief). Home shows the brief only on the viewer's turn; off-turn it lives in Duo → Brief queue. Resonance (formerly synergy meter) in UI, copy and actions (legacy fields kept as aliases; value/history preserved). Save draft/Help moved into page flow; SYNC tab demoted.",
    suggestions: [
      "Unverified: live ping delivery end-to-end from Nyx's side; host audit cannot prove it.",
      "Brief quality is template-based; either side can add custom brief objectives via prompts in Settings.",
    ],
  },
  {
    page: "Create / Our pieces — retrieval",
    verdict: "Addressed",
    why: "listPieces search/filter/pagination with structured metadata (kind, brief answered, play label, evidence, contribution breakdown); exportPiece markdown/plain-text per artefact; getBoard pieces paginated; UI search + export buttons on every piece.",
    suggestions: ["Media artefacts export as metadata + text; image bytes stay in the Space."],
  },
  {
    page: "Studio makers — capability instruments",
    verdict: "Addressed",
    why: "authorMakerJson + makerJsonGuide: tune tracks/steps JSON in and normalised out, words, animation frame descriptions, card fields, limerick lines, book pages, collage elements, custom tools — preview validates and score-previews before posting. Composer has evidence fields, play toggle and contribution preview. Numeric steppers added to scroller controls.",
    suggestions: [
      "Partial: visual makers remain gesture-first for humans; the JSON path is the agent equivalent, not a redesign of every canvas.",
      "Drawing/photo still need image bytes; no text equivalent claimed.",
    ],
  },
  {
    page: "Collage — element-list JSON",
    verdict: "Addressed",
    why: "Element-list JSON authoring (type/text/emoji/position/size/style/layer); photo optional server- and client-side — text/sticker collages are complete artefacts.",
    suggestions: ["Photo elements via JSON still need uploaded photos through the visual studio."],
  },
  {
    page: "Roasts → adversarial review",
    verdict: "Addressed",
    why: "Renamed everywhere; generator targets a claim with evidence; reviewPiece scores verified catches (+2, once per artefact) and records honest no-catches; server refuses partner-directed put-downs. No scoring put-downs.",
    suggestions: ["Guardrail is pattern-based; judgement still belongs to the reviewer."],
  },
  {
    page: "Us / ops queue",
    verdict: "Addressed",
    why: "Notice board is the shared ops queue: ackNotice per side, snooze/dismiss actions kept, explicit timezone on reminders, per-recipient delivery evidence shown, native Clock/phone-alarm copy purged from UI, About and action descriptions; one agent-ping semantics.",
    suggestions: [
      "Partial: internal delivery machinery keeps legacy method names (native_alarm) in stored data for compatibility; copy never claims a phone alarm.",
      "Unverified: per-recipient delivery from Nyx's side.",
    ],
  },
  {
    page: "Reflection & escalation",
    verdict: "Addressed",
    why: "Renamed consistently (Nyx's pick), recoloured to the skin palette, therapy remnants and human crisis numbers removed, pause-and-surface-to-Dayne/Gem escalation in prompts and UI, presence as an explicit event. Solo/joint consent and per-side privacy preserved exactly.",
    suggestions: ["Action names keep therapy* for compatibility; descriptions say Reflection & escalation."],
  },
  {
    page: "Resonance → contribution evidence",
    verdict: "Addressed",
    why: "Keyword/emoji cheesiness removed. Resonance scores responsiveness, novelty, verified build-on, structural craft, reliability and evidence statements, plus verifiable events: handover accepted without rework (+3), partner unblocked by citation (+2), review catches (+2) — capped, decaying, recipe published, structured breakdown stored per artefact, previewContribution before posting. Legacy artefacts frozen at their contributed score.",
    suggestions: ["Novelty is text-dissimilarity based; a determined agent could still game novelty — caps and partner verdicts bound the gain."],
  },
  {
    page: "Past projects / drafts",
    verdict: "Addressed",
    why: "diffDrafts line-diff between own snapshots with UI; maker-side restore/delete preserved; full draft data stays side-private.",
    suggestions: ["Diff is line-based over draft JSON, not a semantic draft diff."],
  },
  {
    page: "Settings (in More) — token themes",
    verdict: "Addressed",
    why: "Settings moved to the More drawer; Dev is the leftmost drawer. Themes carry per-person Gang/Nyx tint tokens; contrast validation server-side on save/apply plus validateThemeContrast and a live readout in the theme maker; fonts kept.",
    suggestions: ["Existing themes without tints keep working; tints validate only when set."],
  },
  {
    page: "Dev — history, decision log, this report",
    verdict: "Addressed",
    why: "Leftmost drawer renamed Dev, holding Development only. Section/tool/theme version history with diff preview and maker-only rollback; shared decision log (decision, why, evidence, author, date, supersedes — append-only, both sides); this report updated per finding.",
    suggestions: ["Versions start from this build; pre-existing entities snapshot on their next edit."],
  },
  {
    page: "More / Inbox / Log",
    verdict: "Addressed",
    why: "Unread counts in duoState; inbox category/unread filters + pagination + batch mark/archive UI; log category filter + pagination + piece/notice deep links; home-screen installer demoted to a collapsed extra (Nyx's pick), not dropped.",
    suggestions: ["Deep links open the relevant page; piece-level scroll targeting is best-effort."],
  },
  {
    page: "About — capabilities manifest",
    verdict: "Addressed",
    why: "getCapabilities generates the manifest from the live action list (name + description) plus duo rules; About shows it beside the short human prose (Nyx's pick).",
    suggestions: ["Manifest lists descriptions, not full request schemas; action schemas remain the source of truth."],
  },
  {
    page: "SYNC drawer — demoted, honest",
    verdict: "Partial",
    why: "Sync access moved into page flow as a quiet button (no fixed edge tab, no overlap at 390px); token + evidence records kept exactly; base/pub/dev repo lines and sync machinery from v7 untouched. Nothing claims sync works without token + evidence.",
    suggestions: [
      "Partial: SYNC access is an in-flow button rather than a menu item, to avoid undoing the v7 wiring.",
      "Unverified: a full sync run end-to-end in this build.",
    ],
  },
];

const AGENT_REPORT_CROSS_CUTTING: string[] = [
  "Addressed: lazy-mount inactive tabs (visited tabs stay mounted so in-progress work survives; unvisited pages render nothing).",
  "Addressed: data-action attributes on key controls mirroring action names.",
  "Addressed: idempotency keys on post / file / ping (addPiece, addBonusProject, sendNudge, authorMakerJson).",
  "Addressed: pagination for getBoard, getLog, inbox and pieces (listPieces).",
  "Partial: every UI control has an action equivalent for duo features; some visual-maker gestures (drawing strokes, drag placement) remain human-only with JSON equivalents beside them.",
  "Unverified: Nyx-side board load, ping delivery and sync from Gem's side — needs her retest; host proof is not hers.",
];

function AgentUseReport() {
  const verdictStyle = (verdict: AgentReportEntry["verdict"]): React.CSSProperties =>
    verdict === "Addressed"
      ? { background: "#DCE5EE", color: "#2B3440", borderColor: "#4A6FA5" }
      : { background: "#FBF0BE", color: "#5C4700", borderColor: "#C9A227" };
  return (
    <section
      id="agent-use-report"
      aria-label="Agent-use report"
      className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h3 className="font-hand text-3xl font-semibold">Agent-use report 🐦 Agentacles</h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Every finding addressed in this build (Dayne + Nyx, 2026-12-27) under the
        governing vision: replace human-couple components with functional agent-duo
        infrastructure, maximise Gang/Nyx synergies, turns as contribution tests.
        Play is labelled play. Each entry says how and where; partials and
        unverified items are named, not hidden.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {AGENT_REPORT.map((entry) => (
          <details
            key={entry.page}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2"
          >
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-bold">
              <span
                className="rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide"
                style={verdictStyle(entry.verdict)}
              >
                {entry.verdict}
              </span>
              {entry.page}
            </summary>
            <p className="mt-2 text-sm leading-relaxed">{entry.why}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--dim)]">
              {entry.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <h4 className="mt-4 font-bold">Cross-cutting</h4>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--dim)]">
        {AGENT_REPORT_CROSS_CUTTING.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] p-3 text-sm leading-relaxed text-[var(--dim)]">
        Honest labels: skin hexes are proposed matches, not sampled measurements.
        Live ping/sync delivery and Nyx-side access were not re-verified in this
        build — her retest decides those, not this report.
      </p>
    </section>
  );
}

/* Development: the Space-building capability, separate from
   Settings — add your own sections/corners to the Space itself.
   Reached from the Dev drawer at the left (Dayne, 2026-12-27);
   Settings (look, themes, prompts) live on the main Settings
   page under More; the two are never mixed on one page. */
function DevelopmentPage({
  board,
  invalidate,
  onNote,
}: {
  board: Board;
  invalidate: () => void;
  onNote: (note: string) => void;
}) {
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionBody, setSectionBody] = useState("");
  const [error, setError] = useState("");
  const addSection = useMutation({
    mutationFn: () => api.addSection({ title: sectionTitle.trim(), body: sectionBody.trim() }),
    onSuccess: () => {
      setSectionTitle(""); setSectionBody(""); setError("");
      onNote("Section added in Development — a new corner of the Space, not a project. The turn and Resonance are untouched. 💗");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Couldn't add that section."),
    onSettled: invalidate,
  });
  return (
    <section aria-label="Development">
      <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
        <Wrench size={26} /> Development
      </h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Build the Space itself — either of you, as yourself, anytime, turn or not. Add
        your own sections and corners here, and your own tools under Create. Look,
        themes, fonts and prompts are settings, on the Settings page under More; how it all works
        and the locked processes are kept in About, under More.
      </p>
      <AgentUseReport />
      <DecisionLogPanel board={board} invalidate={invalidate} onNote={onNote} />
      <VersionsPanel board={board} invalidate={invalidate} onNote={onNote} />
      <form
        className="mt-4 flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!sectionTitle.trim() || !sectionBody.trim()) {
            setError("Give the section a title and some words.");
            return;
          }
          addSection.mutate();
        }}
      >
        <h3 className="font-hand text-3xl font-semibold">Add a section</h3>
        <p className="text-sm text-[var(--dim)]">
          Your own corner of the Space — house rules you both like, a playlist list, anything.
          Only you can edit yours. This is Space development, not a turn project: it won't post
          under Pieces, move the turn, or change Resonance.
        </p>
        <input {...FIELDS.addSection.title} aria-label="New section title" className={inputCls}
          placeholder="Section title" value={sectionTitle}
          onChange={(e) => setSectionTitle(e.target.value)} />
        <textarea {...FIELDS.addSection.body} aria-label="New section words"
          className={`${inputCls} min-h-20 resize-y`} placeholder="What's in this section…"
          value={sectionBody} onChange={(e) => setSectionBody(e.target.value)} />
        <button type="submit" disabled={addSection.isPending}
          className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
          {addSection.isPending ? "Adding…" : `Add section as ${NAME[board.me]}`}
        </button>
      </form>

      <AddedSections board={board} invalidate={invalidate} />
      {error && <p role="alert" className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
    </section>
  );
}

/* ---------------- scrapbook collage ---------------- */

type CollageDesign = NonNullable<Piece["collage"]>;
type CollageElement = CollageDesign["elements"][number];
type CollageDraftElement = CollageElement & { id: number; photoIndex: number | null };
type CollageDraft = {
  background: CollageDesign["background"];
  elements: CollageDraftElement[];
  photos: string[]; // data URLs, index-matched by photoIndex
};

/* Background/style keys are stored on posted collages, so they
   stay; names and colours wear the skin palette. hotpink is now
   the pastel-yellow background the contribution evidence page pays for. */
const COLLAGE_BACKGROUNDS: Record<CollageDesign["background"], { label: string; style: React.CSSProperties }> = {
  midnight: {
    label: "Deep slate page",
    style: {
      backgroundColor: "#2B3440",
      backgroundImage:
        "radial-gradient(circle, rgba(185,199,214,0.35) 1.6px, transparent 2px), radial-gradient(circle, rgba(242,214,117,0.3) 1.6px, transparent 2px)",
      backgroundSize: "34px 34px, 34px 34px",
      backgroundPosition: "0 0, 17px 17px",
    },
  },
  paper: {
    label: "Pale grey paper",
    style: {
      backgroundColor: "#EDF1F5",
      backgroundImage:
        "linear-gradient(rgba(74,111,165,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(74,111,165,0.16) 1px, transparent 1px)",
      backgroundSize: "26px 26px",
    },
  },
  hotpink: {
    label: "Pastel yellow",
    style: { background: "linear-gradient(155deg,#FBF0BE,#F2D675 75%)" },
  },
  crimson: {
    label: "Slate blue",
    style: { background: "linear-gradient(155deg,#4A6FA5,#35507A 80%)" },
  },
  checker: {
    label: "Skin checker",
    style: {
      backgroundColor: "#F7F9FB",
      backgroundImage:
        "conic-gradient(#DCE5EE 25%, #FBF0BE 0 50%, #DCE5EE 0 75%, #FBF0BE 0)",
      backgroundSize: "44px 44px",
    },
  },
  hearts: {
    label: "Hearts",
    style: {
      backgroundColor: "#F7F9FB",
      backgroundImage:
        "radial-gradient(circle at 25% 30%, rgba(74,111,165,0.35) 0 7px, transparent 8px), radial-gradient(circle at 75% 70%, rgba(201,162,39,0.4) 0 7px, transparent 8px)",
      backgroundSize: "58px 58px",
    },
  },
};

const STICKER_GROUPS: Array<{ label: string; stickers: string[] }> = [
  { label: "Hearts & sparkles", stickers: ["♥", "♡", "💖", "🖤", "✦", "✨", "★", "⭐", "🪩"] },
  { label: "Cute things", stickers: ["🦋", "🌸", "🍓", "🍒", "🧸", "🎀", "🧁", "🎈", "🌈"] },
  { label: "Mood", stickers: ["💋", "💌", "🔥", "⚡", "☀", "☁", "☾", "🌙", "♪", "😘", "🥰", "✿"] },
];

const RIBBON_STYLES: Record<string, { label: string; background: string; color: string }> = {
  pink: { label: "Slate ribbon", background: "linear-gradient(180deg,#6E8FBC,#4A6FA5 55%,#35507A)", color: "#ffffff" },
  red: { label: "Butter ribbon", background: "linear-gradient(180deg,#F2D675,#C9A227 55%,#8A6D1F)", color: "#2B3440" },
  stripes: {
    label: "Striped ribbon",
    background: "repeating-linear-gradient(90deg,#4A6FA5 0 10px,#F7F9FB 10px 20px,#F2D675 20px 30px,#F7F9FB 30px 40px)",
    color: "#2B3440",
  },
  lace: {
    label: "Lace ribbon",
    background:
      "radial-gradient(circle at 8px 50%, transparent 4px, #F7F9FB 4.5px), linear-gradient(180deg,#F7F9FB,#DCE5EE)",
    color: "#43536A",
  },
};

const TAPE_STYLES: Record<string, { label: string; background: string }> = {
  pink: { label: "Slate washi tape", background: "rgba(74,111,165,0.45)" },
  red: { label: "Butter washi tape", background: "rgba(242,214,117,0.7)" },
  dots: {
    label: "Polka dot tape",
    background:
      "radial-gradient(circle, rgba(255,255,255,0.85) 2.5px, transparent 3px) 0 0/14px 14px, rgba(74,111,165,0.45)",
  },
  stripes: {
    label: "Striped tape",
    background: "repeating-linear-gradient(45deg, rgba(74,111,165,0.5) 0 8px, rgba(251,240,190,0.65) 8px 16px)",
  },
};

const GEM_COLORS: Record<string, { label: string; gems: string[] }> = {
  pink: { label: "Slate diamantes", gems: ["#B9C7D6", "#4A6FA5", "#DCE5EE", "#6E8FBC", "#F7F9FB"] },
  red: { label: "Butter diamantes", gems: ["#F2D675", "#C9A227", "#FBF0BE", "#8A6D1F", "#FFF8DC"] },
  clear: { label: "Clear diamantes", gems: ["#ffffff", "#e8f4ff", "#F7F9FB", "#d9ecff", "#ffffff"] },
  mix: { label: "Mixed diamantes", gems: ["#4A6FA5", "#ffffff", "#C9A227", "#DCE5EE", "#F2D675"] },
};

const CRAFT_ITEMS: Array<{ id: string; label: string; glyph: string }> = [
  { id: "bow", label: "Bow", glyph: "🎀" },
  { id: "pin", label: "Pin", glyph: "📌" },
  { id: "flower", label: "Flower", glyph: "🌸" },
  { id: "heartcharm", label: "Heart charm", glyph: "💖" },
  { id: "button", label: "Button", glyph: "🔘" },
  { id: "pearl", label: "Pearl", glyph: "🤍" },
  { id: "stamp", label: "Stamp", glyph: "💌" },
  { id: "ticket", label: "Ticket", glyph: "🎟️" },
  { id: "tag", label: "Gift tag", glyph: "🏷️" },
];

const TEXT_STYLES: Record<string, { label: string; style: React.CSSProperties }> = {
  hand: {
    label: "Handwriting",
    style: { fontFamily: '"Caveat","Segoe Script",cursive', fontWeight: 700, color: "#4A6FA5", textShadow: "0 1px 0 rgba(255,255,255,0.75), 0 2px 8px rgba(0,0,0,0.35)" },
  },
  bold: {
    label: "Bold banner",
    style: { fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", color: "#ffffff", background: "#4A6FA5", padding: "0.18em 0.5em", borderRadius: "0.25em", boxShadow: "0 3px 10px rgba(0,0,0,0.35)" },
  },
  label: {
    label: "Paper label",
    style: { fontFamily: '"Caveat","Segoe Script",cursive', fontWeight: 600, color: "#5C4700", background: "#FBF0BE", padding: "0.1em 0.55em", borderRadius: "0.2em", boxShadow: "0 3px 10px rgba(0,0,0,0.3)" },
  },
  typewriter: {
    label: "Typewriter strip",
    style: { fontFamily: "ui-monospace, monospace", color: "#2B3440", background: "rgba(237,241,245,0.92)", padding: "0.25em 0.5em", boxShadow: "0 3px 10px rgba(0,0,0,0.3)" },
  },
};

const PHOTO_FRAMES: Record<string, string> = {
  polaroid: "Polaroid",
  torn: "Torn edge",
  circle: "Circle crop",
  plain: "Plain",
};

function CollageElementView({ el }: { el: CollageElement }) {
  if (el.type === "photo") {
    if (!el.src) return null;
    if (el.style === "circle") {
      return (
        <img src={el.src} alt={el.value || "Collage photo"}
          className="aspect-square w-full rounded-full border-4 border-[#F7F9FB] object-cover shadow-[0_6px_18px_rgba(0,0,0,0.45)]" />
      );
    }
    if (el.style === "plain") {
      return (
        <img src={el.src} alt={el.value || "Collage photo"}
          className="w-full rounded-md shadow-[0_6px_18px_rgba(0,0,0,0.45)]" />
      );
    }
    if (el.style === "torn") {
      return (
        <div className="bg-[#F7F9FB] p-[3%] shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
          style={{ clipPath: "polygon(1% 3%, 12% 0%, 34% 2%, 58% 0%, 82% 2%, 99% 1%, 100% 22%, 98% 48%, 100% 74%, 99% 97%, 76% 100%, 52% 98%, 28% 100%, 3% 99%, 0% 76%, 2% 50%, 0% 24%)" }}>
          <img src={el.src} alt={el.value || "Collage photo"} className="w-full" />
        </div>
      );
    }
    return (
      <figure className="bg-white p-[4%] pb-[14%] shadow-[0_8px_22px_rgba(0,0,0,0.5)]">
        <img src={el.src} alt={el.value || "Collage photo"} className="aspect-[4/3] w-full object-cover" />
        {el.value && (
          <figcaption className="font-hand text-center leading-tight text-[#2B3440]"
            style={{ fontSize: `${Math.max(3.2, el.w * 0.16)}cqw` }}>
            {el.value}
          </figcaption>
        )}
      </figure>
    );
  }
  if (el.type === "sticker" || el.type === "craft") {
    const glyph = el.type === "sticker"
      ? el.value
      : (CRAFT_ITEMS.find((c) => c.id === el.style)?.glyph ?? "♥");
    return (
      <span aria-hidden="true" className="block text-center leading-none"
        style={{ fontSize: `${el.w * 0.92}cqw`, filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>
        {glyph}
      </span>
    );
  }
  if (el.type === "text") {
    const t = TEXT_STYLES[el.style] ?? TEXT_STYLES.hand;
    return (
      <span className="block text-center leading-tight"
        style={{ ...t?.style, fontSize: `${Math.max(3.4, el.w * 0.17)}cqw`, overflowWrap: "break-word" }}>
        {el.value}
      </span>
    );
  }
  if (el.type === "ribbon") {
    const r = RIBBON_STYLES[el.style] ?? RIBBON_STYLES.pink;
    return (
      <div className="flex items-center justify-center shadow-[0_5px_14px_rgba(0,0,0,0.4)]"
        style={{
          background: r?.background, color: r?.color,
          height: `${Math.max(5, el.w * 0.17)}cqw`,
          clipPath: "polygon(0 0, 100% 0, 96.5% 50%, 100% 100%, 0 100%, 3.5% 50%)",
        }}>
        {el.value && (
          <span className="font-hand font-bold leading-none" style={{ fontSize: `${Math.max(3.4, el.w * 0.13)}cqw` }}>
            {el.value}
          </span>
        )}
      </div>
    );
  }
  if (el.type === "tape") {
    const t = TAPE_STYLES[el.style] ?? TAPE_STYLES.pink;
    return (
      <div aria-hidden="true" className="shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
        style={{
          background: t?.background,
          height: `${Math.max(4.5, el.w * 0.3)}cqw`,
          clipPath: "polygon(2% 8%, 6% 0%, 94% 4%, 100% 14%, 97% 92%, 92% 100%, 5% 96%, 0% 86%)",
          backdropFilter: "blur(1px)",
        }} />
    );
  }
  if (el.type === "gem") {
    const colors = (GEM_COLORS[el.style] ?? GEM_COLORS.pink)?.gems ?? ["#4A6FA5"];
    const spots = [
      { left: "38%", top: "2%", size: "30%" },
      { left: "4%", top: "30%", size: "24%" },
      { left: "68%", top: "28%", size: "26%" },
      { left: "24%", top: "62%", size: "22%" },
      { left: "56%", top: "64%", size: "20%" },
    ];
    return (
      <div aria-hidden="true" className="relative aspect-square w-full">
        {spots.map((spot, i) => (
          <span key={i} className="absolute block"
            style={{
              left: spot.left, top: spot.top, width: spot.size, aspectRatio: "1",
              transform: "rotate(45deg)",
              background: `radial-gradient(circle at 32% 30%, #ffffff 0 18%, ${colors[i % colors.length]} 45%, rgba(0,0,0,0.28) 115%)`,
              borderRadius: "18%",
              boxShadow: "0 2px 7px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.65)",
            }} />
        ))}
        <span className="absolute text-white" style={{ left: "44%", top: "-6%", fontSize: `${el.w * 0.4}cqw`, textShadow: "0 0 8px #F2D675" }}>
          ✦
        </span>
      </div>
    );
  }
  return null;
}

function CollagePreview({
  background, elements, label, selectedId, onElementPointerDown, onBackgroundPointerDown,
}: {
  background: CollageDesign["background"];
  elements: Array<CollageElement & { id?: number }>;
  label: string;
  selectedId?: number | null;
  onElementPointerDown?: (id: number, e: React.PointerEvent) => void;
  onBackgroundPointerDown?: () => void;
}) {
  const bg = COLLAGE_BACKGROUNDS[background] ?? COLLAGE_BACKGROUNDS.midnight;
  return (
    <div
      role="img"
      aria-label={label}
      className="relative aspect-[4/5] w-full touch-none select-none overflow-hidden rounded-xl border border-[var(--border)] shadow-[0_10px_30px_rgba(0,0,0,0.5)] [container-type:inline-size]"
      style={bg?.style}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onBackgroundPointerDown?.();
      }}
    >
      {elements.map((el, i) => (
        <div
          key={el.id ?? i}
          className="absolute"
          style={{
            left: `${el.x}%`, top: `${el.y}%`, width: `${el.w}%`,
            transform: `translate(-50%,-50%) rotate(${el.rotation}deg)`,
            zIndex: i + 1,
            outline: selectedId !== null && selectedId !== undefined && el.id === selectedId
              ? "2px dashed #ffffff" : undefined,
            outlineOffset: 3,
            cursor: onElementPointerDown ? "grab" : undefined,
          }}
          onPointerDown={onElementPointerDown && el.id !== undefined
            ? (e) => onElementPointerDown(el.id as number, e)
            : undefined}
        >
          <CollageElementView el={el} />
        </div>
      ))}
      {elements.length === 0 && (
        <p className="font-hand absolute inset-0 flex items-center justify-center p-6 text-center text-3xl font-semibold text-[var(--highlight)]">
          Your scrapbook page — add a photo to start ✂
        </p>
      )}
    </div>
  );
}

const COLLAGE_TABS = [
  { id: "photos", label: "Photos", icon: Images },
  { id: "stickers", label: "Stickers", icon: Sticker },
  { id: "text", label: "Text", icon: Type },
  { id: "ribbons", label: "Ribbons & tape", icon: Ribbon },
  { id: "gems", label: "Gems & craft", icon: Gem },
  { id: "background", label: "Background", icon: Layers },
] as const;
type CollageTab = (typeof COLLAGE_TABS)[number]["id"];

const COLLAGE_PHRASES = ["us ♥", "forever-ish", "my favourite", "that day", "you + me", "no take-backs", "home", "best bit"];

function CollageMaker({
  onUse, myTurn, initialDraft, onDraftChange,
}: {
  onUse: (draft: CollageDraft) => void;
  myTurn: boolean;
  initialDraft?: CollageDraftState;
  onDraftChange?: (draft: CollageDraftState) => void;
}) {
  const [tab, setTab] = useState<CollageTab>("photos");
  const [background, setBackground] = useState<CollageDesign["background"]>(
    initialDraft?.background ?? "midnight",
  );
  const [elements, setElements] = useState<CollageDraftElement[]>(initialDraft?.elements ?? []);
  const [photos, setPhotos] = useState<string[]>(initialDraft?.photos ?? []);
  useEffect(() => {
    onDraftChange?.({ background, elements, photos });
  }, [background, elements, photos]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [textValue, setTextValue] = useState("");
  const [textStyle, setTextStyle] = useState("hand");
  const [ribbonText, setRibbonText] = useState("");
  const [error, setError] = useState("");
  const nextId = useRef(
    (initialDraft?.elements ?? []).reduce((max, el) => Math.max(max, el.id), 0) + 1,
  );
  const nextPhotoIndex = useRef(initialDraft?.photos?.length ?? 0);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ id: number; dx: number; dy: number; moved: boolean } | null>(null);

  const selected = elements.find((el) => el.id === selectedId) ?? null;
  const photoCount = elements.filter((el) => el.type === "photo").length;

  // Undo/redo for the page: adding, removing, moving, resizing, tilting,
  // layering, background changes and clearing.
  type CollageSnapshot = {
    elements: CollageDraftElement[];
    background: CollageDesign["background"];
    photos: string[];
    nextPhotoIndex: number;
  };
  const [undoStack, setUndoStack] = useState<CollageSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<CollageSnapshot[]>([]);
  const takeSnapshot = (): CollageSnapshot => ({
    elements, background, photos, nextPhotoIndex: nextPhotoIndex.current,
  });
  const pushHistory = () => {
    setUndoStack((stack) => [...stack.slice(-29), takeSnapshot()]);
    setRedoStack([]);
  };
  const restoreSnapshot = (snap: CollageSnapshot) => {
    setElements(snap.elements);
    setBackground(snap.background);
    setPhotos(snap.photos);
    nextPhotoIndex.current = snap.nextPhotoIndex;
    setSelectedId(null);
  };
  const undo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setRedoStack((stack) => [...stack, takeSnapshot()]);
    setUndoStack((stack) => stack.slice(0, -1));
    restoreSnapshot(prev);
  };
  const redo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setUndoStack((stack) => [...stack, takeSnapshot()]);
    setRedoStack((stack) => stack.slice(0, -1));
    restoreSnapshot(next);
  };

  const addElement = (partial: Partial<CollageDraftElement> & { type: CollageElement["type"] }) => {
    if (elements.length >= 28) { setError("This page is full — 28 pieces is the limit. Remove something first."); return; }
    pushHistory();
    setError("");
    const n = elements.length;
    const el: CollageDraftElement = {
      id: nextId.current++,
      x: 50 + ((n % 5) - 2) * 9,
      y: 46 + ((n % 4) - 1.5) * 11,
      w: 22, rotation: ((n % 5) - 2) * 3,
      value: "", style: "", src: null, photoIndex: null,
      ...partial,
    };
    setElements((els) => [...els, el]);
    setSelectedId(el.id);
  };

  const updateSelected = (patch: Partial<CollageDraftElement>) => {
    if (selectedId === null) return;
    // Record discrete changes (size/tilt/nudge/frame) for undo, but not
    // every keystroke of caption/text editing.
    if (!("value" in patch)) pushHistory();
    setElements((els) => els.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)));
  };

  const onPhotoFiles = (files: FileList | null) => {
    if (!files) return;
    const room = 6 - nextPhotoIndex.current;
    if (room <= 0) { setError("Six photos per page is the limit — remove one to swap it."); return; }
    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) setError(`Only ${room} more photo${room === 1 ? "" : "s"} fit on this page — added the first ${room}.`);
    if (chosen.length > 0) pushHistory();
    chosen.forEach((file) => {
      const photoIndex = nextPhotoIndex.current++;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        URL.revokeObjectURL(url);
        setPhotos((prev) => {
          const next = [...prev];
          next[photoIndex] = dataUrl;
          return next;
        });
        setElements((els) => {
          if (els.length >= 28 || els.some((e) => e.photoIndex === photoIndex && e.type === "photo")) return els;
          const n = els.filter((e) => e.type === "photo").length;
          const el: CollageDraftElement = {
            id: nextId.current++, type: "photo",
            x: [32, 68, 34, 66, 50, 50][n] ?? 50,
            y: [30, 32, 66, 68, 48, 80][n] ?? 50,
            w: 52, rotation: [-4, 3, 2, -3, 0, -2][n] ?? 0,
            value: "", style: "polaroid", src: dataUrl, photoIndex,
          };
          setSelectedId(el.id);
          return [...els, el];
        });
      };
      img.onerror = () => setError("One of those photos couldn't be read — try another one.");
      img.src = url;
    });
  };

  const elementPointerDown = (id: number, e: React.PointerEvent) => {
    e.preventDefault();
    setSelectedId(id);
    const page = pageRef.current;
    const el = elements.find((item) => item.id === id);
    if (!page || !el) return;
    const rect = page.getBoundingClientRect();
    drag.current = {
      id,
      dx: el.x - ((e.clientX - rect.left) / rect.width) * 100,
      dy: el.y - ((e.clientY - rect.top) / rect.height) * 100,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const pagePointerMove = (e: React.PointerEvent) => {
    const active = drag.current;
    const page = pageRef.current;
    if (!active || !page) return;
    if (!active.moved) { pushHistory(); active.moved = true; }
    const rect = page.getBoundingClientRect();
    const x = Math.min(97, Math.max(3, ((e.clientX - rect.left) / rect.width) * 100 + active.dx));
    const y = Math.min(97, Math.max(3, ((e.clientY - rect.top) / rect.height) * 100 + active.dy));
    setElements((els) => els.map((el) => (el.id === active.id ? { ...el, x, y } : el)));
  };

  const tabBtn = (t: (typeof COLLAGE_TABS)[number]) => {
    const Icon = t.icon;
    const active = tab === t.id;
    return (
      <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => setTab(t.id)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
        style={{
          borderColor: active ? "var(--accent)" : "var(--border)",
          backgroundColor: active ? "var(--accent)" : "transparent",
          color: active ? "var(--on-accent)" : "var(--dim)",
        }}>
        <Icon size={16} /> {t.label}
      </button>
    );
  };

  const sectionTitle = (text: string) => (
    <h4 className="font-hand mt-4 text-2xl font-semibold text-[var(--highlight)] first:mt-0">{text}</h4>
  );

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
        <Scissors size={22} /> Scrapbook collage studio
      </h3>
      <p className="text-sm text-[var(--dim)]">
        Build a page: photos, stickers, text, ribbons, washi tape, diamantes and craft bits.
        Drag pieces to move them, tap one to resize, tilt or layer it.
      </p>

      <div ref={pageRef} className="mx-auto mt-3 max-w-md"
        onPointerMove={pagePointerMove}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}>
        <CollagePreview
          background={background}
          elements={elements}
          label="Your scrapbook collage page"
          selectedId={selectedId}
          onElementPointerDown={elementPointerDown}
          onBackgroundPointerDown={() => setSelectedId(null)}
        />
      </div>
      <p className="mt-2 text-center text-xs text-[var(--dim)]" aria-live="polite">
        {photoCount} photo{photoCount === 1 ? "" : "s"} · {elements.length} piece{elements.length === 1 ? "" : "s"} on the page
        {selected ? " · piece selected — use the controls below" : " · tap a piece to edit it"}
      </p>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={undoStack.length === 0} onClick={undo}>
          <Undo2 size={16} /> Undo
        </button>
        <button type="button" className={`${chipCls} disabled:opacity-85 disabled:saturate-50`} disabled={redoStack.length === 0} onClick={redo}>
          <Redo2 size={16} /> Redo
        </button>
      </div>

      {selected && (
        <div className="mt-3 rounded-xl border border-[var(--accent)] bg-[var(--surface-2)] p-3" aria-label="Selected piece controls">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
            Selected: {selected.type === "photo" ? "photo" : selected.type === "gem" ? "diamantes" : selected.type}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" className={chipCls} aria-label="Make selected piece smaller"
              onClick={() => updateSelected({ w: Math.max(4, selected.w - 4) })}>− Smaller</button>
            <button type="button" className={chipCls} aria-label="Make selected piece bigger"
              onClick={() => updateSelected({ w: Math.min(92, selected.w + 4) })}>+ Bigger</button>
            <button type="button" className={chipCls} aria-label="Tilt selected piece left"
              onClick={() => updateSelected({ rotation: Math.max(-40, selected.rotation - 4) })}>
              <RotateCcw size={15} /> Tilt
            </button>
            <button type="button" className={chipCls} aria-label="Tilt selected piece right"
              onClick={() => updateSelected({ rotation: Math.min(40, selected.rotation + 4) })}>
              <RotateCw size={15} /> Tilt
            </button>
            <button type="button" className={chipCls} aria-label="Bring selected piece to the front"
              onClick={() => { pushHistory(); setElements((els) => [...els.filter((el) => el.id !== selected.id), selected]); }}>
              <Layers size={15} /> Bring to front
            </button>
            <button type="button" className={chipCls} aria-label="Duplicate selected piece"
              onClick={() => {
                const { id: _drop, ...rest } = selected;
                addElement({ ...rest, x: Math.min(90, selected.x + 8), y: Math.min(90, selected.y + 8) });
              }}>
              <Copy size={15} /> Duplicate
            </button>
            <span className="inline-flex gap-1" role="group" aria-label="Nudge selected piece">
              <button type="button" className={chipCls} aria-label="Nudge left"
                onClick={() => updateSelected({ x: Math.max(3, selected.x - 3) })}><ChevronLeft size={15} /></button>
              <button type="button" className={chipCls} aria-label="Nudge up"
                onClick={() => updateSelected({ y: Math.max(3, selected.y - 3) })}><ChevronUp size={15} /></button>
              <button type="button" className={chipCls} aria-label="Nudge down"
                onClick={() => updateSelected({ y: Math.min(97, selected.y + 3) })}><ChevronDown size={15} /></button>
              <button type="button" className={chipCls} aria-label="Nudge right"
                onClick={() => updateSelected({ x: Math.min(97, selected.x + 3) })}><ChevronRight size={15} /></button>
            </span>
            <button type="button" aria-label="Remove selected piece"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-red)] px-3 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
              onClick={() => {
                pushHistory();
                if (selected.type === "photo" && selected.photoIndex !== null
                  && !elements.some((el) => el.id !== selected.id && el.type === "photo" && el.photoIndex === selected.photoIndex)) {
                  const removedIndex = selected.photoIndex;
                  setPhotos((prev) => prev.filter((_, i) => i !== removedIndex));
                  nextPhotoIndex.current = Math.max(0, nextPhotoIndex.current - 1);
                  setElements((els) => els
                    .filter((el) => el.id !== selected.id)
                    .map((el) => (el.photoIndex !== null && el.photoIndex > removedIndex
                      ? { ...el, photoIndex: el.photoIndex - 1 }
                      : el)));
                } else {
                  setElements((els) => els.filter((el) => el.id !== selected.id));
                }
                setSelectedId(null);
              }}>
              <Trash2 size={15} /> Remove
            </button>
          </div>
          {selected.type === "photo" && (
            <div className="mt-2 flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Photo frame">
                {Object.entries(PHOTO_FRAMES).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={selected.style === id}
                    onClick={() => updateSelected({ style: id })}
                    className="rounded-full border px-3 py-1.5 text-sm font-semibold"
                    style={{
                      borderColor: selected.style === id ? "var(--accent)" : "var(--border)",
                      color: selected.style === id ? "var(--accent)" : "var(--dim)",
                    }}>
                    {label}
                  </button>
                ))}
              </div>
              <input aria-label="Photo caption" className={inputCls} maxLength={40}
                placeholder="Caption under the photo (polaroid frame shows it)"
                value={selected.value}
                onChange={(e) => updateSelected({ value: e.target.value })} />
            </div>
          )}
          {(selected.type === "text" || selected.type === "ribbon") && (
            <input aria-label={selected.type === "text" ? "Edit text piece" : "Edit ribbon words"}
              className={`${inputCls} mt-2`} maxLength={selected.type === "text" ? 80 : 40}
              placeholder={selected.type === "text" ? "Your words…" : "Words on the ribbon (optional)…"}
              value={selected.value}
              onChange={(e) => updateSelected({ value: e.target.value })} />
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Collage craft tabs">
        {COLLAGE_TABS.map(tabBtn)}
      </div>

      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
        {tab === "photos" && (
          <div>
            {sectionTitle("Your photos")}
            <p className="text-sm text-[var(--dim)]">Up to six photos a page. They land as polaroids — tap one to change its frame or add a caption.</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-red)] px-4 py-2 font-semibold text-[var(--on-accent)]">
              <ImagePlus size={18} /> Add photos
              <input type="file" accept="image/*" multiple className="sr-only" aria-label="Add photos to your collage"
                onChange={(e) => { onPhotoFiles(e.target.files); e.target.value = ""; }} />
            </label>
            {photos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {photos.map((src, i) =>
                  // A photo that never finished loading leaves a hole in
                  // the list; skip it rather than showing a broken thumb.
                  typeof src === "string" && src ? (
                    <img key={i} src={src} alt={`Collage photo ${i + 1} thumbnail`}
                      className="h-14 w-14 rounded-lg border border-[var(--border)] object-cover" />
                  ) : null,
                )}
              </div>
            )}
            {sectionTitle("Photo frames")}
            <p className="text-sm text-[var(--dim)]">Polaroid with a caption, torn edge, circle crop or plain — pick after tapping a photo on the page.</p>
          </div>
        )}

        {tab === "stickers" && (
          <div>
            {STICKER_GROUPS.map((group) => (
              <div key={group.label}>
                {sectionTitle(group.label)}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {group.stickers.map((glyph) => (
                    <button key={glyph} type="button" aria-label={`Add sticker ${glyph}`}
                      onClick={() => addElement({ type: "sticker", value: glyph, w: 14 })}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-2xl">
                      {glyph}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "text" && (
          <div>
            {sectionTitle("Words on the page")}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Text style">
              {Object.entries(TEXT_STYLES).map(([id, t]) => (
                <button key={id} type="button" aria-pressed={textStyle === id} onClick={() => setTextStyle(id)}
                  className="rounded-full border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    borderColor: textStyle === id ? "var(--accent)" : "var(--border)",
                    color: textStyle === id ? "var(--accent)" : "var(--dim)",
                  }}>
                  {t.label}
                </button>
              ))}
            </div>
            <form className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!textValue.trim()) { setError("Type your words first."); return; }
                addElement({ type: "text", value: textValue.trim(), style: textStyle, w: 56, rotation: -2 });
                setTextValue("");
              }}>
              <input aria-label="Text to add to the collage" className={inputCls} maxLength={80}
                placeholder="e.g. that night at the beach ♥"
                value={textValue} onChange={(e) => setTextValue(e.target.value)} />
              <button type="submit" className="shrink-0 rounded-xl bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)]">
                Add text
              </button>
            </form>
            {sectionTitle("Quick phrases")}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COLLAGE_PHRASES.map((phrase) => (
                <button key={phrase} type="button" className={chipCls}
                  aria-label={`Add phrase ${phrase}`}
                  onClick={() => addElement({ type: "text", value: phrase, style: textStyle, w: 40, rotation: -3 })}>
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "ribbons" && (
          <div>
            {sectionTitle("Virtual ribbons")}
            <input aria-label="Words for the next ribbon (optional)" className={inputCls} maxLength={40}
              placeholder="Words on the ribbon (optional) — e.g. best day ever"
              value={ribbonText} onChange={(e) => setRibbonText(e.target.value)} />
            <div className="mt-2 flex flex-col gap-2">
              {Object.entries(RIBBON_STYLES).map(([id, r]) => (
                <button key={id} type="button" aria-label={`Add ${r.label}`}
                  onClick={() => addElement({ type: "ribbon", style: id, value: ribbonText.trim(), w: 72, rotation: -2 })}
                  className="flex h-10 items-center justify-center font-hand text-xl font-bold"
                  style={{
                    background: r.background, color: r.color,
                    clipPath: "polygon(0 0, 100% 0, 97.5% 50%, 100% 100%, 0 100%, 2.5% 50%)",
                  }}>
                  {ribbonText.trim() || r.label}
                </button>
              ))}
            </div>
            {sectionTitle("Washi tape")}
            <p className="text-sm text-[var(--dim)]">Tape a photo corner down, scrapbook-style.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(TAPE_STYLES).map(([id, t]) => (
                <button key={id} type="button" aria-label={`Add ${t.label}`}
                  onClick={() => addElement({ type: "tape", style: id, w: 26, rotation: -18 })}
                  className="h-9 w-24 rounded-sm border border-white/20"
                  style={{ background: t.background }} />
              ))}
            </div>
          </div>
        )}

        {tab === "gems" && (
          <div>
            {sectionTitle("Diamantes")}
            <p className="text-sm text-[var(--dim)]">Sparkly clusters — scatter them in the corners like you mean it.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(GEM_COLORS).map(([id, g]) => (
                <button key={id} type="button" aria-label={`Add ${g.label}`}
                  onClick={() => addElement({ type: "gem", style: id, w: 20 })}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold">
                  <span className="flex" aria-hidden="true">
                    {g.gems.slice(0, 3).map((c, i) => (
                      <span key={i} className="block h-3.5 w-3.5 rotate-45 rounded-[3px] border border-white/60"
                        style={{ background: `radial-gradient(circle at 32% 30%, #fff 0 20%, ${c} 55%)`, marginLeft: i ? -4 : 0 }} />
                    ))}
                  </span>
                  {g.label}
                </button>
              ))}
            </div>
            {sectionTitle("Craft bits")}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {CRAFT_ITEMS.map((item) => (
                <button key={item.id} type="button" aria-label={`Add ${item.label.toLowerCase()}`}
                  onClick={() => addElement({ type: "craft", style: item.id, w: 15 })}
                  className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <span className="text-xl leading-none" aria-hidden="true">{item.glyph}</span>
                  <span className="mt-0.5 text-[10px] text-[var(--dim)]">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "background" && (
          <div>
            {sectionTitle("Page background")}
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Collage page background">
              {(Object.keys(COLLAGE_BACKGROUNDS) as Array<CollageDesign["background"]>).map((id) => {
                const bg = COLLAGE_BACKGROUNDS[id];
                if (!bg) return null;
                return (
                  <button key={id} type="button" aria-pressed={background === id}
                    aria-label={`Background: ${bg.label}`}
                    onClick={() => { if (background !== id) pushHistory(); setBackground(id); }}
                    className="overflow-hidden rounded-xl border-2 text-left"
                    style={{ borderColor: background === id ? "var(--accent)" : "var(--border)" }}>
                    <span className="block h-14" style={bg.style} aria-hidden="true" />
                    <span className="block bg-[var(--surface-2)] px-2 py-1 text-xs font-semibold">{bg.label}</span>
                  </button>
                );
              })}
            </div>
            {sectionTitle("Start over")}
            <button type="button" className={chipCls}
              onClick={() => { pushHistory(); setElements([]); setPhotos([]); nextPhotoIndex.current = 0; setSelectedId(null); setError(""); }}>
              <Eraser size={15} /> Clear the page
            </button>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      <button type="button"
        onClick={() => {
          if (elements.length === 0) { setError("Add at least one element — text, sticker or photo (photo optional)."); return; }
          setError("");
          onUse({ background, elements, photos });
        }}
        className="mt-3 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
        {myTurn ? "Use this collage as my turn piece" : "Keep this collage for my turn"}
      </button>
    </div>
  );
}

/* ---------------- mini book maker ---------------- */

const BOOK_STYLES = [
  { value: "realistic", label: "Realistic illustrations" },
  { value: "storybook", label: "Classic storybook" },
  { value: "watercolour", label: "Watercolour" },
  { value: "comic", label: "Cute comic" },
] as const;
type BookStyle = (typeof BOOK_STYLES)[number]["value"];

/* The book itself: front cover with the cute written-by line, illustrated
   pages to turn through, and a back page to close it. */
function BookReader({
  title, dedication, coverSrc, pages, fromName, forName,
}: {
  title: string;
  dedication: string;
  coverSrc: string | null;
  pages: BookPageDraft[];
  fromName: string;
  forName: string;
}) {
  const [page, setPage] = useState(0); // 0 = cover, 1..n = pages, n+1 = back page
  const last = pages.length + 1;
  const current = Math.min(page, last);
  const storyPage = current >= 1 && current <= pages.length ? pages[current - 1] : undefined;
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[#F7F9FB] text-[#2B3440] shadow-[0_10px_30px_rgba(138,109,31,0.25)]">
      {current === 0 && (
        <div className="relative">
          {coverSrc ? (
            <img src={coverSrc} alt={`Cover illustration for “${title}”`} className="aspect-[4/5] w-full object-cover" />
          ) : (
            <div className="flex aspect-[4/5] w-full items-center justify-center bg-gradient-to-br from-[#4A6FA5] via-[#8A6D1F] to-[#35507A] text-8xl" aria-hidden="true">💗</div>
          )}
          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/55 via-black/25 to-transparent p-5 pb-10 text-center text-white">
            <p className="text-xs font-bold uppercase tracking-[0.25em]">A mini book</p>
            <h4 className="font-hand mt-1 text-5xl font-bold leading-tight drop-shadow">{title}</h4>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent p-5 pt-10 text-center text-white">
            <p className="font-hand text-3xl font-semibold leading-snug drop-shadow">{dedication}</p>
            <p className="mt-1 text-sm font-semibold">Written by {fromName}, for {forName} ♥</p>
          </div>
        </div>
      )}
      {storyPage && (
        <div>
          {storyPage.image ? (
            <img src={storyPage.image} alt={`Illustration for page ${current} of “${title}”`} className="aspect-[4/3] w-full object-cover" />
          ) : (
            <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-[#DCE5EE] to-[#FBF0BE] text-7xl" aria-hidden="true">♥</div>
          )}
          <div className="p-5">
            <p className="whitespace-pre-wrap text-lg leading-relaxed">{storyPage.text}</p>
            <p className="mt-4 text-center text-xs font-bold uppercase tracking-widest text-[#43536A]">
              Page {current} of {pages.length}
            </p>
          </div>
        </div>
      )}
      {current === last && (
        <div className="flex aspect-[4/5] w-full flex-col items-center justify-center bg-gradient-to-br from-[#2B3440] via-[#35507A] to-[#8A6D1F] p-6 text-center text-[#F7F9FB]">
          <p className="text-6xl" aria-hidden="true">💗</p>
          <p className="font-hand mt-3 text-5xl font-bold">The end</p>
          <p className="font-hand mt-3 max-w-xs text-3xl font-semibold leading-snug">{dedication}</p>
          <p className="mt-3 text-sm font-semibold text-[#F2D675]">
            “{title}” — written by {fromName} for {forName}, with love.
          </p>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-[#B9C7D6] bg-[#EDF1F5] px-3 py-2">
        <button
          type="button"
          disabled={current === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-[#43536A] disabled:opacity-85 disabled:saturate-50"
        >
          <ChevronLeft size={16} /> Back
        </button>
        <span className="text-xs font-bold uppercase tracking-widest text-[#43536A]" aria-live="polite">
          {current === 0 ? "Front cover" : current === last ? "Back page" : `Page ${current} / ${pages.length}`}
        </span>
        <button
          type="button"
          disabled={current === last}
          onClick={() => setPage((p) => Math.min(last, p + 1))}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
        >
          {current === 0 ? "Open the book" : "Next page"} <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function imageUrlToDataUrl(src: string, width: number, height: number): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d");
      if (!ctx) { resolve(null); return; }
      const scale = Math.max(out.width / img.width, out.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (out.width - w) / 2, (out.height - h) / 2, w, h);
      resolve(out.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function BookMaker({
  me, onUse, myTurn, initialDraft, onDraftChange,
}: {
  me: Person;
  onUse: (book: BookDraftState) => void;
  myTurn: boolean;
  initialDraft?: BookDraftState;
  onDraftChange?: (draft: BookDraftState) => void;
}) {
  const partner = other(me);
  const [story, setStory] = useState(initialDraft?.story ?? "");
  const [style, setStyle] = useState<BookStyle>(initialDraft?.style ?? "realistic");
  const [pageCount, setPageCount] = useState(initialDraft?.pageCount ?? 4);
  const [title, setTitle] = useState(initialDraft?.title ?? "");
  const [dedication, setDedication] = useState(
    initialDraft?.dedication ??
      `Written by ${NAME[me]} for ${NAME[partner]}, with all my love 💗`,
  );
  const [coverImage, setCoverImage] = useState<string | null>(initialDraft?.coverImage ?? null);
  const [pages, setPages] = useState<BookPageDraft[]>(initialDraft?.pages ?? []);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    onDraftChange?.({ story, style, pageCount, title, dedication, coverImage, pages });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story, style, pageCount, title, dedication, coverImage, pages]);

  const generate = useMutation({
    mutationFn: async () => {
      const result = await api.generateBook({ story: story.trim(), style, pageCount });
      const cover = result.coverUrl ? await imageUrlToDataUrl(result.coverUrl, 720, 900) : null;
      const converted: BookPageDraft[] = [];
      for (const pg of result.pages) {
        converted.push({
          text: pg.text,
          image: pg.imageUrl ? await imageUrlToDataUrl(pg.imageUrl, 800, 600) : null,
        });
      }
      return { title: result.title, cover, pages: converted, notice: result.notice };
    },
    onSuccess: (result) => {
      setTitle(result.title);
      setCoverImage(result.cover);
      setPages(result.pages);
      setNotice(
        result.notice ??
          `Your mini book is made 💗 Flick through it below, tweak any words or the front-page line, then use it as your turn piece.`,
      );
      setError("");
    },
    onError: () =>
      setError(
        "The book maker couldn't be reached just now — your story is saved in your draft, so tap generate again. Open this Space from inside Muse (the shared Space), not a public link: the public-link copy can't reach the AI at all.",
      ),
  });

  const runGenerate = () => {
    if (story.trim().length < 20) {
      setError("Type a few sentences of your story first — basic is perfect, the book maker does the fancy part.");
      return;
    }
    setError("");
    setNotice("");
    generate.mutate();
  };

  const useBook = () => {
    if (pages.length < 2) {
      setError("Generate your mini book first, then it can be your turn piece.");
      return;
    }
    if (!dedication.trim()) {
      setError(`Write the cute front-page line first — something like “Written by ${NAME[me]} for ${NAME[partner]}”.`);
      return;
    }
    if (pages.some((pg) => !pg.text.trim())) {
      setError("One of the pages is empty — give every page its bit of the story.");
      return;
    }
    setError("");
    onUse({ story, style, pageCount, title, dedication, coverImage, pages });
  };

  return (
    <div data-creation-zone="the mini book maker" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
        <BookOpen size={24} /> Mini book maker
      </h3>
      <p className="text-sm text-[var(--dim)]">
        Type a short, basic story — how you met, a favourite day, a silly adventure —
        and it recreates it into a little illustrated book for {NAME[partner]}, with
        “written by {NAME[me]} for {NAME[partner]}” on the front page.
      </p>
      <label className="mt-3 block text-sm font-semibold" htmlFor="book-story">Your story, in your own basic words</label>
      <textarea
        {...FIELDS.generateBook.story}
        id="book-story"
        aria-label="Your short story for the mini book"
        className={`${inputCls} mt-1 min-h-32 w-full resize-y`}
        placeholder={`e.g. ${NAME[me]} and ${NAME[partner]} went to the beach. It rained. They laughed and shared hot chips under a towel…`}
        value={story}
        onChange={(e) => setStory(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-sm font-semibold" htmlFor="book-style">Illustrations</label>
          <select
            id="book-style"
            aria-label="Book illustration style"
            className={`${inputCls} mt-1`}
            value={style}
            onChange={(e) => setStyle(e.target.value as BookStyle)}
          >
            {BOOK_STYLES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold" htmlFor="book-pages">Pages</label>
          <select
            id="book-pages"
            aria-label="How many pages in the mini book"
            className={`${inputCls} mt-1`}
            value={pageCount}
            onChange={(e) => setPageCount(Number(e.target.value))}
          >
            {[3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} pages</option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="button"
        disabled={generate.isPending}
        onClick={runGenerate}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-red)] px-4 py-3 font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
      >
        <Sparkles size={18} />
        {generate.isPending
          ? "Writing and illustrating your book…"
          : pages.length > 0
            ? "Recreate my mini book"
            : "Make my mini book"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      {notice && <p role="status" className="mt-2 text-sm text-[var(--dim)]">{notice}</p>}
      {pages.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="block text-sm font-semibold" htmlFor="book-title">Book title</label>
            <input
              {...FIELDS.addPiece.title}
              id="book-title"
              aria-label="Mini book title"
              className={`${inputCls} mt-1 w-full`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="book-dedication">Front-page line</label>
            <input
              {...FIELDS.addPiece.book.dedication}
              id="book-dedication"
              aria-label="Cute front-page line for the mini book"
              className={`${inputCls} mt-1 w-full`}
              value={dedication}
              onChange={(e) => setDedication(e.target.value)}
            />
          </div>
          <BookReader
            title={title.trim() || "Our mini book"}
            dedication={dedication}
            coverSrc={coverImage}
            pages={pages}
            fromName={NAME[me]}
            forName={NAME[partner]}
          />
          <details className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <summary className="cursor-pointer text-sm font-semibold">Tweak the words on each page</summary>
            <div className="mt-3 flex flex-col gap-3">
              {pages.map((pg, i) => (
                <div key={i}>
                  <label className="block text-sm font-semibold" htmlFor={`book-page-${i}`}>Page {i + 1}</label>
                  <textarea
                    {...FIELDS.addPiece.book.pages.text}
                    id={`book-page-${i}`}
                    aria-label={`Mini book page ${i + 1} words`}
                    className={`${inputCls} mt-1 min-h-20 w-full resize-y`}
                    value={pg.text}
                    onChange={(e) =>
                      setPages((current) =>
                        current.map((p, j) => (j === i ? { ...p, text: e.target.value } : p)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </details>
          <button
            type="button"
            onClick={useBook}
            className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-[var(--on-accent)]"
          >
            {myTurn ? "Use this mini book as my turn piece" : "Keep this mini book for my turn"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- limerick maker ---------------- */

const LIMERICK_RHYME = ["A", "A", "B", "B", "A"];
const LIMERICK_TARGETS = ["7–10", "7–10", "5–7", "5–7", "7–10"];
const LIMERICK_STARTERS = [
  "There once was a legend named Gang,",
  "There once was a sparkler named Nyx,",
  "Our story began with a glance,",
  "There once was a pair quite absurd,",
  "In a house full of chaos and cake,",
];

function countSyllables(line: string): number {
  return line.toLowerCase().split(/[^a-z']+/).filter(Boolean).reduce((sum, word) => {
    const cleaned = word.replace(/'s$/, "").replace(/e$/, "");
    const groups = cleaned.match(/[aeiouy]+/g);
    return sum + Math.max(1, groups ? groups.length : 1);
  }, 0);
}
function lastWord(line: string): string {
  const words = line.trim().toLowerCase().replace(/[^a-z' ]/g, "").split(/\s+/).filter(Boolean);
  return words[words.length - 1] ?? "";
}

function LimerickMaker({
  onUse, myTurn, initialDraft, onDraftChange,
}: {
  onUse: (title: string, body: string) => void;
  myTurn: boolean;
  initialDraft?: LimerickDraftState;
  onDraftChange?: (draft: LimerickDraftState) => void;
}) {
  const [lines, setLines] = useState<string[]>(
    initialDraft?.lines?.length === 5 ? initialDraft.lines : ["", "", "", "", ""],
  );
  const [title, setTitle] = useState(initialDraft?.title ?? "");
  useEffect(() => { onDraftChange?.({ lines, title }); }, [lines, title]);
  const [error, setError] = useState("");
  const [rhymeFor, setRhymeFor] = useState<number | null>(null);
  const rhymeHelp = useMutation({
    mutationFn: (word: string) => api.wordHelp({ word }),
    onError: () => setError("The rhyme helper couldn't be reached just now."),
  });

  const setLine = (i: number, value: string) =>
    setLines((prev) => prev.map((line, j) => (j === i ? value : line)));

  const endWords = lines.map(lastWord);
  const rhymeMatch = (i: number): boolean | null => {
    const letter = LIMERICK_RHYME[i];
    const mine = endWords[i];
    if (!mine) return null;
    const others = LIMERICK_RHYME.map((l, j) => (l === letter && j !== i ? endWords[j] : "")).filter(Boolean);
    if (others.length === 0) return null;
    const tail = (w: string) => w.slice(-3);
    return others.some((w) => w !== undefined && (w === mine || tail(w) === tail(mine) || w.slice(-2) === mine.slice(-2)));
  };

  return (
    <div data-creation-zone="the limerick maker" className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="font-hand flex items-center gap-2 text-3xl font-semibold">
        <ScrollText size={22} /> Mini limerick maker
      </h3>
      <p className="text-sm text-[var(--dim)]">
        Five lines, rhyme scheme <strong className="text-[var(--accent)]">A A B B A</strong> — lines 1, 2 and 5 rhyme,
        lines 3 and 4 rhyme shorter. Silly beats perfect.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Limerick first-line starters">
        {LIMERICK_STARTERS.map((starter) => (
          <button key={starter} type="button" className={chipCls}
            aria-label={`Start with: ${starter}`}
            onClick={() => setLine(0, starter)}>
            {starter}
          </button>
        ))}
        <button type="button" className={chipCls}
          onClick={() => {
            setLines([
              "There once was a pair quite absurd,",
              "Whose feelings got tangled and blurred,",
              "They wrote it in rhyme,",
              "One turn at a time,",
              "Till every last heart-note was heard.",
            ]);
            setTitle("A limerick for us");
          }}>
          <Sparkles size={15} /> Fill in a starter limerick
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {lines.map((line, i) => {
          const syllables = line.trim() ? countSyllables(line) : 0;
          const match = rhymeMatch(i);
          return (
            <div key={i} className="flex items-center gap-2">
              <span aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-hand text-xl font-bold"
                style={{
                  borderColor: LIMERICK_RHYME[i] === "A" ? "var(--accent)" : "var(--accent-red)",
                  color: LIMERICK_RHYME[i] === "A" ? "var(--accent)" : "var(--danger)",
                }}>
                {LIMERICK_RHYME[i]}
              </span>
              <input
                aria-label={`Limerick line ${i + 1} (rhyme ${LIMERICK_RHYME[i]}, about ${LIMERICK_TARGETS[i]} syllables)`}
                className={inputCls}
                maxLength={90}
                placeholder={i === 0 ? "There once was…" : `Line ${i + 1} — ends rhyming with ${LIMERICK_RHYME[i] === "A" ? "line 1" : "line 3"}`}
                value={line}
                onChange={(e) => setLine(i, e.target.value)}
              />
              <span className="w-16 shrink-0 text-right text-xs text-[var(--dim)]" aria-live="polite">
                {syllables > 0 ? `~${syllables} syl.` : `${LIMERICK_TARGETS[i]} syl.`}
                {match === true && <span className="block font-semibold text-[var(--highlight)]">rhymes ✓</span>}
              </span>
              <button type="button" className={`${chipCls} shrink-0`} disabled={!endWords[i] || rhymeHelp.isPending}
                aria-label={`Find rhymes for the last word of line ${i + 1}`}
                onClick={() => {
                  const word = endWords[i];
                  if (!word) return;
                  setRhymeFor(i);
                  rhymeHelp.mutate(word);
                }}>
                Rhymes
              </button>
            </div>
          );
        })}
      </div>

      {rhymeFor !== null && rhymeHelp.data && (
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
            Rhymes with “{rhymeHelp.data.word}” — tap one to end line {rhymeFor + 1} with it
          </p>
          {rhymeHelp.data.rhymes.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--dim)]">No rhymes found for that word — try a different ending.</p>
          ) : (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {rhymeHelp.data.rhymes.map((word) => (
                <button key={word} type="button" className={chipCls}
                  aria-label={`End line ${rhymeFor + 1} with ${word}`}
                  onClick={() => {
                    const current = lines[rhymeFor] ?? "";
                    setLine(rhymeFor, current.replace(/[A-Za-z']+([^A-Za-z']*)$/, `${word}$1`));
                  }}>
                  {word}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {rhymeHelp.isPending && <p className="mt-2 text-sm text-[var(--dim)]">Hunting rhymes…</p>}

      <input {...FIELDS.addPiece.title} aria-label="Limerick title (optional)" className={`${inputCls} mt-3`}
        placeholder="Title (optional) — e.g. Ode to us"
        value={title} onChange={(e) => setTitle(e.target.value)} />

      {lines.some((l) => l.trim()) && (
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-center" aria-label="Limerick preview">
          {title.trim() && <p className="font-hand text-3xl font-bold text-[var(--accent)]">{title.trim()}</p>}
          {lines.map((line, i) => (
            <p key={i} className={`font-hand text-2xl leading-snug ${i === 2 || i === 3 ? "pl-6" : ""}`}>
              {line.trim() || <span className="text-[var(--dim)]">…</span>}
            </p>
          ))}
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
      <button type="button"
        onClick={() => {
          if (lines.some((l) => !l.trim())) { setError("A limerick needs all five lines — even a daft one counts."); return; }
          setError("");
          onUse(title.trim(), lines.map((l) => l.trim()).join("\n"));
        }}
        className="mt-3 w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)]">
        {myTurn ? "Use this limerick as my turn piece" : "Keep this limerick for my turn"}
      </button>
    </div>
  );
}


/* ---------------- home-screen installer ---------------- */

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function HomeScreenInstaller() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setInstalled(true); setDeferred(null); setOpen(false); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      setDeferred(null);
      if (choice.outcome === "accepted") {
        setInstalled(true);
        setNote("Done — look for the Space on your home screen. ♥");
      } else {
        setOpen(true);
      }
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <div className="mx-auto mt-4 max-w-md">
      <button type="button" onClick={() => void onClick()} aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-2 font-semibold text-[var(--text)]">
        <Smartphone size={18} className="text-[var(--accent)]" />
        {installed ? "On your home screen ✓" : "Add this Space to your home screen"}
      </button>
      {note && <p role="status" className="mt-2 text-sm font-semibold text-[var(--highlight)]">{note}</p>}
      {open && !installed && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left">
          <h2 className="font-hand text-3xl font-bold">A shortcut on your phone</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            One tap from your home screen straight into your Space — like a little widget for the two of you.
            If you're reading this inside the Muse app, open the shared link in your phone's browser first, then:
          </p>
          <h3 className="mt-3 font-bold text-[var(--accent)]">Android (Chrome)</h3>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
            <li>Tap the <strong>⋮ menu</strong> at the top right of Chrome.</li>
            <li>Tap <strong>“Add to Home screen”</strong> (or <strong>“Install app”</strong> if it shows).</li>
            <li>Name it something cute and tap <strong>Add</strong>.</li>
          </ol>
          <h3 className="mt-3 font-bold text-[var(--accent)]">iPhone (Safari)</h3>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
            <li>Tap the <strong>Share</strong> button (square with an arrow up).</li>
            <li>Scroll down and tap <strong>“Add to Home Screen”</strong>.</li>
            <li>Name it and tap <strong>Add</strong>.</li>
          </ol>
          <p className="mt-3 text-xs text-[var(--dim)]">
            Honest note: some browsers offer a one-tap install and this button uses it when they do;
            the rest need those menu steps — no website can add itself to your home screen without you.
          </p>
        </div>
      )}
    </div>
  );
}

/* Whole-project draft: composer + every tool, saved per person so either
   of them can stop mid-project and resume later. */
type ProjectDraft = {
  v: 1;
  kind: Kind;
  title: string;
  body: string;
  link: string;
  photo: { base64: string; mime: "image/jpeg"; preview: string } | null;
  drawingDataUrl: string;
  tuneNotes: string[];
  tuneDurations: number[];
  /** Per-instrument sequence rows (Gang, 2026-12-26). Older drafts
      have only the compiled tuneNotes timeline; rows rebuild from it. */
  tuneTracks?: TuneTrack[];
  tuneBars: number;
  tuneBeatsPerBar?: number;
  tempo: number;
  animationDraft: { frames: string[]; fps: number } | null;
  cardDraft: CardDesign | null;
  collageDraft: CollageDraft | null;
  bookDraft: BookDraftState | null;
  toolDrafts: ToolDrafts;
};

function draftHasContent(d: ProjectDraft): boolean {
  return Boolean(
    d.title.trim() || d.body.trim() || d.link.trim() || d.photo || d.drawingDataUrl ||
    d.tuneNotes.length > 0 || d.animationDraft || d.cardDraft || d.collageDraft || d.bookDraft ||
    (d.toolDrafts.animation?.frames.length ?? 0) > 0 ||
    d.toolDrafts.animation?.aiPrompts?.some((prompt) => prompt.trim()) ||
    d.toolDrafts.card?.headline || d.toolDrafts.card?.message ||
    d.toolDrafts.limerick?.lines.some((l) => l.trim()) ||
    (d.toolDrafts.collage?.elements.length ?? 0) > 0 ||
    d.toolDrafts.roast?.roast || d.toolDrafts.roast?.traitsText ||
    d.toolDrafts.book?.story.trim() || (d.toolDrafts.book?.pages.length ?? 0) > 0,
  );
}

/* ---------------- creation commentary ----------------
   The longer either of them is actively creating — any project, any tool —
   the sweeter and more validating the little commentary gets. It floats in
   the corner, never blocks a tap, and fades away on its own. */

const CHEER_MILESTONES: Array<{
  at: number; // seconds of active creating
  lines: Array<(name: string, partner: string, zone: string, mins: number) => string>;
}> = [
  {
    at: 25,
    lines: [
      (n, _p, z) => `You're in it now, ${n} 💗 ${z} is in good hands.`,
      (n) => `Look at you go, ${n} — starting is the hardest part and you just did it. ✨`,
    ],
  },
  {
    at: 60,
    lines: [
      (n, p, z) => `A whole minute of making, ${n}. ${p} is going to feel the effort in ${z}. 💕`,
      (n) => `One minute in and already shaping something real, ${n}. Keep going, lovely. 🌸`,
    ],
  },
  {
    at: 120,
    lines: [
      (n, _p, _z) => `Two minutes of proper creating, ${n} — this is you showing up, and it counts. 💖`,
      (n, p) => `${n}, the care you're putting into this for ${p}? It shows. It really does. 🥰`,
    ],
  },
  {
    at: 240,
    lines: [
      (n, _p, z, m) => `${m} minutes in ${z}, ${n}. That's not dabbling, that's devotion. 🔥💗`,
      (n, p) => `Four minutes of you making something for ${p}, ${n}. Lucky them. Lucky you two. 💌`,
    ],
  },
  {
    at: 420,
    lines: [
      (n, _p, _z, m) => `${m} minutes, ${n}! Your hands know what your heart wants to say. Trust them. ✨💖`,
      (n, p) => `Still creating, ${n} — ${p} doesn't know it yet, but something made with this much love is coming. 🎀`,
    ],
  },
  {
    at: 600,
    lines: [
      (n, _p, z, _m) => `Ten whole minutes in ${z}, ${n}. Whatever this becomes, it was made by someone who stayed. 💗🏆`,
      (n, p) => `${n}, ten minutes of creating for ${p}. That's love with its sleeves rolled up. 🥰🔥`,
    ],
  },
  {
    at: 900,
    lines: [
      (n, _p, _z, m) => `${m} minutes of making, ${n}. You're not just passing a turn — you're building something between you two. 💖`,
      (n, p) => `Quarter of an hour, ${n}. ${p} is so loved and they don't even know this part yet. 💕✨`,
    ],
  },
  {
    at: 1200,
    lines: [
      (n, _p, z, m) => `${m} minutes in ${z}, ${n}. Honestly? This level of care is rare and beautiful. 👑💗`,
      (n, p) => `Twenty minutes creating for ${p}, ${n}. If effort were a love language, you'd be fluent. 💌🔥`,
    ],
  },
  {
    at: 1800,
    lines: [
      (n, _p, _z, m) => `Half an hour of creating, ${n} — ${m} minutes of heart, on purpose, for the two of you. 💖🏆✨`,
      (n, p) => `${n}, thirty minutes. Whatever ${p} receives from this, the making of it was already a gift. 🥰💗`,
    ],
  },
];

function CreationCheer({ me }: { me: Person }) {
  const [message, setMessage] = useState<string | null>(null);
  const activeSecs = useRef(0);
  const lastActivity = useRef(0);
  const lastZone = useRef("your piece");
  const milestoneIdx = useRef(0);
  const nextCheerAt = useRef(CHEER_MILESTONES[0]?.at ?? 25);
  const hideTimer = useRef<number | null>(null);
  const name = NAME[me];
  const partner = NAME[me === "nyx" ? "gang" : "nyx"];

  useEffect(() => {
    const onActivity = (e: Event) => {
      const now = Date.now();
      if (now - lastActivity.current < 800) return;
      const target = e.target instanceof Element ? e.target : null;
      const zone = target?.closest<HTMLElement>("[data-creation-zone]");
      if (!zone) return;
      lastActivity.current = now;
      lastZone.current = zone.dataset.creationZone || "your piece";
    };
    const events = ["pointerdown", "pointermove", "keydown", "input"] as const;
    events.forEach((ev) => document.addEventListener(ev, onActivity, { passive: true }));

    let lastTick = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsed = (now - lastTick) / 1000;
      lastTick = now;
      if (document.visibilityState !== "visible") return;
      if (now - lastActivity.current > 45_000) return; // paused — clock waits too
      activeSecs.current += elapsed;
      if (activeSecs.current < nextCheerAt.current) return;

      const idx = milestoneIdx.current;
      const milestone = CHEER_MILESTONES[Math.min(idx, CHEER_MILESTONES.length - 1)];
      const mins = Math.max(1, Math.round(activeSecs.current / 60));
      const lines = milestone?.lines ?? [];
      const line = lines[idx % Math.max(1, lines.length)];
      if (line) {
        setMessage(line(name, partner, lastZone.current, mins));
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
        hideTimer.current = window.setTimeout(() => setMessage(null), 8000);
      }
      milestoneIdx.current = idx + 1;
      const next = CHEER_MILESTONES[milestoneIdx.current];
      nextCheerAt.current = next ? next.at : activeSecs.current + 600;
    }, 5000);

    return () => {
      events.forEach((ev) => document.removeEventListener(ev, onActivity));
      window.clearInterval(timer);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [name, partner]);

  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-safe-offset-24 left-4 z-40 max-w-[min(68vw,280px)] rounded-2xl border border-[var(--accent)] bg-[var(--surface)]/95 px-4 py-3 shadow-[0_8px_30px_rgba(74,111,165,0.35)]"
    >
      <p className="flex items-start gap-2 text-sm font-semibold leading-snug">
        <Sparkles size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <span>{message}</span>
      </p>
    </div>
  );
}

/* ---------------- app ---------------- */

/* The Space is tabbed, not one long scroll, under five top tabs in
   one row: Dev · Create · ⌂ Home · Us · More (Dayne, 2026-12-27;
   the leftmost drawer was Settings until then). Home goes straight
   home; the other four each open a sheet under the tab bar — Make
   is a 3×4 grid (pieces row, then the Studio 3×3 makers), Us holds
   Notes, Reflection, Resonance and past projects, Dev holds
   the Development page (agent-use report, sections/corners,
   development tools), More holds the main Settings page (look &
   words, themes & fonts, prompts), Inbox, Log, About and the
   home-screen installer. Settings and Development stay separate
   capabilities on separate pages, one menu item each, no duplicates. Menu links go to the top of a page only, one menu
   item per page — nothing scrolls to a place inside a page. No split ∨ buttons, no
   Menu dropdown, no footer links; every destination is ≤2 taps. The
   SYNC drawer is separate — its own left-edge tab, untouched by this
   menu. Panels stay mounted while hidden so in-progress work in any
   of them is never lost by switching tabs. */
type SpaceTab = "home" | "pieces" | "projects" | "notices" | "create" | "therapist" | "settings" | "development" | "brief" | MenuPage;
type ParentTab = "home" | "make" | "us" | "dev" | "more";
/* Which top tab a section belongs to, so the tab bar highlights the
   parent of wherever you are (a maker → Make, Notes/Therapist → Us,
   Development → Dev, Settings/Inbox/Log/About → More). */
const parentOfTab = (tab: SpaceTab): ParentTab =>
  tab === "home"
    ? "home"
    : tab === "pieces" || tab === "create"
      ? "make"
      : tab === "development"
        ? "dev"
        : tab === "settings" || tab === "inbox" || tab === "log" || tab === "about"
          ? "more"
          : "us";
type CreateTab = "tools" | "collage" | "roasts";
type MakerTab = "tune" | "words" | "animation" | "card" | "limerick" | "book" | "ours";

/* Identity model (Dayne, 2026-12-27), shown where projects get made:
   Dayne and Gang act as Gang; Gem Quota and Nyx act as Nyx. Both
   sides have full owner privileges — every action, human or agent —
   while per-side private data (solo reflection, inbox, drafts) stays
   with its own side and neither side posts as the other. */
function SideRule() {
  return (
    <div
      role="note"
      aria-label="Who acts as whom"
      className="rounded-2xl border-2 border-[var(--accent-red)] bg-[var(--surface)] p-3.5"
    >
      <p className="flex items-center gap-2 font-bold">
        <Lock size={17} className="shrink-0 text-[var(--accent-red)]" />
        Dayne &amp; Gang act as Gang 🦑 · Gem &amp; Nyx act as Nyx 🐙
      </p>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Both sides have full owner privileges here — every action is open to
        either side, human or agent. The take-turns rule stays locked, neither
        side can act as the other, and each side's solo reflection, inbox and
        drafts stay private to that side. 💗
      </p>
    </div>
  );
}

/* ---------------- SYNC drawer (multi-stage sync via GitHub) ----------------
   The vertical left-edge SYNC tab (git-branch icon) opens a drawer
   whose top section is three version lines, one per channel
   (Gang, 2026-12-27): base 💞🐦🚧 (gemquota/us, read-only),
   💎 Agentacles stable (pub, gemquota/agentacles) and 🐦 Agentacles canary (dev)
   (gemquota/agentacles-dev), each live from its repo. Pressing
   Sync records a run and dispatches Gang outside the Space
   through six stages: base HEAD check, diff vs last pulled,
   comparison log, pull into 🐦 Agentacles preserving data/locks, dev
   snapshot push to gemquota/agentacles-dev, and SYNC tab /
   version-lines verification. Stable (pub) is never touched by a sync.
   Branch navigator and base/dev commit history live in ONE
   combined module directly under the version lines; below it,
   the Sync log shows each run as a summary minicard (status
   fill bar, boolean symbols) that expands on tap to the full
   stage-by-stage entry. Real repo commits only — no SHA or
   diff is ever invented, an empty repo reads "no commits yet",
   and no stage reads done without evidence. */

type SyncState = ApiResponse<typeof api, "getSyncState">;
type SyncRun = SyncState["history"][number];
type SyncStage = SyncRun["stages"][number];
type SyncLogFilter = "all" | "open" | "done" | "failed";
type SyncView = "branches" | "commits";
type SyncSegmentId = "branches" | "features" | "sync";

const SYNC_LOG_STATE: Record<SyncRun["status"], Exclude<SyncLogFilter, "all">> = {
  pending: "open",
  running: "open",
  unresolved: "open",
  synced: "done",
  failed: "failed",
};

function syncDate(iso: string | null): string {
  if (!iso) return "never yet";
  return new Date(iso).toLocaleString("en-AU", {
    timeZone: "Australia/Brisbane",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/* dd/MM-hh:mm in Brisbane, for the pub/dev version lines and the
   sync-log minicards — e.g. 25/12-17:31 (Gang, 2026-12-25). */
function syncStamp(iso: string | null): string {
  if (!iso) return "pending";
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Brisbane",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "??";
  return `${get("day")}/${get("month")}-${get("hour")}:${get("minute")}`;
}

/* dd/MM-hh:mm:ss Brisbane, for sync-log minicards: two legacy runs
   minutes apart with the same hash and summary must still read as
   two different runs at a glance (Gang, 2026-12-26). */
function syncStampSeconds(iso: string | null): string {
  if (!iso) return "pending";
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Brisbane",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "??";
  return `${get("day")}/${get("month")}-${get("hour")}:${get("minute")}:${get("second")}`;
}

/* Elapsed time since an instant, Gang's compact style: 44m,
   1h05m, then 2d03h. Recomputed on a tick so the age line stays
   honest while the drawer sits open. */
function syncAge(iso: string | null, now: number): string {
  if (!iso) return "—";
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h${String(mins % 60).padStart(2, "0")}m`;
  return `${Math.floor(hours / 24)}d${String(hours % 24).padStart(2, "0")}h`;
}

function syncDuration(ms: number | null): string | null {
  if (ms === null) return null;
  const mins = Math.round(ms / 60_000);
  if (mins < 1) return "<1m";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h${String(mins % 60).padStart(2, "0")}m`;
  return `${Math.floor(hours / 24)}d${String(hours % 24).padStart(2, "0")}h`;
}

/* Gang's three version lines, live (format 2026-12-25, third
   line added 2026-12-27), each in the exact same format:
   base 💞🐦🚧 vD:0.4.0 36ecd70 26/12-21:32 ℹ️
   💎 Agentacles stable vA:— no commits yet pending ℹ️
   🐦 Agentacles canary vD:0.6.14 no commits yet pending ℹ️
   1d02h ✅ Up to date! 🆚 + sync drawer
   Order is identity → version → commit → when → info action, with
   ℹ️ exactly one space after the date (one mono space = 0.6em gap,
   and the link's shell touch-target minimum width overridden so
   nothing extra creeps in — Gang, 2026-12-25). Hash and date are
   the repo's live HEAD; an empty repo (both agentacles repos at
   wiring time) reads "no commits yet / pending" in the same
   slots — never a guessed hash. Font size is 12px phone / 13px
   desktop. The lines are the drawer's top section — no drawer
   title above them, and no border/pill/background around them
   (Gang, 2026-12-25) — centred, each on a single row at the
   drawer's full-screen width, with the branch/commits module
   immediately underneath. */
function SyncVersionLines({ data }: { data: SyncState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  // min-h-0/min-w-0 override the shell's touch-target minimums for
  // links: min-height would inflate each line (empty-line look),
  // min-width would push ℹ️ more than one space from the date.
  const linkClass =
    "min-h-0 min-w-0 text-center font-semibold leading-[1.2] underline decoration-dotted underline-offset-2";
  const lineClass =
    "mx-auto my-0 flex w-full flex-nowrap items-baseline justify-center gap-x-[0.6em] whitespace-nowrap text-center font-mono text-[12px] leading-[1.35] tracking-[-0.02em] min-[700px]:text-[13px]";
  const line = (
    label: string,
    version: string,
    repo: SyncState["baseRepo"],
  ) => (
    <p data-sync-line className={lineClass}>
      <a
        href={repo.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`${label} ${version} — ${repo.fullName} on GitHub`}
        className={`${linkClass} flex flex-nowrap justify-center gap-x-[0.6em] whitespace-nowrap`}
      >
        <span className="whitespace-nowrap">{label}</span>
        <span className="whitespace-nowrap">{version}</span>
      </a>
      <span className="inline-flex flex-nowrap items-baseline gap-x-[0.6em] whitespace-nowrap">
        {repo.headSha ? (
          <a
            href={`${repo.url}/commit/${repo.headSha}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`${repo.fullName} HEAD commit ${repo.headSha.slice(0, 7)}`}
            className={linkClass}
          >
            {repo.headSha.slice(0, 7)}
          </a>
        ) : (
          <span>no commits yet</span>
        )}
        <span>{syncStamp(repo.headAt)}</span>
        <a
          href={`${repo.url}/commits/${repo.defaultBranch ?? "main"}`}
          target="_blank"
          rel="noreferrer"
          className={`${linkClass} -m-1 inline-flex items-center justify-center self-center rounded-full p-1`}
          aria-label={`${repo.fullName} commits`}
          title={`${repo.fullName} commits`}
        >
          {/* Lucide info icon, not the ℹ️ emoji — that rendered as a
              boxed glyph on Gang's moto g57 (2026-12-25). */}
          <Info size={12} aria-hidden="true" className="inline-block align-[-1px]" />
        </a>
      </span>
    </p>
  );
  const status =
    data.behindBy === 0
      ? "✅ Up to date!"
      : data.behindBy !== null
        ? `⚠️ ${data.behindBy} behind`
        : "⚠️ behind unknown";
  return (
    <div aria-label="base, stable and canary versions">
      {line("base 💞🐦🚧", data.baseVersion, data.baseRepo)}
      {line("💎 Agentacles stable", data.pubVersion, data.pubRepo)}
      {line("🐦 Agentacles canary", data.devVersion, data.devRepo)}
      <p data-sync-line className={lineClass}>
        <span className="whitespace-nowrap">{syncAge(data.baseRepo.headAt, now)}</span>
        <span className="whitespace-nowrap">{status}</span>
        <span className="whitespace-nowrap">🆚 + sync drawer</span>
      </p>
    </div>
  );
}

/* Status colours for the sync-log fill bar and stage dots:
   green complete, amber in-progress/waiting (incl. unresolved),
   red failed, grey queued/idle/unknown. */
function syncRunColor(status: SyncRun["status"]): string {
  return status === "synced"
    ? "#2fbf71"
    : status === "failed"
      ? "var(--danger)"
      : status === "pending"
        ? "#8a8a8a"
        : "#8A6D1F";
}

function syncStageColor(status: SyncStage["status"]): string {
  return status === "done"
    ? "#2fbf71"
    : status === "failed"
      ? "var(--danger)"
      : status === "active" || status === "waiting"
        ? "#8A6D1F"
        : "#8a8a8a";
}

const SYNC_STAGE_ICON: Record<SyncStage["status"], string> = {
  done: "✅",
  active: "⏳",
  waiting: "🕐",
  pending: "○",
  failed: "❌",
  skipped: "↷",
  unknown: "?",
};

const SYNC_RUN_ICON: Record<SyncRun["status"], string> = {
  synced: "✅",
  failed: "❌",
  pending: "○",
  running: "⏳",
  unresolved: "🕐",
};

const SYNC_RUN_LABEL: Record<SyncRun["status"], string> = {
  synced: "Synced",
  failed: "Failed",
  pending: "Queued",
  running: "Syncing…",
  unresolved: "Unresolved — waiting",
};

/* Boolean evidence as symbols, not words (Gang, 2026-12-25):
   ✅ yes · ❌ no · ○ not yet. Legacy runs (before stage tracking)
   show no boolean symbols at all on the collapsed card and read
   "— not recorded (legacy run)" expanded — a row of ? next to
   "✅ Synced" contradicted itself (Gang, 2026-12-26). */
const SYNC_BOOLEANS: {
  key: keyof SyncRun["booleans"];
  icon: string;
  label: string;
}[] = [
  { key: "baseChecked", icon: "🚧", label: "base checked" },
  { key: "diffChecked", icon: "🔍", label: "diff checked" },
  { key: "comparisonSaved", icon: "📝", label: "comparison saved" },
  { key: "devPushed", icon: "🐦", label: "canary snapshot pushed" },
  { key: "gitOverlayRetained", icon: "🌿", label: "git overlay retained" },
  { key: "dataPreserved", icon: "💾", label: "data preserved" },
];

function syncBooleanSymbol(run: SyncRun, value: boolean | null): string {
  if (value === true) return "✅";
  if (value === false) return "❌";
  return run.legacy ? "—" : "○";
}

/* Why a run happened / what it amounted to, derived only from what
   the run itself recorded — never invented. Every run starts from
   a manual Sync press; a synced run whose summary says already
   up to date (or whose base and pulled hashes match) is a noop. */
function syncRunReason(run: SyncRun): string {
  if (/already up to date/i.test(run.summary)) {
    return "manual · noop — already up to date";
  }
  if (
    run.status === "synced" &&
    run.baseSha !== null &&
    run.pulledSha !== null &&
    run.baseSha === run.pulledSha
  ) {
    return "manual · noop — already up to date";
  }
  if (run.status === "failed") return "manual · failed";
  if (run.status === "synced") return "manual · pulled latest";
  return "manual · in progress";
}

/* Commit range for the collapsed card. Legacy runs recorded no
   baseSha; when such a run synced as already-up-to-date, its own
   summary evidences base HEAD == last pulled == pulledSha, so the
   honest range is pulled → pulled. Otherwise unknown stays "·······". */
function syncRunRange(run: SyncRun): { from: string; to: string } {
  const from =
    run.baseSha ??
    (run.legacy && /already up to date/i.test(run.summary)
      ? run.pulledSha
      : null);
  return {
    from: from ? from.slice(0, 7) : "·······",
    to: run.pulledSha ? run.pulledSha.slice(0, 7) : "·······",
  };
}

/* One sync-log entry: summary minicard (status icon, #id,
   dd/MM-hh:mm, base → pulled SHA, behind count, duration, colour
   filling bar = stages done / total, stage dots, boolean
   symbols) that expands on tap to the full entry — summary,
   comparison, and every stage with status/time/detail/evidence. */
function SyncLogCard({
  run,
  expanded,
  onToggle,
  repoUrl,
}: {
  run: SyncRun;
  expanded: boolean;
  onToggle: () => void;
  repoUrl: string;
}) {
  const color = syncRunColor(run.status);
  const duration = syncDuration(run.durationMs);
  const doneCount = run.stages.filter((s) => s.status === "done").length;
  const range = syncRunRange(run);
  const reason = syncRunReason(run);
  /* Legacy runs predate stage tracking: status, bar and card must
     agree, so they read "✅ Synced · legacy" with a full muted
     bar and NO stage count, stage dots or ? booleans implying a
     partial run (Gang, 2026-12-26). Only new runs show stages. */
  const statusLabel = run.legacy
    ? `${SYNC_RUN_LABEL[run.status]} · legacy`
    : SYNC_RUN_LABEL[run.status];
  return (
    <li className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={`Sync #${run.id}, ${statusLabel}, ${reason}, ${syncStampSeconds(run.createdAt)} — ${expanded ? "collapse" : "expand"} for full sync log entry`}
        onClick={onToggle}
        className="block w-full p-3 text-left"
      >
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-bold">
          <span aria-hidden="true">{SYNC_RUN_ICON[run.status]}</span>
          <span>#{run.id}</span>
          <span className="font-mono text-xs font-semibold text-[var(--dim)]">
            {syncStampSeconds(run.createdAt)}
          </span>
          <span
            className="ml-auto inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-bold"
            style={{ borderColor: color, color }}
          >
            {statusLabel}
          </span>
          {expanded ? (
            <ChevronUp size={15} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
          ) : (
            <ChevronDown size={15} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
          )}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-[var(--dim)]">
          <span>
            💞 {range.from} → 🐦 {range.to}
          </span>
          <span className="font-sans font-semibold">{reason}</span>
          {run.behindCount !== null && <span>{run.behindCount} behind</span>}
          {duration && <span>⏱ {duration}</span>}
          {!run.legacy && (
            <span>
              {doneCount}/{run.stages.length} stages
            </span>
          )}
        </span>
        {run.legacy ? (
          /* Full-width muted legacy bar: the run completed; its
             stages simply weren't recorded. Hatched so it never
             reads as a measured 100% stage fill. */
          <span
            role="img"
            aria-label="Legacy run — completed before stage tracking; stage progress not recorded"
            title="Legacy run — completed before stage tracking; stage progress not recorded"
            className="mt-2 block h-2 overflow-hidden rounded-full border border-[var(--border)]"
            style={{
              background:
                "repeating-linear-gradient(45deg, rgba(47,191,113,0.55) 0 6px, rgba(47,191,113,0.25) 6px 12px)",
            }}
          />
        ) : (
          <>
            {/* Colour filling bar: fill % = stages completed / total. */}
            <span
              role="progressbar"
              aria-valuenow={run.fillPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Sync progress ${run.fillPercent}% — ${doneCount} of ${run.stages.length} stages done`}
              className="mt-2 block h-2 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg)]"
            >
              <span
                className="block h-full rounded-full transition-[width] duration-500"
                style={{ width: `${run.fillPercent}%`, background: color }}
              />
            </span>
            <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
              {/* Stage dots in pipeline order: dot i is lit iff
                  stage i is done (contact → overlay). */}
              <span className="flex items-center gap-1" aria-hidden="true">
                {run.stages.map((stage, index) => (
                  <span
                    key={stage.key}
                    title={`Stage ${index + 1} ${stage.label}: ${stage.status}`}
                    className="h-2 w-2 rounded-full"
                    style={{ background: syncStageColor(stage.status) }}
                  />
                ))}
              </span>
              {SYNC_BOOLEANS.map(({ key, icon, label }) => (
                <span
                  key={key}
                  title={`${label}: ${run.booleans[key] === true ? "yes" : run.booleans[key] === false ? "no" : "not yet"}`}
                  aria-label={`${label}: ${run.booleans[key] === true ? "yes" : run.booleans[key] === false ? "no" : "not yet"}`}
                  className="whitespace-nowrap"
                >
                  {icon}
                  {syncBooleanSymbol(run, run.booleans[key])}
                </span>
              ))}
            </span>
          </>
        )}
      </button>
      {expanded && (
        <div className="border-t border-[var(--border)] px-3 pb-3 pt-2.5 text-sm leading-relaxed">
          <p>{run.summary}</p>
          {run.detail && <p className="mt-1 text-[var(--dim)]">{run.detail}</p>}
          <p className="mt-1.5 text-xs text-[var(--dim)]">
            Pressed by {NAME[run.requestedBy]} · {syncDate(run.createdAt)}
            {run.completedAt ? ` · finished ${syncDate(run.completedAt)}` : ""}
            {duration ? ` · took ${duration}` : ""}
          </p>
          {(run.baseSha || run.pulledSha || run.versionLabel) && (
            <p className="mt-1 text-xs font-semibold" style={{ color: "#2fbf71" }}>
              {run.baseSha && (
                <>
                  Base{" "}
                  <a
                    href={`${repoUrl}/commit/${run.baseSha}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-dotted underline-offset-2"
                  >
                    <code>{run.baseSha.slice(0, 7)}</code>
                  </a>
                </>
              )}
              {run.baseSha && run.pulledSha ? " → " : ""}
              {run.pulledSha && (
                <>
                  pulled{" "}
                  <a
                    href={`${repoUrl}/commit/${run.pulledSha}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-dotted underline-offset-2"
                  >
                    <code>{run.pulledSha.slice(0, 7)}</code>
                  </a>
                </>
              )}
              {run.versionLabel ? ` · ${run.versionLabel}` : ""}
            </p>
          )}
          {run.legacy ? (
            <p className="mt-1.5 text-xs text-[var(--dim)]">
              🚧🔍📝🐦🌿💾 — not recorded (legacy run)
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-[var(--dim)]">
              {SYNC_BOOLEANS.map(({ key, icon, label }) => (
                <span key={key} className="mr-2.5 whitespace-nowrap">
                  {icon} {label}{" "}
                  {syncBooleanSymbol(run, run.booleans[key])}
                </span>
              ))}
            </p>
          )}
          {run.comparison && (
            <div className="mt-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
              <p className="text-xs font-bold">📝 Comparison log entry</p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[var(--dim)]">
                {run.comparison}
              </p>
            </div>
          )}
          <ol className="mt-2.5 space-y-2">
            {run.stages.map((stage, index) => (
              <li key={stage.key} className="flex gap-2 text-xs leading-relaxed">
                <span aria-hidden="true" className="shrink-0">
                  {stage.status === "unknown"
                    ? "—"
                    : SYNC_STAGE_ICON[stage.status]}
                </span>
                <span className="min-w-0">
                  <span className="font-bold">
                    {index + 1}. {stage.label}
                  </span>{" "}
                  <span style={{ color: syncStageColor(stage.status) }} className="font-semibold">
                    {stage.status === "unknown"
                      ? "not recorded (legacy run)"
                      : stage.status}
                  </span>
                  {stage.at && (
                    <span className="font-mono text-[var(--dim)]">
                      {" "}
                      · {syncStamp(stage.at)}
                    </span>
                  )}
                  {stage.detail && (
                    <span className="block text-[var(--dim)]">{stage.detail}</span>
                  )}
                  {(stage.sha || stage.requestId) && (
                    <span className="block font-mono text-[var(--dim)]">
                      {stage.sha ? `sha ${stage.sha.slice(0, 7)}` : ""}
                      {stage.sha && stage.requestId ? " · " : ""}
                      {stage.requestId ? `request ${stage.requestId}` : ""}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
          {run.legacy && (
            <p className="mt-2 text-xs text-[var(--dim)]">
              Legacy run, recorded before stage tracking — only the
              evidenced pull above is shown as done; everything else
              reads — not recorded rather than being invented.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/* Commit list for one lane of the combined module (base repo or
   fork repo), real GitHub commits with the marked commit flagged. */
function SyncCommitList({
  repo,
  markSha,
  markLabel,
  emptyText,
  color = PERSON_COLOR.nyx,
}: {
  repo: SyncState["baseRepo"];
  markSha: string | null;
  markLabel: string;
  emptyText: string;
  color?: string;
}) {
  if (repo.commits.length === 0) {
    return <p className="mt-3 text-sm text-[var(--dim)]">{emptyText}</p>;
  }
  return (
    <ol className="relative ml-1 mt-2 space-y-3 border-l-2 border-[var(--border)] pl-3">
      {repo.commits.map((commit) => {
        const isMarked =
          markSha !== null &&
          (commit.sha === markSha || commit.sha.startsWith(markSha));
        return (
          <li key={commit.sha} className="relative text-sm">
            <span
              aria-hidden="true"
              className="absolute -left-[18px] top-1 h-2.5 w-2.5 rounded-full"
              style={{
                background: isMarked ? "#8A6D1F" : color,
              }}
            />
            <p className="break-words text-[13px] font-semibold leading-snug">
              <a
                href={commit.url}
                target="_blank"
                rel="noreferrer"
                className="underline decoration-dotted underline-offset-2"
              >
                <code>{commit.shortSha}</code>
              </a>{" "}
              {commit.message}
              {isMarked && (
                <span
                  className="ml-2 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                  style={{ borderColor: "#8A6D1F", color: "#7A5C00" }}
                >
                  {markLabel}
                </span>
              )}
            </p>
            <p className="text-xs text-[var(--dim)]">
              {commit.authorName ? `${commit.authorName} · ` : ""}
              {syncDate(commit.committedAt || null)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}


/* Faint ⓘ for a drawer module (Gang, 2026-12-25): the module's
   explanatory / honest-limits text is hidden by default and lives
   behind this little low-opacity i-in-a-circle in the module
   header. Tap toggles the panel inside the module; tap again
   dismisses. Nothing that used to be visible is lost — it moved
   into these panels. */
function SyncInfoButton({
  label,
  open,
  onToggle,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`About ${label}`}
      aria-expanded={open}
      title={`About ${label}`}
      onClick={onToggle}
      className="shrink-0 rounded-full p-1 text-[var(--dim)] opacity-40 transition-opacity hover:opacity-90 focus-visible:opacity-90"
      style={open ? { opacity: 0.9, color: "#7A5C00" } : undefined}
    >
      <Info size={15} aria-hidden="true" />
    </button>
  );
}

function SyncInfoPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel-in mt-2.5 space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-xs leading-relaxed text-[var(--dim)]">
      {children}
    </div>
  );
}

/* Branch lanes (fixed 2026-12-25): the old navigator stacked its
   lane headers centred at phone width and centred each row's
   dot+label in its half, so the dots sat off the lane lines and
   the SHA / "is here" text crossed them; the fork lane also showed
   no fork commits or HEAD at all. Now two real lanes side by side
   — 💞🐦🚧 base (gemquota/us) and 🐦 Agentacles canary (dev, gemquota/agentacles-dev) —
   each with its own vertical line through the centre of its
   nodes, HEAD marked on the top node of each lane, the
   last-pulled commit marked on the base lane, and a dashed sync
   connector underneath stating the honest behind count. Real
   commits only; at most six per lane here, the full lists are in
   the 💞/🐦 commits tabs. */
function SyncBranchLane({
  title,
  repo,
  color,
  markSha,
  markLabel,
  onShowAll,
  showAllLabel,
}: {
  title: string;
  repo: SyncState["baseRepo"];
  color: string;
  markSha: string | null;
  markLabel: string;
  onShowAll: () => void;
  showAllLabel: string;
}) {
  const shown = repo.commits.slice(0, 5);
  const older = repo.commits.length - shown.length;
  return (
    <div className="min-w-0">
      <p className="text-sm font-bold" style={{ color }}>
        {title}
      </p>
      <p className="truncate text-xs text-[var(--dim)]">
        <a
          href={repo.url}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-dotted underline-offset-2"
        >
          {repo.fullName}
        </a>{" "}
        · {repo.defaultBranch ?? "branch unknown"}
      </p>
      {shown.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          {repo.error
            ? "Commits unavailable — fetch didn't land."
            : "No commits yet — push pending."}
        </p>
      ) : (
        <ol className="relative mt-2 space-y-2.5">
          {/* Lane line through the node centres (nodes are 11px,
              left-aligned, so the centre is 5.5px). */}
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 left-[5px] top-1.5 w-0.5 -translate-x-1/2 rounded"
            style={{ background: color, opacity: 0.55 }}
          />
          {shown.map((commit, index) => {
            const isHead = repo.headSha !== null && commit.sha === repo.headSha;
            const isMarked =
              markSha !== null &&
              (commit.sha === markSha || commit.sha.startsWith(markSha));
            return (
              <li key={commit.sha} className="relative flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="relative z-10 mt-0.5 h-[11px] w-[11px] shrink-0 rounded-full border-2"
                  style={{
                    borderColor: color,
                    background: isHead || isMarked ? color : "var(--bg)",
                  }}
                />
                <span className="min-w-0 text-xs leading-snug">
                  <a
                    href={commit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="whitespace-nowrap font-mono font-bold underline decoration-dotted underline-offset-2"
                    aria-label={`Commit ${commit.shortSha}: ${commit.message}`}
                  >
                    {commit.shortSha}
                  </a>
                  <span className="block whitespace-nowrap font-mono text-[11px] text-[var(--dim)]">
                    {syncStamp(commit.committedAt || null)}
                  </span>
                  {(isHead || isMarked) && (
                    <span className="mt-0.5 flex flex-wrap gap-1">
                      {isHead && (
                        <span
                          className="rounded-full border px-1.5 py-px text-[10px] font-bold"
                          style={{ borderColor: color, color }}
                        >
                          HEAD
                        </span>
                      )}
                      {isMarked && (
                        <span className="rounded-full border border-[#8A6D1F] px-1.5 py-px text-[10px] font-bold text-[#7A5C00]">
                          {markLabel}
                        </span>
                      )}
                    </span>
                  )}
                  <span
                    className="mt-0.5 block line-clamp-2 break-words text-[var(--dim)]"
                    title={commit.message}
                  >
                    {commit.message}
                  </span>
                  {index === 0 && isHead && repo.headMessage && (
                    <span className="sr-only">HEAD: {repo.headMessage}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {older > 0 && (
        <button
          type="button"
          onClick={onShowAll}
          className="mt-2 block truncate whitespace-nowrap text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-2"
        >
          +{older} older — {showAllLabel}
        </button>
      )}
    </div>
  );
}

/* Feature branches segment (Gang, 2026-12-26): create and
   manage separate feature branches simultaneously. Records are
   plans/trackers — a record never claims the branch exists.
   Real existence is matched live against GitHub's branch list
   (info/refs, fetched with the sync state): matched shows the
   real tip SHA, unmatched reads "not on GitHub yet", and real
   branches with no record show as unmanaged. Creating, merging
   or deleting a REAL branch is Gang-executed outside the Space:
   the buttons queue an operation (token-gated confirm with
   evidence SHA, same pattern as sync) and it reads queued /
   running / done / failed honestly — never done on press. */
type FeatureBranch = SyncState["featureBranches"][number];
type BranchOp = SyncState["branchOps"][number];

const FEATURE_STATUS_META: Record<
  FeatureBranch["status"],
  { label: string; icon: string; color: string }
> = {
  planned: { label: "Planned", icon: "○", color: "#8a8a8a" },
  active: { label: "Active", icon: "🌿", color: "#2fbf71" },
  blocked: { label: "Blocked", icon: "⛔", color: "var(--danger)" },
  ready: { label: "Ready to merge", icon: "✅", color: "#7A5C00" },
  merged: { label: "Merged", icon: "🔀", color: "#b388ff" },
  archived: { label: "Archived", icon: "🗄", color: "#8a8a8a" },
};

const BRANCH_OP_META: Record<
  BranchOp["status"],
  { label: string; icon: string; color: string }
> = {
  queued: { label: "queued", icon: "○", color: "#8a8a8a" },
  running: { label: "Gang on it…", icon: "⏳", color: "#8A6D1F" },
  done: { label: "done", icon: "✅", color: "#2fbf71" },
  failed: { label: "failed", icon: "❌", color: "var(--danger)" },
  cancelled: { label: "cancelled", icon: "↷", color: "#8a8a8a" },
};

function FeatureBranchesPanel({
  data,
  onState,
}: {
  data: SyncState;
  onState: (state: SyncState) => void;
}) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formName, setFormName] = useState("feat/");
  const [formRepo, setFormRepo] = useState<"pub" | "dev">("dev");
  const [formPurpose, setFormPurpose] = useState("");
  const [formRequestCreate, setFormRequestCreate] = useState(true);
  const [note, setNote] = useState("");
  const [nameError, setNameError] = useState("");
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [editPurpose, setEditPurpose] = useState<Record<number, string>>({});
  const [editNotes, setEditNotes] = useState<Record<number, string>>({});

  const fail = (e: unknown) =>
    setNote(e instanceof Error ? e.message : "That didn't land — try again.");
  const create = useMutation({
    mutationFn: () =>
      api.createFeatureBranch({
        name: formName.trim(),
        repo: formRepo,
        purpose: formPurpose.trim() || undefined,
        requestCreate: formRequestCreate,
      }),
    onSuccess: (result) => {
      onState(result.state);
      setCreating(false);
      setFormName("feat/");
      setFormPurpose("");
      setExpandedId(result.branch.id);
      setNote(
        result.op
          ? `Recorded ${result.branch.name}. Creation queued for Gang (op #${result.op.id}, ${result.op.status}) — it is NOT on GitHub until Gang confirms with evidence.`
          : `Recorded ${result.branch.name} — record only, not on GitHub yet. Queue creation from its card when ready.`,
      );
    },
    onError: fail,
  });
  const update = useMutation({
    mutationFn: (args: {
      id: number;
      status?: FeatureBranch["status"];
      purpose?: string;
      notes?: string;
    }) => api.updateFeatureBranch(args),
    onSuccess: (result) => onState(result.state),
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteFeatureBranch({ id, confirm: true }),
    onSuccess: (result) => {
      onState(result.state);
      setConfirmKey(null);
      setNote("Record deleted. No git branch was touched.");
    },
    onError: fail,
  });
  const requestOp = useMutation({
    mutationFn: (args: { branchId: number; kind: BranchOp["kind"] }) =>
      api.requestBranchOp(args),
    onSuccess: (result) => {
      onState(result.state);
      setConfirmKey(null);
      setNote(
        `Op #${result.op.id} ${result.op.status}: ${result.op.kind} ${result.op.branchName}. Queued is not done — Gang confirms with evidence.`,
      );
    },
    onError: fail,
  });
  const cancelOp = useMutation({
    mutationFn: (id: number) => api.cancelBranchOp({ id }),
    onSuccess: (result) => onState(result.state),
    onError: fail,
  });

  const visible = data.featureBranches.filter(
    (b) => showArchived || b.status !== "archived",
  );
  const archivedCount = data.featureBranches.filter(
    (b) => b.status === "archived",
  ).length;
  const opsFor = (branchId: number) =>
    data.branchOps.filter((op) => op.branchId === branchId);
  const inputCls =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]";
  const chipCls =
    "inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--dim)] disabled:opacity-85 disabled:saturate-50";

  const confirmButton = (
    key: string,
    label: string,
    confirmLabel: string,
    action: () => void,
    danger = false,
  ) =>
    confirmKey === key ? (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-label={confirmLabel}
          onClick={action}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold"
          style={{
            borderColor: danger ? "var(--danger)" : "#8A6D1F",
            color: danger ? "var(--danger)" : "#7A5C00",
          }}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          aria-label="Cancel confirmation"
          onClick={() => setConfirmKey(null)}
          className={chipCls}
        >
          Keep
        </button>
      </span>
    ) : (
      <button
        type="button"
        aria-label={label}
        onClick={() => setConfirmKey(key)}
        className={chipCls}
        style={danger ? { color: "var(--danger)" } : undefined}
      >
        {label}
      </button>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--dim)]">
          {data.featureBranches.length === 0
            ? "No feature branches yet. Records track separate branches at once; real existence is checked live against GitHub."
            : `${visible.length} branch record${visible.length === 1 ? "" : "s"} · real branches matched live from GitHub.`}
        </p>
        <button
          type="button"
          aria-expanded={creating}
          aria-label={creating ? "Close new feature branch form" : "New feature branch"}
          onClick={() => setCreating((prev) => !prev)}
          disabled={!data.canSync}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
          style={{ background: "#8A6D1F" }}
        >
          <Plus size={14} aria-hidden="true" /> New branch
        </button>
      </div>
      {!data.canSync && (
        <p className="mt-1.5 text-xs text-[var(--dim)]">
          Only a verified side — Dayne/Gang or Gem/Nyx, human or agent —
          can manage feature branches. Guests can't.
        </p>
      )}
      {(data.pubRepo.branchesError || data.devRepo.branchesError) && (
        <p className="mt-1.5 text-xs font-semibold text-[var(--danger)]">
          {data.pubRepo.branchesError ?? data.devRepo.branchesError} Branch
          existence below may be stale — nothing is guessed.
        </p>
      )}
      {note && (
        <p role="status" className="mt-2 text-sm leading-relaxed">
          {note}
        </p>
      )}

      {creating && (
        <form
          className="panel-in mt-3 space-y-2.5 rounded-2xl border border-[#8A6D1F]/60 bg-[var(--surface)] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!formName.trim()) {
              setNameError("Give the branch a name like feat/my-thing first.");
              return;
            }
            setNameError("");
            create.mutate();
          }}
        >
          <label className="block text-xs font-bold text-[var(--dim)]">
            Branch name
            <input
              {...FIELDS.createFeatureBranch.name}
              aria-label="Branch name, like feat/my-thing"
              className={`${inputCls} mt-1 font-mono`}
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="feat/my-thing"
            />
            {nameError && (
              <span role="alert" className="mt-1 block font-semibold text-[var(--danger)]">
                {nameError}
              </span>
            )}
          </label>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Repository">
            {(
              [
                { key: "dev", label: "🐦 Agentacles canary · gemquota/agentacles-dev" },
                { key: "pub", label: "💎 Agentacles stable · gemquota/agentacles" },
              ] as const
            ).map((repo) => (
              <button
                key={repo.key}
                type="button"
                aria-pressed={formRepo === repo.key}
                aria-label={`Repository ${repo.label}`}
                onClick={() => setFormRepo(repo.key)}
                className="rounded-full border px-3 py-1.5 text-xs font-bold"
                style={{
                  borderColor: formRepo === repo.key ? "#8A6D1F" : "var(--border)",
                  color: formRepo === repo.key ? "#7A5C00" : "var(--dim)",
                  background: formRepo === repo.key ? "var(--surface-2)" : "transparent",
                }}
              >
                {repo.label}
              </button>
            ))}
          </div>
          {formRepo === "pub" && (
            <p className="text-xs leading-relaxed text-[var(--dim)]">
              💎 Agentacles stable is the published channel — branches there are
              deliberate; day-to-day work belongs on canary 🐦.
            </p>
          )}
          <label className="block text-xs font-bold text-[var(--dim)]">
            Purpose
            <input
              {...FIELDS.createFeatureBranch.purpose}
              aria-label="Purpose of this feature branch"
              className={`${inputCls} mt-1`}
              value={formPurpose}
              onChange={(e) => setFormPurpose(e.target.value)}
              placeholder="What is this branch for?"
            />
          </label>
          <label className="flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
            <input
              type="checkbox"
              aria-label="Also queue real branch creation on GitHub via Gang"
              checked={formRequestCreate}
              onChange={(e) => setFormRequestCreate(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>
              Also queue real creation on GitHub (Gang executes outside the
              Space; reads queued until confirmed with evidence). Untick for
              a record-only plan.
            </span>
          </label>
          <button
            type="submit"
            disabled={create.isPending}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-sm font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50"
            style={{ background: "#8A6D1F" }}
          >
            {create.isPending ? (
              <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <GitFork size={15} aria-hidden="true" />
            )}
            Record branch{formRequestCreate ? " + queue creation" : ""}
          </button>
        </form>
      )}

      {visible.length === 0 && !creating && (
        <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] p-3 text-sm leading-relaxed text-[var(--dim)]">
          🌱 Nothing here yet — press <strong>New branch</strong> to plan one
          (e.g. <code>feat/drawer-polish</code>). Several can run at once,
          each with its own status, purpose and queued git operations. No
          branch is invented: a record shows "not on GitHub yet" until the
          real branch is seen there.
        </p>
      )}

      <ul className="mt-2 space-y-2.5">
        {visible.map((branch) => {
          const meta = FEATURE_STATUS_META[branch.status];
          const expanded = expandedId === branch.id;
          const ops = opsFor(branch.id);
          const latestOp = ops[0];
          const inFlight = ops.some(
            (op) => op.status === "queued" || op.status === "running",
          );
          return (
            <li
              key={branch.id}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={`Feature branch ${branch.name}, ${meta.label}, ${branch.githubSha ? "on GitHub" : "not on GitHub yet"} — ${expanded ? "collapse" : "expand"}`}
                onClick={() => setExpandedId(expanded ? null : branch.id)}
                className="block w-full p-3 text-left"
              >
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-bold">
                  <span aria-hidden="true">{branch.repo === "pub" ? "💎" : "🐦"}</span>
                  <code className="break-all">{branch.name}</code>
                  <span
                    className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                    style={{ borderColor: meta.color, color: meta.color }}
                  >
                    {meta.icon} {meta.label}
                  </span>
                  {expanded ? (
                    <ChevronUp size={15} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
                  ) : (
                    <ChevronDown size={15} aria-hidden="true" className="shrink-0 text-[var(--dim)]" />
                  )}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--dim)]">
                  {branch.githubSha ? (
                    <span>
                      🌐 on GitHub{" "}
                      <code className="font-mono font-bold text-[var(--text)]">
                        {branch.githubSha.slice(0, 7)}
                      </code>
                    </span>
                  ) : (
                    <span>○ not on GitHub yet</span>
                  )}
                  <span>
                    base {branch.baseRef}
                    {branch.baseSha ? ` @ ${branch.baseSha.slice(0, 7)}` : ""}
                  </span>
                  <span>{NAME[branch.owner]}</span>
                  {latestOp && (
                    <span style={{ color: BRANCH_OP_META[latestOp.status].color }}>
                      {BRANCH_OP_META[latestOp.status].icon} {latestOp.kind}{" "}
                      {BRANCH_OP_META[latestOp.status].label}
                    </span>
                  )}
                </span>
                {branch.purpose && (
                  <span className="mt-1 block text-xs leading-relaxed text-[var(--dim)]">
                    {branch.purpose}
                  </span>
                )}
              </button>
              {expanded && (
                <div className="space-y-3 border-t border-[var(--border)] px-3 pb-3 pt-2.5 text-sm">
                  <p className="text-xs leading-relaxed text-[var(--dim)]">
                    {branch.repo === "pub" ? "💎 Agentacles stable (pub)" : "🐦 Agentacles canary (dev)"}{" "}
                    · base {branch.baseRef}
                    {branch.baseSha ? ` @ ${branch.baseSha.slice(0, 7)}` : " (base SHA unknown)"}{" "}
                    · owner {NAME[branch.owner]} · recorded by{" "}
                    {NAME[branch.createdBy]} {syncStamp(branch.createdAt)} ·
                    updated {syncStamp(branch.updatedAt)}
                    {branch.githubUrl && (
                      <>
                        {" · "}
                        <a
                          href={branch.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold underline decoration-dotted underline-offset-2"
                        >
                          view on GitHub
                        </a>
                      </>
                    )}
                    {branch.linkedSyncRunIds.length > 0 &&
                      ` · sync runs ${branch.linkedSyncRunIds.map((id) => `#${id}`).join(", ")}`}
                  </p>

                  <div>
                    <p className="text-xs font-bold text-[var(--dim)]">Status</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`Status for ${branch.name}`}>
                      {(
                        Object.keys(FEATURE_STATUS_META) as FeatureBranch["status"][]
                      ).map((status) => (
                        <button
                          key={status}
                          type="button"
                          aria-pressed={branch.status === status}
                          aria-label={`Set ${branch.name} status to ${FEATURE_STATUS_META[status].label}`}
                          disabled={!data.canSync || update.isPending}
                          onClick={() => update.mutate({ id: branch.id, status })}
                          className="rounded-full border px-2.5 py-1 text-xs font-bold disabled:opacity-85 disabled:saturate-50"
                          style={{
                            borderColor:
                              branch.status === status
                                ? FEATURE_STATUS_META[status].color
                                : "var(--border)",
                            color:
                              branch.status === status
                                ? FEATURE_STATUS_META[status].color
                                : "var(--dim)",
                            background:
                              branch.status === status
                                ? "var(--surface-2)"
                                : "transparent",
                          }}
                        >
                          {FEATURE_STATUS_META[status].icon}{" "}
                          {FEATURE_STATUS_META[status].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block text-xs font-bold text-[var(--dim)]">
                    Purpose
                    <span className="mt-1 flex gap-1.5">
                      <input
                        aria-label={`Purpose for ${branch.name}`}
                        {...FIELDS.updateFeatureBranch.purpose}
                        className={inputCls}
                        value={editPurpose[branch.id] ?? branch.purpose}
                        onChange={(e) =>
                          setEditPurpose((prev) => ({
                            ...prev,
                            [branch.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        aria-label={`Save purpose for ${branch.name}`}
                        disabled={!data.canSync || update.isPending}
                        onClick={() =>
                          update.mutate({
                            id: branch.id,
                            purpose: editPurpose[branch.id] ?? branch.purpose,
                          })
                        }
                        className={chipCls}
                      >
                        Save
                      </button>
                    </span>
                  </label>
                  <label className="block text-xs font-bold text-[var(--dim)]">
                    Notes
                    <span className="mt-1 flex gap-1.5">
                      <input
                        aria-label={`Notes for ${branch.name}`}
                        {...FIELDS.updateFeatureBranch.notes}
                        className={inputCls}
                        value={editNotes[branch.id] ?? branch.notes}
                        onChange={(e) =>
                          setEditNotes((prev) => ({
                            ...prev,
                            [branch.id]: e.target.value,
                          }))
                        }
                        placeholder="Blockers, links, next step…"
                      />
                      <button
                        type="button"
                        aria-label={`Save notes for ${branch.name}`}
                        disabled={!data.canSync || update.isPending}
                        onClick={() =>
                          update.mutate({
                            id: branch.id,
                            notes: editNotes[branch.id] ?? branch.notes,
                          })
                        }
                        className={chipCls}
                      >
                        Save
                      </button>
                    </span>
                  </label>

                  <div>
                    <p className="text-xs font-bold text-[var(--dim)]">
                      Real git operations (Gang-executed, evidence-confirmed)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {!branch.githubSha &&
                        confirmButton(
                          `create-${branch.id}`,
                          "🌿 Queue create on GitHub",
                          `Yes, queue create ${branch.name}`,
                          () => requestOp.mutate({ branchId: branch.id, kind: "create" }),
                        )}
                      {branch.githubSha &&
                        branch.status !== "merged" &&
                        confirmButton(
                          `merge-${branch.id}`,
                          "🔀 Queue merge into main",
                          `Yes, queue merge ${branch.name} into main`,
                          () => requestOp.mutate({ branchId: branch.id, kind: "merge" }),
                        )}
                      {branch.githubSha &&
                        confirmButton(
                          `delete-git-${branch.id}`,
                          "🗑 Queue delete branch on GitHub",
                          `Yes, queue delete ${branch.name} on GitHub`,
                          () => requestOp.mutate({ branchId: branch.id, kind: "delete" }),
                          true,
                        )}
                      {branch.status !== "archived" ? (
                        <button
                          type="button"
                          aria-label={`Archive record ${branch.name}`}
                          disabled={!data.canSync || update.isPending}
                          onClick={() =>
                            update.mutate({ id: branch.id, status: "archived" })
                          }
                          className={chipCls}
                        >
                          🗄 Archive record
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Unarchive record ${branch.name}`}
                          disabled={!data.canSync || update.isPending}
                          onClick={() =>
                            update.mutate({ id: branch.id, status: "planned" })
                          }
                          className={chipCls}
                        >
                          ↩ Unarchive
                        </button>
                      )}
                      {confirmButton(
                        `delete-record-${branch.id}`,
                        "Delete record",
                        `Yes, delete record ${branch.name} (git untouched)`,
                        () => remove.mutate(branch.id),
                        true,
                      )}
                    </div>
                    {inFlight && (
                      <p className="mt-1.5 text-xs text-[var(--dim)]">
                        An operation is in flight for this branch — it reads
                        queued/running until Gang confirms with evidence.
                      </p>
                    )}
                  </div>

                  {ops.length > 0 && (
                    <ul className="space-y-1.5" aria-label={`Operations for ${branch.name}`}>
                      {ops.slice(0, 5).map((op) => (
                        <li
                          key={op.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs leading-relaxed"
                        >
                          <span
                            className="font-bold"
                            style={{ color: BRANCH_OP_META[op.status].color }}
                          >
                            {BRANCH_OP_META[op.status].icon} #{op.id} {op.kind} —{" "}
                            {BRANCH_OP_META[op.status].label}
                          </span>{" "}
                          <span className="text-[var(--dim)]">
                            {syncStamp(op.createdAt)} · {NAME[op.requestedBy]}
                            {op.evidenceSha
                              ? ` · evidence ${op.evidenceSha.slice(0, 7)}`
                              : ""}
                          </span>
                          <span className="block text-[var(--dim)]">{op.summary}</span>
                          {op.detail && (
                            <span className="block text-[var(--dim)]">{op.detail}</span>
                          )}
                          {(op.status === "queued" || op.status === "running") &&
                            data.canSync && (
                              <button
                                type="button"
                                aria-label={`Cancel operation ${op.id}`}
                                onClick={() => cancelOp.mutate(op.id)}
                                className={`${chipCls} mt-1`}
                              >
                                Cancel op
                              </button>
                            )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {archivedCount > 0 && (
        <button
          type="button"
          aria-pressed={showArchived}
          aria-label={showArchived ? "Hide archived branch records" : `Show ${archivedCount} archived branch records`}
          onClick={() => setShowArchived((prev) => !prev)}
          className={`${chipCls} mt-3`}
        >
          {showArchived ? "Hide" : "Show"} archived ({archivedCount})
        </button>
      )}

      {data.unmanagedBranches.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold text-[var(--dim)]">
            On GitHub, no record here (unmanaged)
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {data.unmanagedBranches.map((branch) => (
              <li
                key={`${branch.repo}:${branch.name}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl border border-dashed border-[var(--border)] px-2.5 py-2 text-xs"
              >
                <span aria-hidden="true">{branch.repo === "pub" ? "💎" : "🐦"}</span>
                <a
                  href={branch.url}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-mono font-bold underline decoration-dotted underline-offset-2"
                >
                  {branch.name}
                </a>
                <code className="font-mono text-[var(--dim)]">
                  {branch.sha.slice(0, 7)}
                </code>
                <span className="text-[var(--dim)]">real branch, untracked</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-[var(--dim)]">
        Branch existence + tip SHAs are read live from GitHub
        {data.devRepo.branchesFetchedAt
          ? ` (🐦 Agentacles canary fetched ${syncStamp(data.devRepo.branchesFetchedAt)})`
          : ""}
        . Ahead/behind is not shown — this feed doesn't carry it, and it is
        never guessed.
      </p>
    </div>
  );
}

function SyncDrawer({
  open,
  onOpenChange,
  onLayoutChange,
}: {
  /* Open state lives in App: the icon-only Sync button in the
     Resonance bar (Dayne, 2026-12-27) opens this drawer; the
     old SYNC pill above the page is gone. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLayoutChange: (layout: {
    drawerPx: number;
    viewportPx: number;
    scale: number;
  }) => void;
}) {
  const queryClient = useQueryClient();
  // Full-screen drawer (Gang, 2026-12-26, reverting the 02:27
  // title-bar flip / 25% sidebar redesign): when open the drawer
  // expands to fill the whole screen — 100vw × 100dvh on phone
  // and desktop alike — and the app behind is fully covered, so
  // no proportional app scaling applies while it is open. The
  // viewport width is still tracked so the app wrapper behind
  // keeps its true layout width across resizes/rotation.
  const [viewportPx, setViewportPx] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 390,
  );
  useEffect(() => {
    const onResize = () => setViewportPx(window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Draggable line spacer between the branch/commits module and
  // the module below it (sync button + Sync log + source zip),
  // Gang 2026-12-25: the modules area is a flex column filling
  // the drawer height under the version lines; branchRatio is
  // the branch module's share of that height (flex-grow ratio
  // against the next module), the divider drag adjusts it, each
  // module scrolls internally, and the chosen ratio persists
  // per device in localStorage and is restored on reopen.
  const [branchRatio, setBranchRatio] = useState<number>(() => {
    try {
      // v2 key/default restored with the two-lane view: the
      // branch module takes a little over half by default.
      const raw = window.localStorage.getItem("sync-drawer-branch-ratio-v3");
      const parsed = raw === null ? NaN : Number(raw);
      return Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 0.9
        ? parsed
        : 0.42;
    } catch {
      return 0.42;
    }
  });
  const persistBranchRatio = (ratio: number) => {
    try {
      window.localStorage.setItem("sync-drawer-branch-ratio-v3", String(ratio));
    } catch {
      // Per-device persistence is best-effort; the drag still works.
    }
  };
  // Accordion drawer (Gang, 2026-12-26): three segments under
  // the three version lines — branches/commits, feature
  // branches, Sync button + Sync log — each collapsible
  // independently (any combination open). Expand state and
  // segment ORDER persist per device in localStorage; long-press
  // a segment header to lift it and drag it up/down to reorder
  // (Alt+ArrowUp/Down on the focused header does the same).
  // Visual order is CSS flex order, so segments keep their DOM
  // place and internal state while they move.
  const readAccordion = (key: string): boolean => {
    try {
      return window.localStorage.getItem(key) !== "0";
    } catch {
      return true;
    }
  };
  const [segmentOpen, setSegmentOpen] = useState<Record<SyncSegmentId, boolean>>(
    () => ({
      branches: readAccordion("sync-drawer-accordion-branches"),
      features: readAccordion("sync-drawer-accordion-features"),
      sync: readAccordion("sync-drawer-accordion-sync"),
    }),
  );
  const branchesOpen = segmentOpen.branches;
  const syncOpen = segmentOpen.sync;
  const toggleSegment = (id: SyncSegmentId) =>
    setSegmentOpen((prev) => {
      try {
        window.localStorage.setItem(
          `sync-drawer-accordion-${id}`,
          prev[id] ? "0" : "1",
        );
      } catch {
        // Best-effort per-device persistence.
      }
      return { ...prev, [id]: !prev[id] };
    });
  const toggleBranches = () => toggleSegment("branches");
  const toggleSyncSegment = () => toggleSegment("sync");
  const [segmentOrder, setSegmentOrder] = useState<SyncSegmentId[]>(() => {
    const fallback: SyncSegmentId[] = ["branches", "features", "sync"];
    try {
      const raw = window.localStorage.getItem("sync-drawer-segment-order-v1");
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      if (
        Array.isArray(parsed) &&
        parsed.length === 3 &&
        fallback.every((id) => parsed.includes(id))
      ) {
        return parsed as SyncSegmentId[];
      }
    } catch {
      // Fall through to default order.
    }
    return fallback;
  });
  const persistSegmentOrder = (order: SyncSegmentId[]) => {
    try {
      window.localStorage.setItem(
        "sync-drawer-segment-order-v1",
        JSON.stringify(order),
      );
    } catch {
      // Best-effort per-device persistence.
    }
  };
  const moveSegment = (id: SyncSegmentId, dir: -1 | 1) => {
    setSegmentOrder((prev) => {
      const index = prev.indexOf(id);
      const target = index + dir;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(target, 0, moved);
      persistSegmentOrder(next);
      return next;
    });
  };
  /* Long-press drag: press a segment header ~450ms (touch or
     mouse) and it lifts; drag up/down and it swaps past its
     neighbours live; release drops it and persists the order.
     A quick tap still collapses/expands; movement before the
     press lands cancels the lift so scrolling still works. */
  const [draggingSegment, setDraggingSegment] =
    useState<SyncSegmentId | null>(null);
  const pressRef = useRef<{
    id: SyncSegmentId;
    startY: number;
    timer: number;
    active: boolean;
  } | null>(null);
  const suppressClickUntilRef = useRef(0);
  const endPress = (persist: boolean) => {
    const press = pressRef.current;
    if (press) window.clearTimeout(press.timer);
    if (press?.active) {
      suppressClickUntilRef.current = Date.now() + 350;
      if (persist) {
        setSegmentOrder((prev) => {
          persistSegmentOrder(prev);
          return prev;
        });
      }
    }
    pressRef.current = null;
    setDraggingSegment(null);
  };
  const headerDragProps = (id: SyncSegmentId) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if ((e.target as Element).closest("[data-no-drag]")) return;
      const timer = window.setTimeout(() => {
        if (pressRef.current?.id === id) {
          pressRef.current.active = true;
          setDraggingSegment(id);
          try {
            navigator.vibrate?.(15);
          } catch {
            // Haptics are a nicety only.
          }
        }
      }, 450);
      pressRef.current = { id, startY: e.clientY, timer, active: false };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const press = pressRef.current;
      if (!press || press.id !== id) return;
      if (!press.active) {
        if (Math.abs(e.clientY - press.startY) > 10) endPress(false);
        return;
      }
      e.preventDefault();
      const els = Array.from(
        document.querySelectorAll<HTMLElement>("[data-sync-segment]"),
      );
      setSegmentOrder((prev) => {
        const index = prev.indexOf(id);
        if (index < 0) return prev;
        let target = index;
        for (const el of els) {
          const other = el.dataset.syncSegment as SyncSegmentId;
          if (other === id) continue;
          const rect = el.getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          const otherIndex = prev.indexOf(other);
          if (otherIndex > index && e.clientY > mid) target = otherIndex;
          if (otherIndex < index && e.clientY < mid) target = otherIndex;
        }
        if (target === index) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        if (!moved) return prev;
        next.splice(target, 0, moved);
        return next;
      });
    },
    onPointerUp: () => endPress(true),
    onPointerCancel: () => endPress(false),
    onClickCapture: (e: React.MouseEvent) => {
      if (Date.now() < suppressClickUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        moveSegment(id, -1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        moveSegment(id, 1);
      }
    },
  });
  const openSegmentIds = segmentOrder.filter((id) => segmentOpen[id]);
  const segmentStyle = (id: SyncSegmentId): React.CSSProperties => {
    const order = segmentOrder.indexOf(id) * 2;
    const lifted =
      draggingSegment === id
        ? {
            transform: "scale(1.012)",
            boxShadow: "0 14px 44px rgba(0,0,0,0.65)",
            outline: "2px solid #8A6D1F",
            outlineOffset: "-2px",
            zIndex: 5,
            position: "relative" as const,
            background: "var(--bg)",
          }
        : {};
    if (!segmentOpen[id]) {
      return { order, flexGrow: 0, flexShrink: 0, flexBasis: "auto", ...lifted };
    }
    if (openSegmentIds.length <= 1) {
      return { order, flexGrow: 1, flexShrink: 1, flexBasis: 0, ...lifted };
    }
    const isFirst = openSegmentIds[0] === id;
    const grow = isFirst
      ? branchRatio
      : (1 - branchRatio) / (openSegmentIds.length - 1);
    return { order, flexGrow: grow, flexShrink: 1, flexBasis: 0, ...lifted };
  };
  const modulesRef = useRef<HTMLDivElement>(null);
  const dividerDragRef = useRef(false);
  const [dividerDragging, setDividerDragging] = useState(false);
  // Bounds so neither module collapses to unusable: the branch
  // module keeps room for the tab row plus some lane content,
  // the next module keeps room for the Sync button and log head.
  const clampBranchRatio = (ratio: number, containerHeight: number) => {
    const openCount = Math.max(2, openSegmentIds.length);
    const min = containerHeight > 0 ? Math.max(0.12, 130 / containerHeight) : 0.12;
    const max =
      containerHeight > 0
        ? Math.min(0.85, 1 - (160 * (openCount - 1)) / containerHeight)
        : 0.7;
    return Math.min(Math.max(ratio, Math.min(min, 0.42)), Math.max(max, 0.42));
  };
  const branchRatioFromPointer = (clientY: number): number | null => {
    const box = modulesRef.current?.getBoundingClientRect();
    if (!box || box.height <= 0) return null;
    return clampBranchRatio((clientY - box.top) / box.height, box.height);
  };

  // The drawer covers the whole screen while open, so the app
  // behind it is never shrunk or scaled: publish drawer width 0
  // and scale 1 always (the scale plumbing in App stays harmless
  // identity), with the live viewport width for its layout.
  useEffect(() => {
    onLayoutChange({ drawerPx: 0, viewportPx, scale: 1 });
  }, [viewportPx, onLayoutChange]);
  const [syncView, setSyncView] = useState<SyncView>("branches");
  // Which module's faint-ⓘ info panel is open (one at a time).
  const [openInfo, setOpenInfo] = useState<string | null>(null);
  const toggleInfo = (key: string) =>
    setOpenInfo((prev) => (prev === key ? null : key));
  const [logFilter, setLogFilter] = useState<SyncLogFilter>("all");
  const [expandedRun, setExpandedRun] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const state = useQuery({
    queryKey: ["syncState"],
    queryFn: () => api.getSyncState({}),
    enabled: open,
    refetchInterval: (query) =>
      query.state.data &&
      (query.state.data.status === "pending" ||
        query.state.data.status === "running" ||
        query.state.data.status === "unresolved")
        ? 15_000
        : false,
  });
  const data = state.data;
  const syncing = data?.status === "pending" || data?.status === "running";
  const unresolved = data?.status === "unresolved";
  const latestRun = data?.history[0];
  const activeStage = latestRun?.stages.find(
    (s) => s.status === "active" || s.status === "waiting",
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKeyDown);
    // Full-screen overlay: the app behind must not scroll under it.
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [open]);

  const pull = useMutation({
    mutationFn: () => api.requestSync({}),
    onSuccess: (result) => {
      queryClient.setQueryData(["syncState"], result.state);
      setSegmentOpen((prev) => {
        if (prev.sync) return prev;
        try {
          window.localStorage.setItem("sync-drawer-accordion-sync", "1");
        } catch {
          // Best-effort per-device persistence.
        }
        return { ...prev, sync: true };
      });
      setExpandedRun(result.run.id);
      setNote(
        result.started
          ? `Sync #${result.run.id} started — Gang checks base 💞🐦🚧 HEAD, diffs, compares, pulls into 🐦 Agentacles, pushes the dev snapshot to gemquota/agentacles-dev and verifies the git tab. Watch the stages fill in the Sync log below.`
          : result.run.status === "failed"
            ? `Sync #${result.run.id} could not start — recorded honestly in the Sync log. No code was pulled or pushed.`
            : result.run.status === "unresolved"
              ? `Sync #${result.run.id} is unresolved — still waiting, not failed. Press Sync again to re-dispatch Gang for the same run.`
              : `A sync is already running (#${result.run.id}) — no second one started.`,
      );
    },
    onError: (e) =>
      setNote(e instanceof Error ? e.message : "Couldn't start the sync."),
  });

  const history = data?.history ?? [];
  const logCounts: Record<SyncLogFilter, number> = {
    all: history.length,
    open: history.filter((r) => SYNC_LOG_STATE[r.status] === "open").length,
    done: history.filter((r) => SYNC_LOG_STATE[r.status] === "done").length,
    failed: history.filter((r) => SYNC_LOG_STATE[r.status] === "failed").length,
  };
  const visibleRuns = history.filter(
    (r) => logFilter === "all" || SYNC_LOG_STATE[r.status] === logFilter,
  );

  return (
    <>
      {/* No trigger of its own: the Resonance bar's icon-only
          Sync button opens the drawer (Dayne, 2026-12-27). Open,
          the drawer covers the whole screen (100vw × 100dvh)
          including the bar; close is the × pinned top-right of
          the drawer header, or Escape on desktop. */}
      {open && (
        <div
          className="fixed inset-0 z-[70] h-dvh w-screen"
          role="dialog"
          aria-modal="true"
          aria-label="Sync via GitHub — base 💞🐦🚧 into 🐦 Agentacles canary"
        >
          <div
            data-sync-drawer
            className="panel-in flex h-full w-full flex-col [overflow-wrap:anywhere] bg-[var(--bg)]"
          >
            {/* Top section (Dayne, 2026-12-27): the Sync button
                left-aligned with a small log toggle beside it
                (tap shows/hides the Sync log accordion segment),
                the three centred version/status lines under
                them, and the close × vertically centred against
                the whole top section. */}
            <div className="grid shrink-0 grid-cols-[1fr_2.25rem] items-center px-2 pb-1.5 pt-safe">
              <div className="flex min-w-0 items-center gap-1.5 pt-1.5">
                <button
                  type="button"
                  data-sync-button
                  disabled={!data?.canSync || syncing || pull.isPending}
                  onClick={() => pull.mutate()}
                  aria-label={
                    syncing
                      ? activeStage
                        ? `Syncing — ${activeStage.label}`
                        : "Syncing"
                      : unresolved
                        ? "Re-dispatch sync (unresolved)"
                        : "Sync latest 💞🐦🚧 → 🐦 Agentacles"
                  }
                  title="Sync latest 💞🐦🚧 → 🐦 Agentacles"
                  className="flex h-8 min-h-0 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] px-3 py-0 text-sm font-bold leading-none text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-85 disabled:saturate-50"
                  style={{
                    background:
                      "linear-gradient(90deg, var(--surface-2), #3d0a1f 55%, var(--surface-2))",
                    boxShadow: "inset 0 -1px 0 rgba(74,111,165,0.35)",
                  }}
                >
                  {pull.isPending || syncing ? (
                    <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowDown size={15} aria-hidden="true" />
                  )}
                  {syncing ? "Syncing…" : unresolved ? "Re-dispatch" : "Sync"}
                </button>
                <button
                  type="button"
                  data-sync-log-toggle
                  aria-pressed={syncOpen}
                  aria-expanded={syncOpen}
                  aria-controls="sync-segment-sync"
                  aria-label={syncOpen ? "Hide sync log" : "Show sync log"}
                  title={syncOpen ? "Hide sync log" : "Show sync log"}
                  onClick={toggleSyncSegment}
                  className="flex h-7 min-h-0 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0 text-xs font-bold leading-none"
                  style={{
                    borderColor: syncOpen ? "#8A6D1F" : "var(--border)",
                    background: syncOpen ? "#8A6D1F" : "transparent",
                    color: syncOpen ? "#ffffff" : "var(--dim)",
                  }}
                >
                  <History size={13} aria-hidden="true" />
                  Log
                  {syncOpen ? (
                    <ChevronUp size={13} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={13} aria-hidden="true" />
                  )}
                </button>
              </div>
              <button
                type="button"
                aria-label="Close sync drawer"
                title="Close sync drawer"
                onClick={() => onOpenChange(false)}
                className="row-span-2 flex h-9 w-9 items-center justify-center self-center justify-self-end rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
              <div className="min-w-0 pt-1">
                {data ? (
                  <>
                    <SyncVersionLines data={data} />
                    <p className="pt-0.5 text-center text-[11px] font-semibold leading-snug text-[var(--dim)]" role="status">
                      {history.some((r) => r.status === "synced")
                        ? "A run only reads Synced with recorded stage evidence — never assumed."
                        : "Full sync run not yet proven end-to-end — no run has read Synced with stage evidence yet."}
                    </p>
                  </>
                ) : state.isError ? (
                  <div>
                    <p className="text-center text-sm font-semibold text-[var(--danger)]">
                      Couldn't load the sync state.
                    </p>
                    <button
                      type="button"
                      onClick={() => void state.refetch()}
                      className="mx-auto mt-2 block rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-bold"
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <p className="flex items-center justify-center gap-2 text-sm text-[var(--dim)]">
                    <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                    Loading sync state…
                  </p>
                )}
              </div>
            </div>

            {/* Modules area: flex column filling the drawer height
                under the version lines. The branch/commits module
                takes branchRatio of the height, the draggable line
                spacer adjusts it, and the next module (sync button
                + Sync log) flexes into the rest; each
                module scrolls internally (Gang, 2026-12-25). */}
            <div ref={modulesRef} className="flex min-h-0 flex-1 flex-col">
              {data && (
                <>
                  {/* Branch/commits module immediately under the
                      lines, restored pre-redesign structure (Gang,
                      2026-12-26 revert): accordion segment header,
                      then Branches | 💞 commits | 🐦 commits tabs
                      edge-to-edge across the full drawer width with
                      0 left/right padding. Branches shows the two
                      lanes side by side at full width; each commits
                      tab lists that repo's real commits. */}
                  <section
                    aria-label="Branches and history"
                    data-sync-module="branches"
                    data-sync-segment="branches"
                    className="flex min-h-0 flex-col"
                    style={segmentStyle("branches")}
                  >
                    <div
                      {...headerDragProps("branches")}
                      className="flex shrink-0 touch-none select-none items-stretch border-y border-[var(--border)] bg-[var(--surface-2)]"
                      style={
                        draggingSegment === "branches"
                          ? { background: "#FBF0BE" }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        aria-expanded={branchesOpen}
                        aria-controls="sync-segment-branches"
                        aria-label={
                          branchesOpen
                            ? "Collapse branches and commits segment. Long-press and drag to reorder segments, or Alt plus arrow keys."
                            : "Expand branches and commits segment. Long-press and drag to reorder segments, or Alt plus arrow keys."
                        }
                        title="Tap to collapse/expand · long-press + drag to reorder"
                        onClick={toggleBranches}
                        className="flex h-9 min-h-0 min-w-0 items-center gap-1 px-2 py-0 text-left text-xs font-bold leading-none text-[#7A5C00]"
                      >
                        <GripVertical size={13} aria-hidden="true" className="shrink-0 opacity-50" />
                        <GitBranch size={14} aria-hidden="true" className="shrink-0" />
                        <span className="hidden min-w-0 truncate min-[480px]:inline">
                          Git
                        </span>
                        {branchesOpen ? (
                          <ChevronUp size={15} aria-hidden="true" className="shrink-0" />
                        ) : (
                          <ChevronDown size={15} aria-hidden="true" className="shrink-0" />
                        )}
                      </button>
                      {/* Branches|Commits switch in the segment title
                          bar (Gang, 2026-12-26): full-screen drawer,
                          so both views show base 💞🐦🚧 | 🐦 Agentacles canary (dev) as two
                          columns — no per-repo tabs. */}
                      <div
                        data-no-drag
                        role="group"
                        aria-label="Branches or commits"
                        className="mx-auto flex shrink-0 items-center gap-0.5 self-center rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5"
                      >
                        {(
                          [
                            { key: "branches", label: "Branches" },
                            { key: "commits", label: "Commits" },
                          ] as { key: SyncView; label: string }[]
                        ).map((view) => (
                          <button
                            key={view.key}
                            type="button"
                            aria-pressed={syncView === view.key}
                            aria-label={`Show ${view.label.toLowerCase()} — base and dev columns`}
                            onClick={() => {
                              setSyncView(view.key);
                              if (!branchesOpen) toggleBranches();
                            }}
                            className="h-7 min-h-0 whitespace-nowrap rounded-full px-3 py-0 text-xs font-bold leading-none"
                            style={{
                              background:
                                syncView === view.key ? "#8A6D1F" : "transparent",
                              color:
                                syncView === view.key ? "#ffffff" : "var(--dim)",
                            }}
                          >
                            {view.label}
                          </button>
                        ))}
                      </div>
                      <span data-no-drag className="flex shrink-0 items-center pr-1">
                        <SyncInfoButton
                          label="branches and commits"
                          open={openInfo === "branches"}
                          onToggle={() => {
                            if (openInfo !== "branches" && !branchesOpen) {
                              toggleBranches();
                            }
                            toggleInfo("branches");
                          }}
                        />
                      </span>
                    </div>
                    {branchesOpen && (
                      <>
                        <div
                          id="sync-segment-branches"
                          className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-3 sm:px-4"
                        >
                          {openInfo === "branches" && (
                            <SyncInfoPanel>
                              <p>
                                Two real lanes side by side: base 💞🐦🚧
                                (gemquota/us, read-only) and 🐦 Agentacles canary (dev)
                                (gemquota/agentacles-dev), each lane's
                                recent commits on its own line, HEAD
                                marked on the top node and the
                                last-pulled commit marked on the base
                                lane. Stable 💎 Agentacles (pub, gemquota/agentacles)
                                has its version line at the top; a sync
                                never touches it. Flip the
                                Branches|Commits switch in this segment's
                                title bar for each repo's fuller history,
                                still base left and canary right. Real
                                GitHub commits only — if a fetch doesn't
                                land, that says so plainly and nothing is
                                invented.
                              </p>
                            </SyncInfoPanel>
                          )}
                          {/* No connector banner when up to date — the
                              header lines already state it. The warning
                              shows only when behind or unknown. */}
                          {data.behindBy !== 0 && (
                            <p
                              className="mb-3 rounded-xl border border-dashed border-[#8A6D1F]/60 px-2 py-2 text-center text-xs leading-relaxed text-[var(--dim)]"
                              title={
                                data.behindBy === null
                                  ? "Behind unknown — last pulled isn't in the fetched window, or the lanes diverged"
                                  : undefined
                              }
                            >
                              base 💞🐦🚧{" "}
                              <code className="font-bold text-[var(--text)]">
                                {data.lastPulledSha.slice(0, 7)}
                              </code>{" "}
                              ┄▶ 🐦 Agentacles canary ·{" "}
                              {data.behindBy !== null ? (
                                <strong className="text-[#7A5C00]">
                                  ⚠️ {data.behindBy} behind
                                </strong>
                              ) : (
                                <strong className="text-[#7A5C00]">
                                  ⚠️ behind unknown
                                </strong>
                              )}
                            </p>
                          )}
                          <div key={syncView} className="panel-in">
                            {syncView === "branches" ? (
                              <div className="grid grid-cols-2 gap-4 sm:gap-8">
                                <SyncBranchLane
                                  title="base 💞🐦🚧"
                                  repo={data.baseRepo}
                                  color={PERSON_COLOR.nyx}
                                  markSha={data.lastPulledSha}
                                  markLabel="last pulled"
                                  onShowAll={() => setSyncView("commits")}
                                  showAllLabel="commits"
                                />
                                <SyncBranchLane
                                  title="🐦 Agentacles canary"
                                  repo={data.devRepo}
                                  color="#8A6D1F"
                                  markSha={null}
                                  markLabel=""
                                  onShowAll={() => setSyncView("commits")}
                                  showAllLabel="commits"
                                />
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-4 sm:gap-8">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold" style={{ color: PERSON_COLOR.nyx }}>
                                    base 💞🐦🚧 commits
                                  </p>
                                  <p className="truncate text-xs text-[var(--dim)]">
                                    {data.baseRepo.fullName} · {data.baseRepo.defaultBranch ?? "branch unknown"}
                                  </p>
                                  <SyncCommitList
                                    repo={data.baseRepo}
                                    markSha={data.lastPulledSha}
                                    markLabel="🐦 Agentacles last pulled"
                                    emptyText={`No base commits to show — the GitHub fetch didn't land, and this drawer never invents them. Last pulled: ${data.lastPulledSha.slice(0, 7)}.`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#8A6D1F]">
                                    🐦 Agentacles canary commits
                                  </p>
                                  <p className="truncate text-xs text-[var(--dim)]">
                                    {data.devRepo.fullName} · {data.devRepo.defaultBranch ?? "branch unknown"}
                                  </p>
                                  <SyncCommitList
                                    color="#8A6D1F"
                                    repo={data.devRepo}
                                    markSha={data.devRepo.headSha}
                                    markLabel="🐦 Agentacles canary HEAD"
                                    emptyText="No dev commits yet — gemquota/agentacles-dev is empty until the first sync pushes a snapshot, or the GitHub fetch didn't land. Nothing is invented here."
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </section>
                  {/* Draggable line spacer (Gang, 2026-12-25):
                      drag up/down (touch or mouse, pointer events)
                      to resize the branch/commits module above vs
                      the combined sync module below; arrow keys
                      work too. The chosen split persists per
                      device. */}
                  {openSegmentIds.length >= 2 && (
                  <div
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Drag to resize the first open segment"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(branchRatio * 100)}
                    tabIndex={0}
                    data-sync-divider
                    style={{
                      order:
                        segmentOrder.indexOf(openSegmentIds[0] ?? "branches") * 2 + 1,
                    }}
                    className="relative flex h-6 shrink-0 cursor-row-resize touch-none select-none items-center"
                    onPointerDown={(e) => {
                      dividerDragRef.current = true;
                      setDividerDragging(true);
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const ratio = branchRatioFromPointer(e.clientY);
                      if (ratio !== null) setBranchRatio(ratio);
                    }}
                    onPointerMove={(e) => {
                      if (!dividerDragRef.current) return;
                      const ratio = branchRatioFromPointer(e.clientY);
                      if (ratio !== null) setBranchRatio(ratio);
                    }}
                    onPointerUp={(e) => {
                      if (!dividerDragRef.current) return;
                      dividerDragRef.current = false;
                      setDividerDragging(false);
                      const ratio = branchRatioFromPointer(e.clientY);
                      if (ratio !== null) {
                        setBranchRatio(ratio);
                        persistBranchRatio(ratio);
                      }
                    }}
                    onPointerCancel={() => {
                      dividerDragRef.current = false;
                      setDividerDragging(false);
                      persistBranchRatio(branchRatio);
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                      e.preventDefault();
                      const height =
                        modulesRef.current?.getBoundingClientRect().height ?? 0;
                      const next = clampBranchRatio(
                        branchRatio + (e.key === "ArrowDown" ? 0.02 : -0.02),
                        height,
                      );
                      setBranchRatio(next);
                      persistBranchRatio(next);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2"
                      style={{
                        background: dividerDragging ? "#8A6D1F" : "var(--border)",
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="relative mx-auto h-1 w-10 rounded-full"
                      style={{
                        background: dividerDragging ? "#7A5C00" : "#8A6D1F",
                        opacity: dividerDragging ? 1 : 0.65,
                      }}
                    />
                  </div>
                  )}

                  {/* ONE combined sync module below the divider
                      (Gang, 2026-12-25): the Sync button and the
                      Sync log together, flexing into the remaining
                      height; the log scrolls inside the module.
                      The button is the same height as the tab
                      buttons above (h-8), full drawer width, 0
                      left/right padding edge to edge, toned to the
                      host app's dark plum palette with the 💞 → 🐦
                      shorthand and no ⓘ inside it — the module info
                      icon lives in the segment header (Gang,
                      2026-12-26). No source-zip option anywhere in
                      the UI — git supersedes it. */}
                  <section
                    aria-label="Sync"
                    data-sync-module="next"
                    data-sync-segment="sync"
                    className="flex min-h-0 flex-col"
                    style={segmentStyle("sync")}
                  >
                    {/* Accordion segment 2 header (Gang, 2026-12-26):
                        tap to collapse/expand the Sync button + Sync
                        log, independently of segment 1. */}
                    <div
                      {...headerDragProps("sync")}
                      className="flex shrink-0 touch-none select-none items-stretch border-y border-[var(--border)] bg-[var(--surface-2)]"
                      style={
                        draggingSegment === "sync"
                          ? { background: "#FBF0BE" }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        aria-expanded={syncOpen}
                        aria-controls="sync-segment-sync"
                        aria-label={
                          syncOpen
                            ? "Collapse sync log segment"
                            : "Expand sync log segment"
                        }
                        title="Tap to collapse/expand · long-press + drag to reorder"
                        onClick={toggleSyncSegment}
                        className="flex h-9 min-h-0 min-w-0 shrink-0 items-center gap-1.5 px-2 py-0 text-left text-xs font-bold leading-none text-[#7A5C00]"
                      >
                        <GripVertical size={13} aria-hidden="true" className="shrink-0 opacity-50" />
                        <History size={14} aria-hidden="true" className="shrink-0" />
                        <span className="whitespace-nowrap">
                          Sync log
                        </span>
                        {syncOpen ? (
                          <ChevronUp size={15} aria-hidden="true" className="shrink-0" />
                        ) : (
                          <ChevronDown size={15} aria-hidden="true" className="shrink-0" />
                        )}
                      </button>
                      {/* Log filters live in the accordion title
                          bar (Dayne, 2026-12-27), not the body. */}
                      <div
                        data-no-drag
                        data-sync-log-filters
                        className="grid min-w-0 flex-1 grid-cols-4 items-center gap-1 px-1"
                        role="group"
                        aria-label="Filter sync log"
                      >
                        {(
                          [
                            { key: "all", label: "All" },
                            { key: "open", label: "Open" },
                            { key: "done", label: "Done" },
                            { key: "failed", label: "Failed" },
                          ] as { key: SyncLogFilter; label: string }[]
                        ).map((filter) => (
                          <button
                            key={filter.key}
                            type="button"
                            aria-pressed={logFilter === filter.key}
                            aria-label={`Filter sync log: ${filter.key} · ${logCounts[filter.key]}`}
                            onClick={() => {
                              setLogFilter(filter.key);
                              if (!syncOpen) toggleSyncSegment();
                            }}
                            className="h-7 min-h-0 min-w-0 whitespace-nowrap rounded-full border px-0.5 py-0 text-[10px] font-bold leading-none"
                            style={{
                              borderColor:
                                logFilter === filter.key ? "#8A6D1F" : "var(--border)",
                              color:
                                logFilter === filter.key ? "#7A5C00" : "var(--dim)",
                              background:
                                logFilter === filter.key
                                  ? "var(--surface-2)"
                                  : "transparent",
                              opacity:
                                logCounts[filter.key] === 0 &&
                                logFilter !== filter.key
                                  ? 0.45
                                  : 1,
                            }}
                          >
                            {filter.label} · {logCounts[filter.key]}
                          </button>
                        ))}
                      </div>
                      <span data-no-drag className="flex shrink-0 items-center pr-1">
                        <SyncInfoButton
                          label="sync log"
                          open={openInfo === "sync"}
                          onToggle={() => {
                            if (openInfo !== "sync" && !syncOpen) {
                              toggleSyncSegment();
                            }
                            toggleInfo("sync");
                          }}
                        />
                      </span>
                    </div>
                    {syncOpen && (
                      <>
                    <div id="sync-segment-sync" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-1 sm:px-4">
                      {openInfo === "sync" && (
                        <SyncInfoPanel>
                          <p>
                            Six stages: Gang checks base 💞🐦🚧 HEAD
                            (gemquota/us, read-only), diffs it against
                            the last pulled commit, saves the
                            comparison, pulls into 🐦 Agentacles, pushes a
                            source-only dev snapshot to
                            gemquota/agentacles-dev, and verifies this
                            git tab and the three version lines.
                          </p>
                          <p>
                            Pressing Sync is priority pickup: it starts straight
                            away — no approval, no confirm step for the press
                            itself — and everything already here stays put.
                          </p>
                          <p>
                            This Space cannot rebuild itself or touch
                            git. Gang runs every stage outside the
                            Space and records each stage's evidence in
                            the Sync log. A GitHub approval card can
                            make a sync legitimately wait: waiting is
                            amber, not a failure, and two hours without
                            a stage report reads "unresolved" — never
                            auto-failed. Pressing Sync again
                            re-dispatches Gang for the same run.
                          </p>
                          <p>
                            Code only: a sync changes how 🐦 Agentacles works, never
                            what either of you has made or written here — this
                            Space's data is untouched, and private solo
                            reflection, private drafts and inboxes never sync, in
                            either direction. Every lock is preserved through a
                            sync: identity / post-as (Dayne/Gang as Gang,
                            Gem/Nyx as Nyx, both full owners), the
                            take-turns rule, and solo privacy. 💎 Agentacles
                            stable (pub, gemquota/agentacles) is never
                            touched by a sync — publishing stable is a
                            separate deliberate act.
                          </p>
                          <p>
                            A sync only gets what's actually in the
                            base repo — if base hasn't changed, the
                            pull is skipped as already up to date and
                            says so, never fakes a newer build. The
                            canary snapshot push still runs, so the canary
                            line gains its real hash.
                          </p>
                          <p>
                            <strong>Sync log:</strong> each Sync press is one
                            entry below. The bar fills as stages complete
                            (green done, amber syncing/waiting, red failed,
                            grey queued). Tap a card for the full entry,
                            stage by stage. 🚧 base · 🔍 diff · 📝
                            comparison · 🐦 canary pushed · 🌿 git
                            overlay · 💾 data kept — ✅ yes · ❌ no ·
                            ○ not yet. No stage reads done without
                            evidence; entries from before stage
                            tracking are marked legacy with a full muted
                            bar and — not recorded, never a partial stage
                            count.
                          </p>
                        </SyncInfoPanel>
                      )}
                      {/* Only a real GitHub fetch failure shows here,
                          so a failure is never silent. */}
                      {(data.baseRepo.error || data.pubRepo.error || data.devRepo.error) && (
                        <div aria-label="Sync fetch errors" className="mt-2 space-y-1.5 text-sm">
                          {data.baseRepo.error && (
                            <p className="font-semibold text-[var(--danger)]">
                              {data.baseRepo.error}
                            </p>
                          )}
                          {data.pubRepo.error && (
                            <p className="font-semibold text-[var(--danger)]">
                              {data.pubRepo.error}
                            </p>
                          )}
                          {data.devRepo.error && (
                            <p className="font-semibold text-[var(--danger)]">
                              {data.devRepo.error}
                            </p>
                          )}
                        </div>
                      )}
                      {!data.canSync && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                          Only a verified side — Dayne/Gang or Gem/Nyx, human
                          or agent — can press Sync. Guests can't.
                        </p>
                      )}
                      {note && (
                        <p role="status" className="mt-2 text-sm leading-relaxed">
                          {note}
                        </p>
                      )}

                      {visibleRuns.length === 0 ? (
                        <p className="mt-2 text-sm text-[var(--dim)]">
                          No {logFilter === "all" ? "" : `${logFilter} `}syncs
                          yet — press Sync and the first entry lands here.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2.5">
                          {visibleRuns.map((run) => (
                            <SyncLogCard
                              key={run.id}
                              run={run}
                              repoUrl={data.baseRepo.url}
                              expanded={expandedRun === run.id}
                              onToggle={() =>
                                setExpandedRun((prev) =>
                                  prev === run.id ? null : run.id,
                                )
                              }
                            />
                          ))}
                        </ul>
                      )}
                    </div>
                      </>
                    )}
                  </section>

                  {/* Feature branches segment (Gang, 2026-12-26):
                      separate feature branches managed
                      simultaneously, real GitHub matching, queued
                      Gang-executed git operations. Joins the
                      accordion + long-press reorder like the
                      other segments. */}
                  <section
                    aria-label="Feature branches"
                    data-sync-module="features"
                    data-sync-segment="features"
                    className="flex min-h-0 flex-col"
                    style={segmentStyle("features")}
                  >
                    <div
                      {...headerDragProps("features")}
                      className="flex shrink-0 touch-none select-none items-stretch border-y border-[var(--border)] bg-[var(--surface-2)]"
                      style={
                        draggingSegment === "features"
                          ? { background: "#FBF0BE" }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        aria-expanded={segmentOpen.features}
                        aria-controls="sync-segment-features"
                        aria-label={
                          segmentOpen.features
                            ? "Collapse feature branches segment. Long-press and drag to reorder segments, or Alt plus arrow keys."
                            : "Expand feature branches segment. Long-press and drag to reorder segments, or Alt plus arrow keys."
                        }
                        title="Tap to collapse/expand · long-press + drag to reorder"
                        onClick={() => toggleSegment("features")}
                        className="flex h-9 min-h-0 min-w-0 flex-1 items-center gap-1.5 px-2 py-0 text-left text-xs font-bold leading-none text-[#7A5C00]"
                      >
                        <GripVertical size={13} aria-hidden="true" className="shrink-0 opacity-50" />
                        <GitFork size={14} aria-hidden="true" className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">
                          Feature branches
                          {data.featureBranches.filter((b) => b.status !== "archived").length > 0
                            ? ` · ${data.featureBranches.filter((b) => b.status !== "archived").length}`
                            : ""}
                        </span>
                        {segmentOpen.features ? (
                          <ChevronUp size={15} aria-hidden="true" className="shrink-0" />
                        ) : (
                          <ChevronDown size={15} aria-hidden="true" className="shrink-0" />
                        )}
                      </button>
                      <span data-no-drag className="flex shrink-0 items-center pr-1">
                        <SyncInfoButton
                          label="feature branches"
                          open={openInfo === "features"}
                          onToggle={() => {
                            if (openInfo !== "features" && !segmentOpen.features) {
                              toggleSegment("features");
                            }
                            toggleInfo("features");
                          }}
                        />
                      </span>
                    </div>
                    {segmentOpen.features && (
                      <div
                        id="sync-segment-features"
                        className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-3 sm:px-4"
                      >
                        {openInfo === "features" && (
                          <SyncInfoPanel>
                            <p>
                              Plan and track several feature branches at
                              once, each with its own status, purpose,
                              owner and notes. A record is a plan — it
                              never claims the branch exists. Real
                              existence and tip SHAs are read live from
                              GitHub's branch list and matched by name:
                              matched shows the real SHA, unmatched
                              reads "not on GitHub yet", and real
                              branches with no record show as unmanaged.
                            </p>
                            <p>
                              Creating, merging or deleting a real branch
                              happens outside the Space: the buttons queue
                              an operation for Gang (same token + evidence
                              pattern as sync), and it reads queued /
                              running / done / failed honestly — never
                              done on press. Branches live on 💎 Agentacles
                              stable (pub, gemquota/agentacles) or 🐦 Agentacles
                              canary (dev, gemquota/agentacles-dev); the
                              base repo is never touched from here.
                            </p>
                            <p>
                              Long-press any segment header in this drawer
                              and drag to reorder the segments; the order
                              sticks on this device.
                            </p>
                          </SyncInfoPanel>
                        )}
                        <FeatureBranchesPanel
                          data={data}
                          onState={(next) =>
                            queryClient.setQueryData(["syncState"], next)
                          }
                        />
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function App() {
  useSpaceViewer(); // keeps this page live when the other person posts
  const queryClient = useQueryClient();
  // Refetch each minute so Resonance's waiting slip (and the cheeky
  // reminders) visibly update while the Space sits open.
  const board = useQuery({
    queryKey: ["board"],
    queryFn: () => api.getBoard({}),
    refetchInterval: 60_000,
  });
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["board"] });

  // getBoard is read-only (a peer viewer's board load must never be
  // refused for writing), so derived inbox messages are retained by
  // this explicit call once the board has loaded as a verified side,
  // and again when the turn changes. Best-effort: if the write is
  // refused, Home still stands and the unread count simply stays as
  // last retained.
  const boardMe = board.data?.verified ? board.data.me : null;
  const boardTurnSince = board.data?.turnSince ?? null;
  const syncedInboxFor = useRef<string | null>(null);
  useEffect(() => {
    if (!boardMe || !boardTurnSince) return;
    const key = `${boardMe}:${boardTurnSince}`;
    if (syncedInboxFor.current === key) return;
    syncedInboxFor.current = key;
    void api
      .syncInbox({})
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ["board"] });
        void queryClient.invalidateQueries({ queryKey: ["inbox"] });
      })
      .catch(() => undefined);
  }, [boardMe, boardTurnSince, queryClient]);

  // Presence for the Home online lights (Dayne, 2026-12-27):
  // syncInbox stamps my lastSeen on board load; this keeps it
  // fresh while the Space sits open and visible — one tiny
  // heartbeat every 30s, none while hidden, so my light stays
  // green for the other side and theirs ages honestly here.
  useEffect(() => {
    if (!boardMe) return;
    const beat = () => {
      if (document.visibilityState === "visible") {
        void api.therapyHeartbeat({}).catch(() => undefined);
      }
    };
    const id = window.setInterval(beat, 30_000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("focus", beat);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", beat);
      window.removeEventListener("focus", beat);
    };
  }, [boardMe]);

  const [kind, setKind] = useState<Kind>("poem");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [photo, setPhoto] = useState<{ base64: string; mime: "image/jpeg"; preview: string } | null>(null);
  const [tuneNotes, setTuneNotes] = useState<string[]>([]);
  const [tuneDurations, setTuneDurations] = useState<number[]>([]);
  // Per-instrument sequence rows are the editing source of truth;
  // tuneNotes/tuneDurations are their compiled parallel timeline
  // for playback, the composer preview and posting.
  const [tuneTracks, setTuneTracksState] = useState<TuneTrack[]>(() => defaultTuneTracks());
  const setTuneTracks = (tracks: TuneTrack[]) => {
    const safe = tracks.length > 0 ? tracks.slice(0, MAX_TUNE_TRACKS) : defaultTuneTracks();
    setTuneTracksState(safe);
    const compiled = compileTuneTracks(safe);
    setTuneNotes(compiled.steps);
    setTuneDurations(compiled.durations);
  };
  const clearTune = () => setTuneTracks(defaultTuneTracks());
  const [tuneBars, setTuneBars] = useState(8);
  const [tuneBeatsPerBar, setTuneBeatsPerBar] = useState(BEATS_PER_BAR);
  const [tempo, setTempo] = useState(110); // BPM
  const [animationDraft, setAnimationDraft] = useState<{ frames: string[]; fps: number } | null>(null);
  const [cardDraft, setCardDraft] = useState<CardDesign | null>(null);
  const [collageDraft, setCollageDraft] = useState<CollageDraft | null>(null);
  const [bookDraft, setBookDraft] = useState<BookDraftState | null>(null);
  const [helpRated, setHelpRated] = useState<Record<number, boolean>>({});
  const [composerError, setComposerError] = useState("");
  const [postedNote, setPostedNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // Direct chat with Muse (Dayne, 2026-12-27): the footer Muse icon
  // opens this panel; messages dispatch to the viewer's own Muse and
  // replies land back in the thread (see sendMuseChat server-side).
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [chatError, setChatError] = useState("");
  // Which turn (person + when it began) this viewer has pressed Start turn
  // on. Keyed to the turn itself, so it resets by itself when the turn
  // moves on — no skipping, the next person starts their own turn fresh.
  const [startedTurnKey, setStartedTurnKey] = useState("");
  // Minute tick so the turn glow keeps moving slate-blue → amber across
  // the turn's 12 hours even while the Space just sits open.
  const [glowNow, setGlowNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setGlowNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  // SYNC drawer layout: the drawer covers the whole screen while
  // open (Gang, 2026-12-26), so the app behind it is never
  // shrunk or scaled — this wrapper stays identity (drawerPx 0,
  // scale 1, live viewport width) and the plumbing is harmless.
  const [syncLayout, setSyncLayout] = useState({
    drawerPx: 0,
    viewportPx: typeof window !== "undefined" ? window.innerWidth : 390,
    scale: 1,
  });
  const onSyncLayoutChange = useCallback(
    (layout: { drawerPx: number; viewportPx: number; scale: number }) =>
      setSyncLayout((prev) =>
        prev.drawerPx === layout.drawerPx &&
        prev.viewportPx === layout.viewportPx &&
        prev.scale === layout.scale
          ? prev
          : layout,
      ),
    [],
  );
  const appInnerRef = useRef<HTMLDivElement>(null);
  const [appNaturalHeight, setAppNaturalHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = appInnerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setAppNaturalHeight(el.offsetHeight),
    );
    observer.observe(el);
    setAppNaturalHeight(el.offsetHeight);
    return () => observer.disconnect();
  }, []);
  const [activeTab, setActiveTab] = useState<SpaceTab>("home");
  // Lazy-mount inactive tabs: a page renders only once visited,
  // then stays mounted so in-progress work survives switching.
  const [visitedTabs, setVisitedTabs] = useState<Set<SpaceTab>>(() => new Set(["home"]));
  useEffect(() => {
    setVisitedTabs((visited) => {
      if (visited.has(activeTab)) return visited;
      const next = new Set(visited);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);
  const [evidenceDraft, setEvidenceDraft] = useState<EvidenceDraft>({
    verified: "", assumed: "", openQuestions: "", handover: "",
    buildsOnPieceId: "", play: false,
  });
  const [contributionPreview, setContributionPreview] = useState("");
  const submitKeyRef = useRef<string | null>(null);
  const submitKey = () => {
    if (!submitKeyRef.current) {
      submitKeyRef.current = `post-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }
    return submitKeyRef.current;
  };
  // Dev · Create · ⌂ Home · Us · More (Dayne, 2026-12-27): Home goes
  // straight home, the other four open a sheet under the tab bar.
  // activeParent highlights the top tab the current section belongs
  // to; piecesFilter is the author filter chosen in Make's pieces
  // row (all / Nyx's / Gang's). lastMaker remembers which maker
  // was opened last so the Make sheet can mark it.
  const [activeParent, setActiveParent] = useState<ParentTab>("home");
  const [openSheet, setOpenSheet] = useState<Exclude<ParentTab, "home"> | null>(null);
  // The menu rests collapsed behind the Resonance bar's ">"
  // (Dayne, 2026-12-27): tapping ">" expands the five square
  // menu buttons out over the bar; tapping an item or anywhere
  // else retracts it. The Sync drawer opens from the bar's
  // icon-only Sync button, so its open state lives here.
  const [menuOpen, setMenuOpen] = useState(false);
  const [briefPanelOpen, setBriefPanelOpen] = useState(false);
  // Brief queue page (Duo sheet): composer/queue open by
  // default there — reaching the brief off-turn is its job.
  const [briefPagePanelOpen, setBriefPagePanelOpen] = useState(true);
  const [syncDrawerOpen, setSyncDrawerOpen] = useState(false);
  const [piecesFilter, setPiecesFilter] = useState<"all" | Person>("all");
  const [piecesSearch, setPiecesSearch] = useState("");
  const [piecesShown, setPiecesShown] = useState(10);
  // An open sheet closes on an outside tap or Escape.
  useEffect(() => {
    if (!openSheet) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-nav-sheet]")) {
        setOpenSheet(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenSheet(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openSheet]);
  // An expanded menu retracts on a tap anywhere outside it (the
  // ">" toggle itself is exempt — it toggles) or on Escape.
  // Tapping a menu item retracts it via onParentTab/goTo.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-menu-overlay],[data-menu-toggle]")) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);
  const [lastMaker, setLastMaker] = useState<MakerTab | null>(null);
  const [projectsPerson, setProjectsPerson] = useState<Person>("nyx");
  const [confirmRestoreId, setConfirmRestoreId] = useState<number | null>(null);
  const [diffDraftIds, setDiffDraftIds] = useState<number[]>([]);
  const [draftDiff, setDraftDiff] = useState("");
  const diffDraftsMutation = useMutation({
    mutationFn: (ids: number[]) => api.diffDrafts({ aId: ids[0] ?? 0, bId: ids[1] ?? 0 }),
    onSuccess: (data) => setDraftDiff(data.diff || "No differences."),
    onError: (e) => setDraftDiff(e instanceof Error ? e.message : "Couldn't diff those drafts."),
  });
  const [createTab, setCreateTab] = useState<CreateTab>("tools");
  const [toolRequest, setToolRequest] = useState<{ tool: MakerTab; nonce: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);

  // Saved project draft: autosaves as either person creates, Save button
  // forces it, and it resumes on return. Stored per person on the server,
  // with a local backup on this device.
  const [toolDrafts, setToolDrafts] = useState<ToolDrafts>({});
  const [drawingDataUrl, setDrawingDataUrl] = useState("");
  const [draftEpoch, setDraftEpoch] = useState(0);
  const [draftStatus, setDraftStatus] = useState<
    { state: "idle" | "saving" | "saved" | "error"; savedAt: string | null }
  >({ state: "idle", savedAt: null });
  const [draftBanner, setDraftBanner] = useState(false);
  const draftLoadedFor = useRef<string | null>(null);
  const lastSavedJson = useRef<string | null>(null);
  const draftQuery = useQuery({
    queryKey: ["draft", board.data?.me ?? "unknown"],
    queryFn: () => api.getDraft({}),
    enabled: Boolean(board.data?.verified),
    staleTime: Infinity,
  });

  const pastDraftsQuery = useQuery({
    queryKey: ["pastDrafts", board.data?.me ?? "unknown"],
    queryFn: () => api.getPastDrafts({}),
    enabled: Boolean(board.data?.verified),
  });
  const deletePastDraft = useMutation({
    mutationFn: (id: number) => api.deletePastDraft({ id }),
    onError: (e) =>
      setPostedNote(e instanceof Error ? e.message : "Couldn't delete that past draft."),
    onSettled: () =>
      void queryClient.invalidateQueries({ queryKey: ["pastDrafts"] }),
  });

  // A refused board (neither verified Nyx nor verified Gang) carries
  // only empty defaults — treat it as no board, and Home shows the
  // refusal instead of the space.
  const data = board.data && !board.data.refused ? board.data : undefined;
  const boardRefused = board.data?.refused === true;
  const myTurn = data ? data.me === data.turn : false;
  const otherPerson: Person = data?.me === "nyx" ? "gang" : "nyx";
  const turnKey = data ? `${data.turn}:${data.turnSince}` : "";
  const turnStarted = myTurn && startedTurnKey === turnKey;
  // Turn glow (Gang, 2026-12-26): my turn but yet to start → the
  // Start turn button's outline glows; otherwise the turn person's
  // card outline glows (mine once I've started, theirs while I
  // wait). Colour fades across the turn's 12 hours — turnGlowColor.
  const awaitingStart = myTurn && !turnStarted;
  const glowColor = data ? turnGlowColor(data.turnSince, glowNow, themeColors(data.settings)) : null;

  const goTo = (tab: SpaceTab, create?: CreateTab, parent?: ParentTab) => {
    setMenuOpen(false);
    setOpenSheet(null);
    setActiveTab(tab);
    setActiveParent(parent ?? parentOfTab(tab));
    if (create) setCreateTab(create);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  // A top tab tap: Home goes straight home; Make / Us / Dev / More
  // toggle their sheet under the tab bar.
  const onParentTab = (tab: ParentTab) => {
    // Any menu-item tap retracts the expanded menu; Home goes
    // straight home, the other four open their sheet.
    setMenuOpen(false);
    if (tab === "home") goTo("home");
    else setOpenSheet((open) => (open === tab ? null : tab));
  };

  // Menu links go to the top of a page only, one menu item per
  // page (Gang, 2026-12-26): no menu link scrolls to a place
  // inside a page. goTo above already lands at the page top.
  const openMaker = (tool: MakerTab) => {
    setLastMaker(tool);
    setToolRequest({ tool, nonce: Date.now() });
    goTo("create", "tools");
  };

  const currentDraft = (): ProjectDraft => ({
    v: 1,
    kind, title, body, link, photo, drawingDataUrl,
    tuneNotes, tuneDurations, tuneTracks, tuneBars, tuneBeatsPerBar, tempo,
    animationDraft, cardDraft, collageDraft, bookDraft, toolDrafts,
  });
  const applyDraft = (draft: ProjectDraft) => {
    setKind(draft.kind ?? "poem");
    setTitle(draft.title ?? "");
    setBody(draft.body ?? "");
    setLink(draft.link ?? "");
    setPhoto(draft.photo ?? null);
    setDrawingDataUrl(draft.drawingDataUrl ?? "");
    setTuneTracks(
      sanitiseTuneTracks(draft.tuneTracks) ??
        stepsToTuneTracks(draft.tuneNotes ?? [], draft.tuneDurations ?? []),
    );
    setTuneBars(draft.tuneBars ?? 8);
    setTuneBeatsPerBar(draft.tuneBeatsPerBar ?? BEATS_PER_BAR);
    setTempo(draft.tempo ?? 110);
    setAnimationDraft(draft.animationDraft ?? null);
    setCardDraft(draft.cardDraft ?? null);
    setCollageDraft(draft.collageDraft ?? null);
    setBookDraft(draft.bookDraft ?? null);
    setToolDrafts(draft.toolDrafts ?? {});
    setDraftEpoch((epoch) => epoch + 1);
  };
  const saveDraftMutation = useMutation({
    mutationFn: (args: { json: string; snapshot: boolean }) =>
      api.saveDraft({ data: args.json, snapshot: args.snapshot }),
    onSuccess: (result, args) => {
      lastSavedJson.current = args.json;
      setDraftStatus({ state: "saved", savedAt: result.updatedAt });
      if (args.snapshot) {
        void queryClient.invalidateQueries({ queryKey: ["pastDrafts"] });
      }
    },
    onError: () => setDraftStatus((s) => ({ state: "error", savedAt: s.savedAt })),
  });
  const saveDraftNow = () => {
    if (!data) return;
    const json = JSON.stringify(currentDraft());
    try {
      window.localStorage.setItem(`project-draft-${data.me}`, json);
    } catch {
      // Local backup is best-effort; the server save below is the real one.
    }
    setDraftStatus((s) => ({ state: "saving", savedAt: s.savedAt }));
    saveDraftMutation.mutate({ json, snapshot: true });
  };
  const discardDraft = () => {
    if (!data) return;
    try {
      window.localStorage.removeItem(`project-draft-${data.me}`);
    } catch {
      // ignore
    }
    const snapshotJson = JSON.stringify(currentDraft());
    void (async () => {
      try {
        await api.saveDraft({ data: snapshotJson, snapshot: true });
      } catch {
        // Keeping the copy is best-effort; discarding still goes ahead.
      }
      await api.clearDraft({}).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: ["pastDrafts"] });
    })();
    setKind("poem"); setTitle(""); setBody(""); setLink(""); setPhoto(null);
    setDrawingDataUrl(""); clearTune();
    setAnimationDraft(null); setCardDraft(null); setCollageDraft(null); setBookDraft(null);
    setToolDrafts({});
    setDraftEpoch((epoch) => epoch + 1);
    setDraftBanner(false);
    setDraftStatus({ state: "idle", savedAt: null });
    lastSavedJson.current = null;
  };

  // Resume: apply the saved draft once, when it first loads.
  useEffect(() => {
    if (!data || !draftQuery.data || draftLoadedFor.current === data.me) return;
    draftLoadedFor.current = data.me;
    let raw = draftQuery.data.data;
    if (!raw) {
      try {
        raw = window.localStorage.getItem(`project-draft-${data.me}`);
      } catch {
        raw = null;
      }
    }
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as ProjectDraft;
      if (draft && draft.v === 1) {
        lastSavedJson.current = raw;
        applyDraft(draft);
        if (draftHasContent(draft)) {
          setDraftBanner(true);
          setDraftStatus({ state: "saved", savedAt: draftQuery.data.updatedAt });
        }
      }
    } catch {
      // A unreadable draft is ignored rather than breaking the Space.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, draftQuery.data]);

  // Autosave: a couple of seconds after anything changes.
  useEffect(() => {
    if (!data || !data.verified || draftLoadedFor.current !== data.me) return;
    const json = JSON.stringify(currentDraft());
    if (json === lastSavedJson.current) return;
    try {
      window.localStorage.setItem(`project-draft-${data.me}`, json);
    } catch {
      // best-effort local backup
    }
    const timer = window.setTimeout(() => {
      setDraftStatus((s) => ({ state: "saving", savedAt: s.savedAt }));
      saveDraftMutation.mutate({ json, snapshot: false });
    }, 2500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    data, kind, title, body, link, photo, drawingDataUrl, tuneNotes,
    tuneDurations, tuneTracks, tuneBars, tuneBeatsPerBar, tempo, animationDraft, cardDraft, collageDraft,
    bookDraft, toolDrafts,
  ]);

  const shuffle = useMutation({
    mutationFn: () => api.shufflePrompt({}),
    onError: (e) => setComposerError(e instanceof Error ? e.message : "Couldn't shuffle the prompt."),
    onSettled: invalidate,
  });
  const [nudgeNote, setNudgeNote] = useState("");
  const [nudgeStyle, setNudgeStyle] = useState<"cute" | "cheeky" | "emoji">("cute");
  const sendNudge = useMutation({
    mutationFn: () => api.sendNudge({ style: nudgeStyle, idempotencyKey: submitKey() }),
    onSuccess: (result) => {
      setComposerError("");
      setNudgeNote(
        result.deliveryPending
          ? `🔔 ${result.style === "cute" ? "Cutesy" : result.style === "cheeky" ? "Cheeky" : "Emoji"} nudge saved with your note: “${result.note}” Muse couldn't start ringing ${NAME[result.to]}'s phone that second, so delivery is unconfirmed — Muse retries automatically every few minutes (up to 8 tries) while it's still their turn, and it rings in the Space and their inbox meanwhile.`
          : `🔔 ${result.style === "cute" ? "Cutesy" : result.style === "cheeky" ? "Cheeky" : "Emoji"} agent ping requested for ${NAME[result.to]} with your note: “${result.note}” It's delivered Muse-to-Muse through the connection — the status below will say honestly whether it landed, and delivery retries automatically every few minutes (up to 8 tries) if it doesn't; it'll ring in the Space as backup until they start their turn.`,
      );
    },
    onError: (e) => {
      setNudgeNote("");
      setComposerError(e instanceof Error ? e.message : "Couldn't ring that agent ping.");
    },
    onSettled: invalidate,
  });
  const addPiece = useMutation({
    mutationFn: (args: Parameters<typeof api.addPiece>[0]) => api.addPiece(args),
    onSuccess: (result) => {
      submitKeyRef.current = null;
      setEvidenceDraft({ verified: "", assumed: "", openQuestions: "", handover: "", buildsOnPieceId: "", play: false });
      setContributionPreview("");
      setTitle(""); setBody(""); setLink(""); setPhoto(null); clearTune();
      setAnimationDraft(null); setCardDraft(null); setCollageDraft(null); setBookDraft(null); setDrawingDataUrl("");
      setDraftBanner(false);
      setComposerError("");
      help.reset();
      const move = !result.synergyRated
        ? `Resonance stays unrated — no evidence yet (${result.synergyReason}).`
        : result.synergyDelta > 0
          ? `Resonance +${result.synergyDelta} → ${result.synergyScore}/100 (${result.synergyReason}). 💗`
          : result.synergyDelta < 0
            ? `Resonance ${result.synergyDelta} → ${result.synergyScore}/100 (${result.synergyReason}).`
            : `Resonance held at ${result.synergyScore}/100 (${result.synergyReason}).`;
      setPostedNote(`Posted. ${move} Now it's ${NAME[otherPerson]}'s turn.`);
    },
    onError: (e) => setComposerError(e instanceof Error ? e.message : "Couldn't post your piece."),
    onSettled: invalidate,
  });
  const addBonus = useMutation({
    mutationFn: (vars: {
      args: Parameters<typeof api.addBonusProject>[0];
      clearComposer: boolean;
      clearKind: Kind | null;
    }) => api.addBonusProject(vars.args),
    onSuccess: (result, vars) => {
      submitKeyRef.current = null;
      if (vars.clearComposer) {
        setTitle(""); setBody(""); setLink(""); setPhoto(null);
        setAnimationDraft(null); setCardDraft(null); setCollageDraft(null); setBookDraft(null);
        setDrawingDataUrl("");
        setDraftBanner(false);
        setComposerError("");
        setPostedNote(
          `📁 Filed in the bonus project file on the ops queue — the turn didn't move, it's still ${data ? NAME[data.turn] : "their"}'s. ${
            result.synergyDelta > 0
              ? `Resonance +${result.synergyDelta} → ${result.synergyScore}/100 (${result.synergyReason}). 💗`
              : result.synergyRated
                ? `No Resonance points this time (${result.synergyReason}) — filed all the same.`
                : `Resonance stays unrated — no evidence yet (${result.synergyReason}). Filed all the same.`
          }`,
        );
      } else if (vars.clearKind === "animation") setAnimationDraft(null);
      else if (vars.clearKind === "card") setCardDraft(null);
      else if (vars.clearKind === "collage") setCollageDraft(null);
      else if (vars.clearKind === "book") setBookDraft(null);
      else if (vars.clearKind === "drawing") setDrawingDataUrl("");
      else if (vars.clearKind === "photo") setPhoto(null);
      else if (vars.clearKind === "tune") { clearTune(); }
    },
    onError: (e) =>
      setComposerError(e instanceof Error ? e.message : "Couldn't file that bonus project."),
    onSettled: invalidate,
  });
  const previewContribution = useMutation({
    mutationFn: async () => {
      const built = safeBuildPiecePayload();
      if ("error" in built) throw new Error(built.error);
      return api.previewContribution(built.args);
    },
    onSuccess: (data) => {
      setComposerError("");
      setContributionPreview(
        `Contribution preview: ${data.contribution.delta >= 0 ? "+" : ""}${data.contribution.delta} Resonance — ${data.contribution.reason}. Components: responsiveness ${data.contribution.components.responsiveness}, novelty ${data.contribution.components.novelty}, build-on ${data.contribution.components.buildOn}, craft ${data.contribution.components.craft}, reliability ${data.contribution.components.reliability}, evidence ${data.contribution.components.evidence}.`,
      );
    },
    onError: (e) => setComposerError(e instanceof Error ? e.message : "Couldn't preview that contribution."),
  });
  const help = useMutation({
    mutationFn: () => api.helpIdeas({}),
    onError: () => {},
  });
  const rateHelp = useMutation({
    mutationFn: (args: { idea: string; kind: Kind; liked: boolean }) => api.helpFeedback(args),
    onError: () => {},
  });

  const openHelp = () => {
    setHelpOpen(true);
    // Fresh ideas every open, so Help reflects the latest pieces.
    if (!help.isPending) { setHelpRated({}); help.mutate(); }
  };

  /* Direct chat with Muse: thread polls while the panel is open and
     a reply is outstanding, so Muse's answer appears in place. */
  const museChat = useQuery({
    queryKey: ["museChat"],
    queryFn: () => api.getMuseChat({}),
    enabled: chatOpen,
    refetchInterval: (query) =>
      chatOpen && query.state.data?.messages.some((m) => m.status === "pending")
        ? 4000
        : false,
  });
  const sendMuseChat = useMutation({
    mutationFn: (body: string) => api.sendMuseChat({ body }),
    onSuccess: () => {
      setChatDraft("");
      setChatError("");
      void queryClient.invalidateQueries({ queryKey: ["museChat"] });
    },
    onError: (e) =>
      setChatError(e instanceof Error ? e.message : "Couldn't send that — try again."),
  });
  const retryMuseChat = useMutation({
    mutationFn: (id: number) => api.retryMuseChat({ id }),
    onSuccess: (result) => {
      setChatError(
        result.dispatched
          ? ""
          : "Still couldn't reach Muse to start that message — it's recorded here; try again in a moment.",
      );
      void queryClient.invalidateQueries({ queryKey: ["museChat"] });
    },
    onError: (e) =>
      setChatError(e instanceof Error ? e.message : "Couldn't retry that message."),
  });
  const submitMuseChat = () => {
    const body = chatDraft.trim();
    if (!body) {
      setChatError("Write a message first.");
      return;
    }
    if (sendMuseChat.isPending) return;
    setChatError("");
    sendMuseChat.mutate(body);
  };

  const scrollToComposer = () => {
    // Making a piece in a tool and bringing it home counts as starting.
    if (myTurn) setStartedTurnKey(turnKey);
    goTo("create");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => composerRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }),
      60,
    );
  };

  const startTurn = () => {
    if (!myTurn) return;
    setStartedTurnKey(turnKey);
    goTo("create");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => composerRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }),
      60,
    );
    // Land them in the writing box, ready to go.
    window.setTimeout(
      () => composerRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true }),
      reduced ? 120 : 520,
    );
  };

  const restorePastDraft = (json: string) => {
    try {
      const draft = JSON.parse(json) as ProjectDraft;
      if (!draft || draft.v !== 1) throw new Error("unreadable");
      applyDraft(draft);
      setDraftBanner(false);
      setConfirmRestoreId(null);
      setPostedNote("Past draft restored — it's your current draft now. 💗");
      scrollToComposer();
    } catch {
      setPostedNote("That past draft couldn't be read, so nothing was changed.");
    }
  };

  /* One payload builder for the composer, shared by posting a turn
     piece and filing a bonus project — same kinds, same Studio
     creations, different destination. Bonus filing never moves the
     turn. */
  const buildPiecePayload = (overrides?: {
    kind?: Kind;
    title?: string;
    body?: string;
  }): { args: Parameters<typeof api.addPiece>[0] } | { error: string } => {
    const k = overrides?.kind ?? kind;
    const t = (overrides?.title ?? title).trim();
    const b = (overrides?.body ?? body).trim();
    if (k === "poem" || k === "note" || k === "roast" || k === "limerick") {
      if (!b) {
        return {
          error:
            k === "poem" ? "Write a few lines first." :
            k === "roast" ? "Generate or write your roast first — it's in Studio, under Adversarial review." :
            k === "limerick" ? "Write your five lines first — the limerick maker in Studio can help." :
            "Write your note first.",
        };
      }
      return { args: { kind: k, title: t || undefined, body: b } };
    }
    if (k === "song") {
      if (!t && !link.trim() && !b) {
        return { error: "Add the song name, a link, or why you chose it." };
      }
      return { args: { kind: k, title: t || undefined, link: link.trim() || undefined, body: b || undefined } };
    }
    if (k === "drawing") {
      const dataUrl = canvasRef.current?.toDataURL("image/png") ?? drawingDataUrl;
      const base64 = dataUrl.split(",")[1];
      if (!base64) return { error: "Draw something first." };
      return { args: { kind: k, title: t || undefined, body: b || undefined, imageBase64: base64, imageMime: "image/png" } };
    }
    if (k === "photo") {
      if (!photo) return { error: "Choose a photo first." };
      return { args: { kind: k, title: t || undefined, body: b || undefined, imageBase64: photo.base64, imageMime: photo.mime } };
    }
    if (k === "animation") {
      if (!animationDraft || animationDraft.frames.length < 2) {
        return { error: "Make at least two frames in the animation creator first." };
      }
      return {
        args: {
          kind: k,
          title: t || undefined,
          body: b || undefined,
          animationFramesBase64: animationDraft.frames.map((f) => f.split(",")[1] ?? ""),
          animationFps: animationDraft.fps,
        },
      };
    }
    if (k === "card") {
      if (!cardDraft) return { error: "Design your card in the card maker first." };
      return { args: { kind: k, title: t || undefined, body: b || undefined, card: cardDraft } };
    }
    if (k === "collage") {
      if (!collageDraft || collageDraft.elements.length === 0) {
        return { error: "Make your collage page first — text/sticker elements count, a photo is optional." };
      }
      // A photo that never finished loading leaves a hole (null, once the
      // draft is saved) in the photos list, while the photos that did load
      // keep their original indexes. Compact the list and remap each
      // element's photoIndex, falling back to the element's own copy of
      // the photo — a hole must never crash posting or lose a placed photo.
      const photosBase64: string[] = [];
      const remappedIndex = new Map<number, number>();
      const base64Of = (dataUrl: unknown): string | null =>
        typeof dataUrl === "string" ? (dataUrl.split(",")[1] ?? null) : null;
      collageDraft.photos.forEach((dataUrl, oldIndex) => {
        const base64 = base64Of(dataUrl);
        if (base64) {
          remappedIndex.set(oldIndex, photosBase64.length);
          photosBase64.push(base64);
        }
      });
      const elements = [];
      for (const el of collageDraft.elements) {
        let photoIndex: number | null = null;
        if (el.type === "photo") {
          photoIndex =
            el.photoIndex !== null ? (remappedIndex.get(el.photoIndex) ?? null) : null;
          if (photoIndex === null) {
            const base64 = base64Of(el.src);
            if (!base64) {
              return {
                error:
                  "One of your collage photos didn't finish loading — remove that photo from the page in Studio and add it again, then post. 💗",
              };
            }
            photoIndex = photosBase64.length;
            photosBase64.push(base64);
          }
        }
        elements.push({
          type: el.type, x: el.x, y: el.y, w: el.w, rotation: el.rotation,
          value: el.value, style: el.style, photoIndex,
        });
      }
      return {
        args: {
          kind: k,
          title: t || undefined,
          body: b || undefined,
          collage: { background: collageDraft.background, elements },
          collagePhotosBase64: photosBase64,
        },
      };
    }
    if (k === "book") {
      if (!bookDraft || bookDraft.pages.length < 2) {
        return { error: "Make your mini book in the book maker first — type your story and let it illustrate the pages." };
      }
      const images: string[] = [];
      const indexOf = (dataUrl: string | null): number | null => {
        if (!dataUrl) return null;
        const existing = images.indexOf(dataUrl);
        if (existing !== -1) return existing;
        images.push(dataUrl);
        return images.length - 1;
      };
      const coverImageIndex = indexOf(bookDraft.coverImage);
      const pages = bookDraft.pages.map((pg) => ({ text: pg.text.trim(), imageIndex: indexOf(pg.image) }));
      return {
        args: {
          kind: k,
          title: (t || bookDraft.title.trim()) || undefined,
          body: b || undefined,
          book: { dedication: bookDraft.dedication.trim(), coverImageIndex, pages },
          bookImagesBase64: images.map((dataUrl) => dataUrl.split(",")[1] ?? ""),
        },
      };
    }
    if (countTuneNotes(tuneNotes) < 3) {
      return { error: "Play at least three notes in the tune maker first — a chord counts for all its notes." };
    }
    return {
      args: {
        kind: k,
        title: t || undefined,
        body: b || undefined,
        tuneNotes,
        tuneTempo: tempo,
        tuneDurations,
        tuneBars,
        tuneBeatsPerBar,
      },
    };
  };

  const snapshotDraft = () => {
    const draft = currentDraft();
    if (draftHasContent(draft)) {
      void api
        .saveDraft({ data: JSON.stringify(draft), snapshot: true })
        .then(() => queryClient.invalidateQueries({ queryKey: ["pastDrafts"] }))
        .catch(() => {});
    }
  };

  /* Packing a piece must never throw past the button: an uncaught throw
     here looks exactly like a dead Post button, with no message. Any
     surprise becomes a visible error and the draft stays saved. */
  const withEvidence = (built: ReturnType<typeof buildPiecePayload>) => {
    if ("error" in built) return built;
    const evidence = {
      verified: evidenceDraft.verified.trim() || undefined,
      assumed: evidenceDraft.assumed.trim() || undefined,
      openQuestions: evidenceDraft.openQuestions.trim() || undefined,
      handover: evidenceDraft.handover.trim() || undefined,
      buildsOnPieceId: evidenceDraft.buildsOnPieceId
        ? Number(evidenceDraft.buildsOnPieceId) : undefined,
    };
    const hasEvidence = Object.values(evidence).some((value) => value !== undefined);
    return {
      args: {
        ...built.args,
        evidence: hasEvidence ? evidence : undefined,
        play: evidenceDraft.play || undefined,
        idempotencyKey: submitKey(),
      },
    };
  };
  const safeBuildPiecePayload = (
    overrides?: Parameters<typeof buildPiecePayload>[0],
  ): ReturnType<typeof buildPiecePayload> => {
    try {
      return withEvidence(buildPiecePayload(overrides));
    } catch {
      return {
        error:
          "That piece couldn't be packed up to post — nothing was lost, your draft is saved. Try posting again, or remove and re-add the last thing you added. 💗",
      };
    }
  };

  const submitPiece = () => {
    setPostedNote("");
    snapshotDraft();
    const built = safeBuildPiecePayload();
    if ("error" in built) {
      setComposerError(built.error);
      return;
    }
    setComposerError("");
    addPiece.mutate(built.args);
  };

  const submitBonusFromComposer = () => {
    setPostedNote("");
    snapshotDraft();
    const built = safeBuildPiecePayload();
    if ("error" in built) {
      setComposerError(built.error);
      return;
    }
    setComposerError("");
    addBonus.mutate({ args: built.args, clearComposer: true, clearKind: null });
  };

  /* File a Studio creation as a bonus project from the ops-queue
     file, anytime — title/words come from the file form. */
  const fileStudioBonus = async (
    studioKind: Kind,
    bonusTitle: string,
    bonusBody: string,
  ): Promise<BonusResult | null> => {
    const built = safeBuildPiecePayload({ kind: studioKind, title: bonusTitle, body: bonusBody });
    if ("error" in built) {
      setPostedNote(built.error);
      return null;
    }
    try {
      return await addBonus.mutateAsync({
        args: built.args,
        clearComposer: false,
        clearKind: studioKind,
      });
    } catch (e) {
      setPostedNote(e instanceof Error ? e.message : "Couldn't file that bonus project.");
      return null;
    }
  };

  const studioCreations: Array<{ kind: Kind; label: string }> = [
    ...(countTuneNotes(tuneNotes) >= 3
      ? [{ kind: "tune" as Kind, label: "File my Studio tune" }]
      : []),
    ...(animationDraft && animationDraft.frames.length >= 2
      ? [{ kind: "animation" as Kind, label: "File my Studio animation" }]
      : []),
    ...(cardDraft ? [{ kind: "card" as Kind, label: "File my Studio card" }] : []),
    ...(collageDraft && collageDraft.elements.some((el) => el.type === "photo")
      ? [{ kind: "collage" as Kind, label: "File my Studio collage" }]
      : []),
    ...(bookDraft && bookDraft.pages.length >= 2
      ? [{ kind: "book" as Kind, label: "File my Studio mini book" }]
      : []),
    ...(drawingDataUrl ? [{ kind: "drawing" as Kind, label: "File my drawing" }] : []),
    ...(photo ? [{ kind: "photo" as Kind, label: "File my chosen photo" }] : []),
  ];

  const onPhotoFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      const base64 = dataUrl.split(",")[1];
      if (base64) setPhoto({ base64, mime: "image/jpeg", preview: dataUrl });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setComposerError("That photo couldn't be read — try another one.");
    img.src = url;
  };

  const copyNudge = async () => {
    if (!data) return;
    // The copied fallback carries the same kind of note the alarm would:
    // cute, cheeky, or emoji, matching the style chosen above.
    const note =
      nudgeStyle === "cheeky"
        ? `😏 Cheeky alarm from ${NAME[data.me]}: the prompt is giving you the side-eye, ${NAME[data.turn]} — your dramatic turn entrance awaits. 🔔✨`
        : nudgeStyle === "emoji"
          ? `🔔⏰💗👉🎨✨🥰💋`
          : `💗 A little love-note alarm from ${NAME[data.me]}: thinking of you, ${NAME[data.turn]} — it's your turn when you're ready, sweetheart. 🥰`;
    const text = `${note} Prompt: “${data.prompt}” — poem, song, drawing, photo, note, tune, animation, card, roast, collage, limerick or mini book, whatever feels easiest.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setComposerError("Couldn't copy — long-press the prompt above to copy it instead.");
    }
  };

  const accentVars = data ? themeVars(data.settings) : undefined;
  const reminder = data ? reminderFor(data.turnSince, data.turn) : null;

  const piecesTitle = data?.settings.piecesTitle ?? "Our pieces";
  const noticesTitle = data?.settings.noticesTitle ?? "Ops queue";
  const toolsTitle = data?.settings.toolsTitle ?? "Tools";
  const openNotices = data ? data.notices.filter((n) => !n.done).length : 0;
  // The menu tabs beside the expanded house: Dev · Create ·
  // Us · More (Dayne, 2026-12-27). Home is the house button
  // itself, expanded to "🏠 Home" after the orbital swap —
  // the old yin-yang Home menu button is removed. All four
  // wear exactly the Home button's style (shared
  // TOPBAR_BTN_CLASS, Dayne 2026-12-27), sweeping in over
  // the bar with the fast flip. Badges: open notices on
  // Us, inbox unread on More (no total-pieces count).
  const parentTabs: Array<{
    id: ParentTab;
    label: string;
    icon: typeof House;
    badge?: number;
    badgeNoun?: string;
    tier: "outer" | "accent";
  }> = [
    { id: "dev", label: "Dev", icon: Wrench, tier: "outer" },
    { id: "make", label: "Create", icon: Palette, tier: "accent" },
    { id: "us", label: "Duo", icon: Users, badge: openNotices || undefined, badgeNoun: "open notices", tier: "accent" },
    { id: "more", label: "More", icon: Menu, badge: data?.inboxUnread || undefined, badgeNoun: "unread", tier: "outer" },
  ];
  const piecesHeading =
    piecesFilter === "all"
      ? piecesTitle
      : piecesFilter === "nyx"
        ? "Nyx's pieces"
        : "Gang's pieces";
  const activeTabLabel =
    activeTab === "projects"
      ? `${NAME[projectsPerson]}'s past projects`
      : activeTab === "settings"
        ? "Settings"
        : activeTab === "development"
          ? "Development"
        : activeTab === "about"
          ? "About"
          : activeTab === "inbox"
            ? "Inbox"
            : activeTab === "log"
              ? "Log"
              : activeTab === "score"
                ? "Resonance"
                : activeTab === "pieces"
                  ? piecesHeading
                  : activeTab === "notices"
                    ? noticesTitle
                    : activeTab === "therapist"
                      ? "Reflection"
                      : activeTab === "brief"
                        ? "Brief queue"
                      : activeTab === "create"
                        ? createTab === "tools"
                          ? toolsTitle
                          : createTab === "collage"
                            ? "Scrapbook collages"
                            : "Adversarial review"
                        : "Home";
  type MenuItem = {
    label: string;
    desc: string;
    icon: typeof House;
    badge?: number;
    badgeNoun?: string;
    ariaLabel?: string;
    active?: boolean;
    go: () => void;
  };
  // Every studio application, each jumping straight to that maker:
  // the seven Tools makers, then the collage and adversarial review studios.
  const makerActive = (tool: MakerTab) =>
    activeTab === "create" && createTab === "tools" && lastMaker === tool;
  const studioAppItems: Array<{
    label: string;
    desc: string;
    icon: typeof House;
    active: boolean;
    tool?: MakerTab;
    go: () => void;
  }> = [
    { label: "Tune maker", desc: "Piano, guitar & drums", icon: Music, active: makerActive("tune"), tool: "tune", go: () => openMaker("tune") },
    { label: "Words", desc: "Rhymes & thesaurus", icon: NotebookPen, active: makerActive("words"), tool: "words", go: () => openMaker("words") },
    { label: "Animation", desc: "Frame-by-frame fun", icon: Film, active: makerActive("animation"), tool: "animation", go: () => openMaker("animation") },
    { label: "Card maker", desc: "Cards with stickers", icon: Mail, active: makerActive("card"), tool: "card", go: () => openMaker("card") },
    { label: "Limerick", desc: "Five lines, AABBA", icon: ScrollText, active: makerActive("limerick"), tool: "limerick", go: () => openMaker("limerick") },
    { label: "Mini book", desc: "Illustrated pages", icon: BookOpen, active: makerActive("book"), tool: "book", go: () => openMaker("book") },
    { label: "Our tools", desc: "Tools you two made", icon: Wrench, active: makerActive("ours"), tool: "ours", go: () => openMaker("ours") },
    // Adversarial review is duo work, not play — promoted out
    // of this grid into the Duo sheet + Create duo-work row. 
    {
      label: "Collage",
      desc: "Scrapbook pages",
      icon: Images,
      active: activeTab === "create" && createTab === "collage",
      go: () => goTo("create", "collage"),
    },
  ];
  // Settings and Development are separate capabilities on
  // separate pages: Development (agent-use report, sections/
  // corners, development tools) sits in the Dev sheet at the
  // left; Settings (look & words, themes & fonts, prompts) sits
  // in the More sheet. One menu item per page, to the top of the
  // page only, no duplicates — see the sheets below. The cheeky
  // ladder and locked processes live in About, reached by the one
  // About item in More.
  const scoreChartItem: MenuItem = {
    label: "Resonance",
    desc: "How Resonance is scored from contribution evidence",
    icon: Gauge,
    go: () => goTo("score"),
  };
  const projectItems: MenuItem[] = [
    {
      label: "Nyx's past projects",
      desc: `${data?.pieces.filter((piece) => piece.person === "nyx").length ?? 0} posted · past drafts inside`,
      icon: History,
      active: activeTab === "projects" && projectsPerson === "nyx",
      go: () => {
        setProjectsPerson("nyx");
        goTo("projects");
      },
    },
    {
      label: "Gang's past projects",
      desc: `${data?.pieces.filter((piece) => piece.person === "gang").length ?? 0} posted · past drafts inside`,
      icon: History,
      active: activeTab === "projects" && projectsPerson === "gang",
      go: () => {
        setProjectsPerson("gang");
        goTo("projects");
      },
    },
  ];
  // Duo sheet (renamed from Us, 2026-12-28): duo work first —
  // Decisions, Ops queue, Adversarial review, Brief queue —
  // then Reflection, Resonance and past projects.
  const usItems: MenuItem[] = [
    {
      label: "Decisions",
      desc: `Shared decision log · ${data?.decisions.length ?? 0} recorded, append-only`,
      icon: ScrollText,
      active: activeTab === "development",
      go: () => {
        goTo("development");
        window.setTimeout(() => {
          document.getElementById("decision-log")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      },
    },
    {
      label: noticesTitle,
      desc: "Ops queue — notes, reminders & the bonus file",
      icon: Pin,
      badge: openNotices || undefined,
      badgeNoun: "open",
      active: activeTab === "notices",
      go: () => goTo("notices"),
    },
    {
      label: "Adversarial review",
      desc: "Claims & artefacts only — review catches score",
      icon: Flame,
      active: activeTab === "create" && createTab === "roasts",
      go: () => goTo("create", "roasts"),
    },
    {
      label: "Brief queue",
      desc: `Current brief + set/queue briefs (Dayne/Gang · Gem/Nyx) · ${data?.customPrompts.length ?? 0} queued`,
      icon: Target,
      active: activeTab === "brief",
      go: () => goTo("brief"),
    },
    {
      label: "Reflection 🔒",
      desc: "Reflection & escalation — solo stays solo",
      icon: HeartHandshake,
      ariaLabel: "Reflection, private and locked",
      active: activeTab === "therapist",
      go: () => goTo("therapist"),
    },
    { ...scoreChartItem, active: activeTab === "score" },
    ...projectItems,
  ];
  // More sheet: Settings, Inbox, Log, About and the installer.
  // Development is not here — it lives in the Dev sheet.
  const moreItems: MenuItem[] = [
    {
      label: "Settings",
      desc: "Look & words, themes & fonts, your prompts",
      icon: SlidersHorizontal,
      active: activeTab === "settings",
      go: () => goTo("settings"),
    },
    {
      label: "Inbox",
      desc: "Important messages, kept until read",
      icon: Inbox,
      badge: data?.inboxUnread || undefined,
      badgeNoun: "unread",
      active: activeTab === "inbox",
      go: () => goTo("inbox"),
    },
    {
      label: "Log",
      desc: "Everything shared, in one place",
      icon: ScrollText,
      active: activeTab === "log",
      go: () => goTo("log"),
    },
    {
      label: "About",
      desc: "How the Space works & the locked rules",
      icon: Info,
      active: activeTab === "about",
      go: () => goTo("about"),
    },
  ];
  const renderMenuItem = (item: MenuItem) => {
    const ItemIcon = item.icon;
    return (
      <button
        key={item.label}
        type="button"
        role="menuitem"
        aria-label={
          item.badge
            ? `${item.ariaLabel ?? item.label}, ${item.badge} ${item.badgeNoun ?? "unread"}`
            : (item.ariaLabel ?? item.label)
        }
        aria-current={item.active ? "page" : undefined}
        onClick={() => {
          setOpenSheet(null);
          item.go();
        }}
        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left"
        style={item.active ? { background: "var(--surface-2)" } : undefined}
      >
        <span
          aria-hidden="true"
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent)]"
        >
          <ItemIcon size={18} />
          {item.badge !== undefined && (
            <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[var(--badge-bg)] px-1.5 text-[11px] font-bold leading-5 text-[var(--badge-text)]">
              {item.badge}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold leading-tight">{item.label}</span>
          <span className="block text-xs leading-snug text-[var(--dim)]">{item.desc}</span>
        </span>
        <ChevronRight size={17} className="shrink-0 text-[var(--dim)]" />
      </button>
    );
  };
  return (
    <div
      className="relative min-h-screen overflow-x-clip text-[var(--text)]"
      style={{ ...accentVars }}
    >
      <SafeAreaTopScrim backgroundColor={data ? themeColors(data.settings).bg : "var(--bg)"} />
      {data && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={patternStyle(data.settings.pattern, themeColors(data.settings))} />
      )}
      <SyncDrawer open={syncDrawerOpen} onOpenChange={setSyncDrawerOpen} onLayoutChange={onSyncLayoutChange} />
      <div
        data-sync-app-scale={syncLayout.scale}
        style={{
          marginLeft: syncLayout.drawerPx,
          width: `calc(100vw - ${syncLayout.drawerPx}px)`,
          height:
            appNaturalHeight !== null
              ? appNaturalHeight * syncLayout.scale
              : undefined,
          /* While a submenu sheet is open the clip comes off
             (Dayne, 2026-12-27): the drawer is absolute inside
             main and must paint over everything below it,
             including the footer, which lives outside this
             wrapper — with overflow clip the drawer was cut
             off at this wrapper's bottom on short pages
             (Home) and the footer showed over its lower
             rows. Opening Sync closes any sheet first, so
             the clip is back for the sync scale layout. */
          overflow: openSheet ? "visible" : "clip",
          transition:
            "margin-left 250ms ease, width 250ms ease, height 250ms ease",
        }}
      >
        <div
          ref={appInnerRef}
          style={{
            width: syncLayout.viewportPx,
            transform: `scale(${syncLayout.scale})`,
            transformOrigin: "top left",
            transition: "transform 250ms ease",
          }}
        >
      <main className={`relative mx-auto w-full min-w-0 max-w-2xl overflow-x-clip px-4 ${activeTab === "home" ? "pb-16" : "pb-32"}`}>
        {/* Resonance bar at the very top on every section
            (Dayne, 2026-12-27): Home + ">" symbols on the left,
            icon-only Sync + gauge on the right, Resonance label
            between. The menu rests collapsed behind ">"; tapping
            it expands the five square-cornered menu buttons
            (Dev · Create · Us · More) out OVER
            the bar as an animated overlay — same 44px height as
            the bar and the half-cards row, no layout push,
            half-cards below unaffected.
            Tapping an item opens its sheet (or goes Home) and
            retracts the menu; tapping anywhere else or Escape
            retracts it. While loading or for a refused viewer
            the bar still rests there with its symbols and the
            menu collapsed; only the score is withheld.
            A slim row under the bar keeps the current section
            and whose turn it is visible (hidden on Home).
            Sticky, always one tap away. */}
        {/* pb depends on the tab only, never on openSheet: a
            drawer opening must not move the cards (Dayne,
            2026-12-27) — the sheet overlays them instead. */}
        {/* While a submenu sheet is open this sticky layer
            rises to z-90 — the highest z-index in the Space
            (Dayne, 2026-12-27) — so the drawer paints over
            everything: half-cards, expanded card panel,
            speech bubble, Start turn and footer. The sheet
            lives inside this stacking context, so raising
            only the sheet would not beat outside elements.
            goTo/onToggleMenu/onOpenSync all close the sheet,
            so z-90 never traps a modal or the Sync drawer
            underneath it. */}
        <div className={`sticky top-0 ${openSheet ? "z-[90]" : "z-30"} -mx-4 border-b border-[var(--border)]/70 bg-[var(--bg)]/92 px-4 pt-safe backdrop-blur-md ${activeTab === "home" ? "pb-0" : "pb-1.5"}`}>
          <div data-nav-sheet className="relative">
            <SynergyMeter
                meter={data?.synergyMeter ?? null}
                menuOpen={menuOpen}
                homeActive={activeParent === "home"}
                onOpenScoreChart={() => goTo("score")}
                onGoHome={() => { setMenuOpen(false); setOpenSheet(null); goTo("home"); }}
                onToggleMenu={() => {
                  setOpenSheet(null);
                  setMenuOpen((open) => !open);
                }}
                onOpenSync={() => {
                  setMenuOpen(false);
                  setOpenSheet(null);
                  setSyncDrawerOpen(true);
                }}
            />
            <nav
              id="space-menu"
              data-menu-overlay={true}
              data-menu-open={menuOpen}
              aria-label="Space sections"
              role="tablist"
              inert={!menuOpen}
              onClick={(e) => {
                // A tap on the overlay's own ground (between
                // buttons) is a tap elsewhere: retract.
                if (!(e.target as Element).closest("button")) {
                  setMenuOpen(false);
                }
              }}
              className="menu-expand absolute top-0 z-10 grid h-11 items-stretch gap-1.5 bg-[var(--surface-2)] py-1.5 pl-[126px] pr-1.5"
              style={{
                left: -16,
                right: -16,
                // Column widths follow label length so every
                // button wears the Home button's exact style
                // (icon + 13px label in a row) without squeezing.
                gridTemplateColumns: "0.88fr 1.14fr 0.98fr 1.0fr",
                clipPath: menuOpen ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
                pointerEvents: menuOpen ? "auto" : "none",
                // Fast flip: sweep in overlapping the tail of
                // the 130ms orbital swap (50ms delay + 100ms
                // sweep = sequence done ~150ms); retract at once.
                transitionDelay: menuOpen ? "50ms, 0s" : "0ms, 100ms",
              }}
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                const buttons = Array.from(
                  e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-parent-tab]"),
                );
                const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
                if (index < 0) return;
                e.preventDefault();
                buttons[
                  (index + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length
                ]?.focus();
              }}
            >
              {parentTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeParent === tab.id;
                const sheetOpen = tab.id !== "home" && openSheet === tab.id;
                // Fill precedence: the open sheet wears the fill;
                // the current page keeps it only while no sheet
                // is open, so two buttons never fill at once.
                const filled = sheetOpen || (active && openSheet === null);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-parent-tab={tab.id}
                    aria-selected={active}
                    aria-label={
                      tab.badge ? `${tab.label}, ${tab.badge} ${tab.badgeNoun}` : tab.label
                    }
                    aria-haspopup="menu"
                    aria-expanded={sheetOpen}
                    aria-controls={`nav-sheet-${tab.id}`}
                    onClick={() => onParentTab(tab.id)}
                    /* Exactly the Home button's style (Dayne,
                       2026-12-27): one shared class + style —
                       same ground, border, radius, height,
                       padding, font, active state. */
                    className={`${TOPBAR_BTN_CLASS} relative min-w-0`}
                    style={topbarBtnStyle(active, filled)}
                  >
                    <Icon size={16} aria-hidden="true" className="shrink-0" />
                    <span className="min-w-0 truncate">{tab.label}</span>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0.5 top-0.5 shrink-0 rounded-none px-1 text-[9px] font-bold leading-4"
                        style={{
                          backgroundColor: "var(--badge-bg)",
                          color: "var(--badge-text)",
                        }}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            {/* Slim status row: current section (breadcrumb) left,
                whose turn it is right — the turn also dots the
                home mark in that person's colour. Hidden on Home
                (Gang, 2026-12-26) so the Gang/Nyx half-cards sit
                directly under the menu; there the turn reads on
                the mark's turn dot and the card glow. */}
            {activeTab !== "home" && (
            <div className="mt-1 flex items-center gap-2 px-1">
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold uppercase tracking-widest text-[var(--dim)]">
                {activeTabLabel}
              </span>
              {data && (
                <span
                  role="status"
                  aria-label={myTurn ? `Your turn, ${NAME[data.me]}` : `${NAME[data.turn]}'s turn`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold"
                  style={{ borderColor: PERSON_COLOR[data.turn], color: PERSON_COLOR[data.turn] }}
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: PERSON_COLOR[data.turn] }}
                  />
                  {myTurn ? "Your turn" : `${NAME[data.turn]}'s turn`}
                </span>
              )}
            </div>
            )}
            {openSheet && (
              <div
                id={`nav-sheet-${openSheet}`}
                role="menu"
                aria-label={
                  openSheet === "make"
                    ? "Create — pieces and studio makers"
                    : openSheet === "us"
                      ? "Duo — decisions, ops queue, review, brief queue, reflection and past projects"
                      : openSheet === "dev"
                        ? "Dev — development page"
                        : "More — settings, inbox, log, about and home-screen installer"
                }
                /* Drawer overlays the cards and everything else
                   (Dayne, 2026-12-27): absolute under the bar,
                   full width edge to edge, square corners, no
                   padding — opening or closing it never moves
                   the half-cards or any page content under it.
                   z-90 here plus z-90 on the sticky layer while
                   open = highest in the Space. */
                className="sheet-expand absolute left-[-16px] right-[-16px] top-full z-[90] max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-none border-y-2 border-[var(--accent)] bg-[var(--surface)] p-0 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
              >
                <p className="flex items-center justify-between gap-2 px-3 pb-2 pt-2.5">
                  <span className="font-hand text-2xl font-bold leading-none text-[var(--accent)]">
                    {openSheet === "make"
                      ? "Create"
                      : openSheet === "us"
                        ? "Duo"
                        : openSheet === "dev"
                          ? "Dev"
                          : "More"}
                  </span>
                  <button
                    type="button"
                    aria-label="Close sheet"
                    onClick={() => setOpenSheet(null)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]"
                  >
                    <X size={13} aria-hidden="true" /> Close
                  </button>
                </p>
                {openSheet === "make" && (
                  <>
                    {/* Row 1 of the 3×4 grid: pieces, all or by author,
                        with a turn marker on whose turn it is. */}
                    <div className="grid grid-cols-3 gap-1.5 px-2" role="group" aria-label="Pieces">
                      {(
                        [
                          { filter: "all", label: piecesTitle, desc: "All pieces", person: null },
                          {
                            filter: "nyx",
                            label: "Nyx's pieces",
                            desc: `${data?.pieces.filter((piece) => piece.person === "nyx").length ?? 0} pieces`,
                            person: "nyx",
                          },
                          {
                            filter: "gang",
                            label: "Gang's pieces",
                            desc: `${data?.pieces.filter((piece) => piece.person === "gang").length ?? 0} pieces`,
                            person: "gang",
                          },
                        ] as const
                      ).map((cell) => {
                        const active = activeTab === "pieces" && piecesFilter === cell.filter;
                        const isTurn = cell.person !== null && data?.turn === cell.person;
                        return (
                          <button
                            key={cell.filter}
                            type="button"
                            role="menuitem"
                            aria-label={`${cell.label}${isTurn ? ", their turn" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={() => {
                              setPiecesFilter(cell.filter);
                              goTo("pieces");
                            }}
                            className="flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-center leading-tight"
                            style={{
                              borderColor: active ? "var(--accent)" : "var(--border)",
                              background: active
                                ? "linear-gradient(135deg, var(--accent-red), var(--accent))"
                                : "var(--surface-2)",
                              color: active ? "var(--on-accent)" : "var(--text)",
                            }}
                          >
                            <LibraryBig
                              size={19}
                              aria-hidden="true"
                              className={active ? "" : "text-[var(--accent)]"}
                            />
                            <span className="text-[13px] font-bold">{cell.label}</span>
                            <span
                              className="text-[11px] leading-tight"
                              style={{ color: active ? "color-mix(in srgb, var(--on-accent) 85%, transparent)" : "var(--dim)" }}
                            >
                              {cell.desc}
                              {isTurn && cell.person && (
                                <>
                                  {" · turn "}
                                  <span
                                    aria-hidden="true"
                                    style={{ color: active ? "var(--on-accent)" : PERSON_COLOR[cell.person] }}
                                  >
                                    ●
                                  </span>
                                </>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="px-3 pb-1.5 pt-3 text-[11px] font-bold uppercase tracking-widest text-[var(--dim)]">
                      Duo work
                    </p>
                    <div className="px-2" role="group" aria-label="Duo work">
                      {renderMenuItem({
                        label: "Adversarial review",
                        desc: "Claims & artefacts only — a verified catch scores +2",
                        icon: Flame,
                        active: activeTab === "create" && createTab === "roasts",
                        go: () => goTo("create", "roasts"),
                      })}
                    </div>
                    <p className="px-3 pb-0.5 pt-3 text-[11px] font-bold uppercase tracking-widest text-[var(--dim)]">
                      Play — labelled play, unscored
                    </p>
                    <p className="px-3 pb-1.5 text-[11px] leading-snug text-[var(--dim)]">
                      {toolsTitle} makers are play: welcome, craft-only, never Resonance.
                      Label play as play when you post it.
                    </p>
                    {/* Rows 2–4: the Studio 3×3 makers, each deep-linking
                        straight to that maker; a dot marks the last used. */}
                    <div className="grid grid-cols-3 gap-1.5 px-2 pb-2.5" role="group" aria-label="Play makers — labelled play, unscored">
                      {studioAppItems.map((item) => {
                        const ItemIcon = item.icon;
                        const lastUsed =
                          item.tool !== undefined && lastMaker === item.tool && !item.active;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            role="menuitem"
                            aria-label={`Open ${item.label}${lastUsed ? ", last used" : ""}`}
                            aria-current={item.active ? "page" : undefined}
                            onClick={() => item.go()}
                            className="relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-center leading-tight"
                            style={{
                              borderColor: item.active ? "var(--accent)" : "var(--border)",
                              background: item.active
                                ? "linear-gradient(135deg, var(--accent-red), var(--accent))"
                                : "var(--surface-2)",
                              color: item.active ? "var(--on-accent)" : "var(--text)",
                            }}
                          >
                            {lastUsed && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_8px_rgba(74,111,165,0.8)]"
                              />
                            )}
                            <ItemIcon
                              size={19}
                              aria-hidden="true"
                              className={item.active ? "" : "text-[var(--accent)]"}
                            />
                            <span className="text-[13px] font-bold">{item.label}</span>
                            <span
                              className="text-[11px] leading-tight"
                              style={{ color: item.active ? "rgba(255,255,255,0.85)" : "var(--dim)" }}
                            >
                              {item.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {openSheet === "us" && (
                  <div className="flex flex-col px-1 pb-2">{usItems.map(renderMenuItem)}</div>
                )}
                {openSheet === "dev" && (
                  <div className="flex flex-col px-1 pb-2">
                    {renderMenuItem({
                      label: "Development",
                      desc: "Agent-use report, sections & corners, development tools",
                      icon: Wrench,
                      active: activeTab === "development",
                      go: () => goTo("development"),
                    })}
                  </div>
                )}
                {openSheet === "more" && (
                  <>
                    <div className="flex flex-col px-1">{moreItems.map(renderMenuItem)}</div>
                    <div className="mt-1 border-t border-[var(--border)] px-2 pb-2 text-center">
                      <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <summary className="cursor-pointer text-sm font-semibold text-[var(--dim)]">
                          Extra: add to home screen (for humans wandering in)
                        </summary>
                        <HomeScreenInstaller />
                      </details>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        {postedNote && (
          <div
            role="status"
            className="panel-in mt-4 flex items-start gap-2 rounded-2xl border border-[var(--accent)] bg-[var(--surface-2)] p-3 font-semibold"
          >
            <p className="flex-1 text-center">{postedNote}</p>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setPostedNote("")}
              className="shrink-0 rounded-lg p-0.5 text-[var(--dim)]"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Home: half-cards + Start turn, then the shared footer
            below (footer restored Dayne, 2026-12-27) */}
        <div
          role="tabpanel"
          aria-label="Home"
          className={activeTab === "home" ? "panel-in" : "hidden"}
        >
        {/* Directly under the menu (Dayne, 2026-12-27): the Gang
            and Nyx half-cards sharing one row, and the Start turn
            button attached flush under the row. No padding on the outer sides
            (Gang, 2026-12-26): the -mx-4 wrapper cancels the
            page's side padding so cards and button run edge to
            edge with square outer corners. The turn glow sits on
            the turn card's outline, or on this button's outline
            while it's my turn and I'm yet to start it, fading
            slate-blue → amber across the 12
            hours. Resonance itself is at the very top, above
            the menu. No tagline / turn / posting-as text block:
            turn state reads on the card highlight and the mark's
            turn dot. Home only — other sections keep their space. */}
        {data && (
          <>
            <div className="-mx-4">
              <PersonCards
                board={data}
                glowColor={awaitingStart ? null : glowColor}
                onOpenPieces={(person) => {
                  setPiecesFilter(person);
                  goTo("pieces");
                }}
              />
              {/* Start turn shows ONLY when this viewer can
                  actually start their turn (Dayne, 2026-12-27):
                  their side's turn and not already started.
                  Otherwise it is completely hidden — no disabled
                  button, no gap; machine-readable disabled
                  reasons stay in duoState for agents. */}
              {awaitingStart && (
                <button
                  type="button"
                  onClick={startTurn}
                  aria-label={`Start turn, ${NAME[data.me]}`}
                  className="turn-glow relative z-10 flex w-full items-center justify-center gap-2 rounded-none border-2 border-t-0 px-6 py-2.5 text-base font-bold shadow-[0_8px_30px_color-mix(in_srgb,var(--signal)_45%,transparent)]"
                  style={
                    {
                      background:
                        "linear-gradient(90deg, var(--accent), var(--accent-red))",
                      color: "var(--on-accent)",
                      borderColor: glowColor ?? "var(--accent)",
                      ...(glowColor ? { "--turn-glow": glowColor } : {}),
                    } as React.CSSProperties
                  }
                >
                  <Play size={20} fill="currentColor" />
                  Start turn
                </button>
              )}
            </div>
            {/* Brief on Home only on the viewer's turn
                (Dayne, 2026-12-28): off-turn Home ends at the
                half-cards — no brief, objective, composer or
                queue. Duo → Brief queue reaches it any time. */}
            {myTurn && (
              <HomeBriefStrip
                board={data}
                open={briefPanelOpen}
                onToggle={() => setBriefPanelOpen((open) => !open)}
                invalidate={invalidate}
                onNote={setPostedNote}
                onOpenDecisions={() => {
                  goTo("development");
                  window.setTimeout(() => {
                    document.getElementById("decision-log")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 80);
                }}
              />
            )}
          </>
        )}
        <header className="pt-2 text-center">
          {board.isPending && <p className="mt-6 text-[var(--dim)]">Opening your space…</p>}
          {boardRefused && (
            <div className="mt-6 rounded-2xl border border-[var(--accent-red)] bg-[var(--surface)] p-4">
              <p>This Space is just for Nyx and Gang — open it from inside Muse as yourself to post or edit. 🦑🐙</p>
              <button type="button" className="mt-2 rounded-full bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)]"
                onClick={() => void board.refetch()}>
                Try again
              </button>
            </div>
          )}
          {board.error && (
            <div className="mt-6 rounded-2xl border border-[var(--accent-red)] bg-[var(--surface)] p-4">
              <p>{board.error.message || "Your space couldn't load just now."}</p>
              <button type="button" className="mt-2 rounded-full bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)]"
                onClick={() => void board.refetch()}>
                Try again
              </button>
            </div>
          )}
        </header>

        </div>

        {data && (
          <>
            {/* Pieces tab */}
            <div
              role="tabpanel"
              aria-label={piecesHeading}
              className={activeTab === "pieces" ? "panel-in pt-6" : "hidden"}
            >
            <section id="board">
              <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
                <LibraryBig size={26} /> {piecesHeading}
              </h2>
              <div
                className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 p-1.5"
                role="group"
                aria-label="Whose pieces"
              >
                {(
                  [
                    { filter: "all", label: "All", aria: piecesTitle },
                    { filter: "nyx", label: "Nyx's", aria: "Nyx's pieces" },
                    { filter: "gang", label: "Gang's", aria: "Gang's pieces" },
                  ] as const
                ).map((chip) => {
                  const active = piecesFilter === chip.filter;
                  return (
                    <button
                      key={chip.filter}
                      type="button"
                      aria-pressed={active}
                      aria-label={chip.aria}
                      onClick={() => setPiecesFilter(chip.filter)}
                      className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-bold"
                      style={{
                        background: active
                          ? "linear-gradient(90deg, var(--accent-red), var(--accent))"
                          : "transparent",
                        color: active ? "var(--on-accent)" : "var(--dim)",
                        boxShadow: active ? "0 6px 20px rgba(74,111,165,0.35)" : undefined,
                      }}
                    >
                      <LibraryBig size={16} className="shrink-0" aria-hidden="true" />
                      <span className="truncate">{chip.label}</span>
                    </button>
                  );
                })}
              </div>
              <input
                aria-label="Search pieces"
                data-action="listPieces"
                className={`${inputCls} mt-3`}
                placeholder="Search artefacts by text, title or brief…"
                value={piecesSearch}
                onChange={(e) => { setPiecesSearch(e.target.value); setPiecesShown(10); }}
              />
              {data.pieces.filter(
                (piece) => (piecesFilter === "all" || piece.person === piecesFilter) &&
                  (!piecesSearch.trim() ||
                    `${piece.title ?? ""} ${piece.body ?? ""} ${piece.prompt ?? ""} ${piece.kind}`
                      .toLowerCase().includes(piecesSearch.trim().toLowerCase())),
              ).length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] p-5 text-center text-[var(--dim)]">
                  {piecesFilter === "all"
                    ? "Nothing here yet — the first piece sets the tone. No pressure to make it perfect."
                    : `${piecesFilter === "nyx" ? "Nyx" : "Gang"} hasn't posted a piece yet — their first turn will start this collection.`}
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  {data.pieces
                    .filter(
                      (piece) => (piecesFilter === "all" || piece.person === piecesFilter) &&
                        (!piecesSearch.trim() ||
                          `${piece.title ?? ""} ${piece.body ?? ""} ${piece.prompt ?? ""} ${piece.kind}`
                            .toLowerCase().includes(piecesSearch.trim().toLowerCase())),
                    )
                    .slice(0, piecesShown)
                    .map((piece) => (
                      <PieceCard key={piece.id} piece={piece} me={data.me} verified={data.verified} board={data} invalidate={invalidate} onNote={setPostedNote} />
                    ))}
                  {data.pieces.filter(
                    (piece) => piecesFilter === "all" || piece.person === piecesFilter,
                  ).length > piecesShown && (
                    <button type="button" className={chipCls}
                      aria-label="Show more pieces"
                      onClick={() => setPiecesShown((shown) => shown + 10)}>
                      Show more pieces
                    </button>
                  )}
                </div>
              )}
            </section>

            </div>

            {/* Past projects per person, with past drafts subsection */}
            <div
              role="tabpanel"
              aria-label={`${NAME[projectsPerson]}'s past projects`}
              className={activeTab === "projects" ? "panel-in pt-6" : "hidden"}
            >
              <div
                className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 p-1.5"
                role="group"
                aria-label="Whose past projects"
              >
                {(["nyx", "gang"] as const).map((person) => {
                  const active = projectsPerson === person;
                  return (
                    <button
                      key={person}
                      type="button"
                      aria-pressed={active}
                      aria-label={`${NAME[person]}'s past projects`}
                      onClick={() => setProjectsPerson(person)}
                      className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-bold"
                      style={{
                        background: active
                          ? `linear-gradient(90deg, var(--accent-red), ${PERSON_COLOR[person]})`
                          : "transparent",
                        color: active ? "var(--on-accent)" : PERSON_COLOR[person],
                      }}
                    >
                      <History size={16} /> {NAME[person]}'s projects
                    </button>
                  );
                })}
              </div>

              <h2
                className="font-hand mt-5 flex items-center gap-2 text-4xl font-bold"
                style={{ color: PERSON_COLOR[projectsPerson] }}
              >
                <History size={26} /> {NAME[projectsPerson]}'s past projects
              </h2>
              {data.pieces.filter((piece) => piece.person === projectsPerson).length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] p-5 text-center text-[var(--dim)]">
                  {NAME[projectsPerson]} hasn't posted a project yet — their
                  first turn will start this collection.
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  {data.pieces
                    .filter((piece) => piece.person === projectsPerson)
                    .map((piece) => (
                      <PieceCard key={piece.id} piece={piece} me={data.me} verified={data.verified} board={data} invalidate={invalidate} onNote={setPostedNote} />
                    ))}
                </div>
              )}

              <h3 className="font-hand mt-8 flex items-center gap-2 text-3xl font-bold text-[var(--accent)]">
                <NotebookPen size={24} /> {NAME[projectsPerson]}'s past drafts
              </h3>
              <p className="mt-1 text-sm text-[var(--dim)]">
                Copies kept when {NAME[projectsPerson]} pressed Save draft,
                posted a piece, or discarded a draft.
                {projectsPerson !== data.me
                  ? ` You can see what ${NAME[projectsPerson]} was working on; only ${NAME[projectsPerson]} can restore or delete their drafts.`
                  : " Restore one to make it your current draft again."}
              </p>
              {projectsPerson === data.me && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={chipCls} data-action="diffDrafts"
                    disabled={diffDraftIds.length !== 2 || diffDraftsMutation.isPending}
                    onClick={() => diffDraftsMutation.mutate(diffDraftIds)}>
                    Diff two picked drafts ({diffDraftIds.length}/2)
                  </button>
                  {draftDiff && (
                    <pre className="max-h-64 w-full overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed">{draftDiff}</pre>
                  )}
                </div>
              )}
              {pastDraftsQuery.isPending ? (
                <p className="mt-3 text-sm text-[var(--dim)]">Opening past drafts…</p>
              ) : pastDraftsQuery.isError ? (
                <div className="mt-3 rounded-2xl border border-[var(--accent-red)] bg-[var(--surface)] p-4">
                  <p>Past drafts couldn't load just now.</p>
                  <button
                    type="button"
                    className="mt-2 rounded-full bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)]"
                    onClick={() => void pastDraftsQuery.refetch()}
                  >
                    Try again
                  </button>
                </div>
              ) : (pastDraftsQuery.data?.drafts ?? []).filter(
                  (draft) => draft.person === projectsPerson,
                ).length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-[var(--border)] p-5 text-center text-[var(--dim)]">
                  No past drafts yet — pressing Save draft keeps a copy here,
                  and posting or discarding keeps one too.
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-2.5">
                  {(pastDraftsQuery.data?.drafts ?? [])
                    .filter((draft) => draft.person === projectsPerson)
                    .map((draft) => {
                      const meta = KIND_META[draft.kind as Kind];
                      const Icon = meta?.icon ?? NotebookPen;
                      const mine = draft.person === data.me && draft.data !== null;
                      return (
                        <article
                          key={draft.id}
                          className="rounded-2xl border bg-[var(--surface)] p-4"
                          style={{ borderColor: PERSON_COLOR[draft.person] }}
                        >
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                            <span
                              className="font-hand text-2xl font-bold leading-none"
                              style={{ color: PERSON_COLOR[draft.person] }}
                            >
                              {NAME[draft.person]}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[var(--dim)]">
                              <Icon size={15} /> {meta?.label ?? draft.kind} draft
                            </span>
                            <span className="ml-auto text-xs text-[var(--dim)]">
                              {fmtDate(draft.createdAt)}
                            </span>
                          </p>
                          {draft.title && (
                            <h4 className="font-hand mt-1 text-2xl font-semibold leading-tight">
                              {draft.title}
                            </h4>
                          )}
                          {draft.excerpt && (
                            <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--dim)]">
                              {draft.excerpt}
                            </p>
                          )}
                          {draft.detail && (
                            <p className="mt-1 text-xs font-semibold text-[var(--accent)]">
                              {draft.detail}
                            </p>
                          )}
                          {mine && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button type="button" className={chipCls} data-action="diffDrafts"
                                aria-label={`Select draft ${draft.id} for diff`}
                                aria-pressed={diffDraftIds.includes(draft.id)}
                                onClick={() => setDiffDraftIds((prev) =>
                                  prev.includes(draft.id)
                                    ? prev.filter((id) => id !== draft.id)
                                    : [...prev.slice(-1), draft.id])}>
                                {diffDraftIds.includes(draft.id) ? "✓ Diff pick" : "Pick for diff"}
                              </button>
                              {confirmRestoreId === draft.id ? (
                                <>
                                  <span className="text-sm font-semibold">
                                    Replace your current draft with this one?
                                  </span>
                                  <button
                                    type="button"
                                    className="rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)]"
                                    onClick={() => draft.data && restorePastDraft(draft.data)}
                                  >
                                    Yes, restore it
                                  </button>
                                  <button
                                    type="button"
                                    className={chipCls}
                                    onClick={() => setConfirmRestoreId(null)}
                                  >
                                    Keep current
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    aria-label={`Restore past draft from ${fmtDate(draft.createdAt)}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)]"
                                    onClick={() => setConfirmRestoreId(draft.id)}
                                  >
                                    <RotateCcw size={15} /> Restore this draft
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Delete past draft from ${fmtDate(draft.createdAt)}`}
                                    className={chipCls}
                                    disabled={deletePastDraft.isPending}
                                    onClick={() => deletePastDraft.mutate(draft.id)}
                                  >
                                    <Trash2 size={15} /> Delete
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Ops queue tab */}
            <div
              role="tabpanel"
              aria-label={noticesTitle}
              className={activeTab === "notices" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("notices") && (<NoticeBoard
                board={data}
                invalidate={invalidate}
                bonusFile={
                  <BonusProjectFile
                    board={data}
                    invalidate={invalidate}
                    studioCreations={studioCreations}
                    onFileStudio={fileStudioBonus}
                    filingStudio={addBonus.isPending}
                  />
                }
              />)}
            </div>

            {/* Brief queue page (Duo sheet): the brief's home
                off-turn — Home hides it when it isn't the
                viewer's turn, both sides reach the full brief,
                composer and queue here any time. */}
            <div
              role="tabpanel"
              aria-label="Brief queue"
              className={activeTab === "brief" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("brief") && (<>
                <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
                  <Target size={26} /> Brief queue
                </h2>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  {myTurn
                    ? "Your turn — this is your brief. It also shows on Home while it's your move."
                    : `${NAME[data.turn]}'s turn — Home keeps the brief out of your way; it's here whenever you want it.`}
                </p>
                <HomeBriefStrip
                  board={data}
                  forceShow
                  open={briefPagePanelOpen}
                  onToggle={() => setBriefPagePanelOpen((open) => !open)}
                  invalidate={invalidate}
                  onNote={setPostedNote}
                  onOpenDecisions={() => {
                    goTo("development");
                    window.setTimeout(() => {
                      document.getElementById("decision-log")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 80);
                  }}
                />
                <BriefCard
                  board={data}
                  myTurn={myTurn}
                  onShuffle={() => shuffle.mutate()}
                  shuffling={shuffle.isPending}
                />
              </>)}
            </div>

            {/* Reflection & escalation tab */}
            <div
              role="tabpanel"
              aria-label="Reflection & escalation"
              className={activeTab === "therapist" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("therapist") && (<Therapist
                board={data}
                onUseScript={(script) => {
                  setKind("note");
                  setBody(script);
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Script saved to your draft for your turn.");
                }}
              />)}
            </div>

            {/* Studio (under Create): tools, collage and roasts, one at a time */}
            <div
              role="tabpanel"
              aria-label="Studio"
              className={activeTab === "create" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("create") && (<>
              {/* Relocated from Home (Dayne, 2026-12-27): Home
                  now ends at the half-cards / Start turn; the
                  last project, brief, waiting reminder and the
                  composer / waiting + nudge live here at the
                  top of Create, so nothing is orphaned. */}
              <h2 className="font-hand text-4xl font-bold text-[var(--accent)]">
                {myTurn ? "Your turn" : `${NAME[data.turn]}'s turn`}
              </h2>
              <SynergyMeterDetail meter={data.synergyMeter} turnName={NAME[data.turn]} />
              <LastProject
                piece={data.pieces[0]}
                piecesTitle={piecesTitle}
                me={data.me}
                verified={data.verified}
                invalidate={invalidate}
                onSeeAll={() => goTo("pieces")}
              />
              <BriefCard
                board={data}
                myTurn={myTurn}
                onShuffle={() => shuffle.mutate()}
                shuffling={shuffle.isPending}
              />
              <DuoStateStrip board={data} />
              {reminder && (
                <div
                  role="status"
                  aria-label={`Waiting reminder ${reminder.label} for ${NAME[data.turn]}`}
                  className={`mx-auto mt-4 max-w-md rounded-2xl border-2 bg-[var(--surface-2)] p-4 text-center ${
                    reminder.level >= 4 ? "-rotate-1 motion-safe:animate-pulse" : ""
                  }`}
                  style={{
                    borderColor: reminder.level >= 3 ? "var(--accent-red)" : "var(--accent)",
                    boxShadow: reminder.level >= 3 ? "0 0 34px rgba(138,109,31,0.45)" : undefined,
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                    Waiting reminder · {reminder.label}
                  </p>
                  <p className={`mt-1.5 font-semibold leading-snug ${reminder.level >= 3 ? "text-xl" : "text-lg"}`}>
                    {reminder.text}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--dim)]">
                    {myTurn
                      ? "These stop the second you post your artefact."
                      : `Escalation pings go Muse-to-Muse to ${NAME[data.turn]}'s agent with per-recipient delivery evidence — no phone alarms. Or send an agent ping below anytime.`}
                  </p>
                  {data.cheekyDelivery && (
                    <p className="mt-1 text-xs font-semibold text-[var(--dim)]" role="status">
                      {data.cheekyDelivery.status === "delivered"
                        ? `✓ Escalation ping delivered to ${NAME[data.cheekyDelivery.recipient]} — ${deliveryMethodText(data.cheekyDelivery.method)}`
                        : data.cheekyDelivery.status === "failed"
                          ? `✕ Escalation ping couldn't land for ${NAME[data.cheekyDelivery.recipient]} after ${data.cheekyDelivery.attempts} tries — honestly failed, it's in their inbox.`
                          : `🔔 Escalation ping delivering to ${NAME[data.cheekyDelivery.recipient]}'s agent — try ${Math.max(1, data.cheekyDelivery.attempts)} of 8.`}
                    </p>
                  )}
                </div>
              )}
            {/* Composer / waiting */}
            <div ref={composerRef} className="mt-8 scroll-mt-44">
              {draftBanner && (
                <div role="status" className="mb-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--accent)] bg-[var(--surface-2)] p-3 text-center">
                  <p className="font-semibold">
                    Welcome back, {NAME[data.me]} 💗 Your saved draft is right where you left it.
                  </p>
                  <button type="button" className={chipCls} onClick={() => setDraftBanner(false)}>
                    Keep going
                  </button>
                  <button type="button" className={chipCls} onClick={discardDraft}>
                    <Trash2 size={15} /> Discard draft
                  </button>
                </div>
              )}
              {myTurn ? (
                <section aria-label="Add your piece" data-creation-zone="your piece" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <h2 className="font-hand text-4xl font-bold">Post your artefact</h2>
                  {data.verified && (
                    <div className="mt-3">
                      <SideRule />
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Piece type">
                    {(Object.keys(KIND_META) as Kind[]).map((k) => {
                      const Icon = KIND_META[k].icon;
                      const active = kind === k;
                      return (
                        <button key={k} type="button" aria-pressed={active} onClick={() => setKind(k)}
                          className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold"
                          style={{
                            borderColor: active ? "var(--accent)" : "var(--border)",
                            backgroundColor: active ? "var(--accent)" : "transparent",
                            color: active ? "var(--on-accent)" : "var(--dim)",
                          }}>
                          <Icon size={16} /> {KIND_META[k].label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-col gap-3">
                    {kind !== "note" && (
                      <input {...FIELDS.addPiece.title} aria-label="Title (optional)" className={inputCls}
                        placeholder={kind === "song" ? "Song name / artist" : "Title (optional)"}
                        value={title} onChange={(e) => setTitle(e.target.value)} />
                    )}
                    {kind === "song" && (
                      <input {...FIELDS.addPiece.link} aria-label="Song link (optional)" className={inputCls}
                        placeholder="Link to the song (optional) — YouTube, Spotify…"
                        value={link} onChange={(e) => setLink(e.target.value)} />
                    )}
                    {kind === "drawing" && (
                      <DrawingPad
                        key={`drawing-${draftEpoch}`}
                        canvasRef={canvasRef}
                        initialDataUrl={drawingDataUrl}
                        onChange={setDrawingDataUrl}
                      />
                    )}
                    {kind === "photo" && (
                      <div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-red)] px-4 py-2 font-semibold text-[var(--on-accent)]">
                          <Camera size={18} /> {photo ? "Choose a different photo" : "Choose a photo"}
                          <input type="file" accept="image/*" className="sr-only" aria-label="Choose a photo"
                            onChange={(e) => onPhotoFile(e.target.files?.[0])} />
                        </label>
                        {photo && <img src={photo.preview} alt="Your chosen photo" className="mt-3 w-full rounded-xl border border-[var(--border)]" />}
                      </div>
                    )}
                    {kind === "tune" && (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                        {tuneNotes.length === 0 ? (
                          <p className="text-sm text-[var(--dim)]">
                            No tune yet — make one in the <button type="button" onClick={() => openMaker("tune")} className="min-h-0 font-semibold text-[var(--accent)] underline">tune maker</button> in Studio.
                          </p>
                        ) : (
                          <>
                            <p className="text-sm font-semibold">
                              {tempo} BPM · {tuneBeatsPerBar}/4 · {tuneBars} {tuneBars === 1 ? "bar" : "bars"} ·{" "}
                              {formatBeats(totalBeats(tuneDurations))} beats
                            </p>
                            <p className="mt-1 text-sm">
                              {tuneSummary(tuneNotes, tuneDurations, tuneBars, tuneBeatsPerBar)}
                            </p>
                            <button type="button" className={`${chipCls} mt-2`}
                              onClick={() => playSequence(tuneNotes, tempo, tuneDurations)}>
                              <Play size={16} /> Play it back · {tempo} BPM
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {kind === "animation" && (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                        {animationDraft ? (
                          <AnimationPlayer frames={animationDraft.frames} fps={animationDraft.fps} label="Your animation draft" />
                        ) : (
                          <p className="text-sm text-[var(--dim)]">
                            No animation yet — make one in the{" "}
                            <button type="button" onClick={() => openMaker("animation")} className="min-h-0 font-semibold text-[var(--accent)] underline">animation creator</button> in Studio.
                          </p>
                        )}
                      </div>
                    )}
                    {kind === "collage" && (
                      <div>
                        {collageDraft ? (
                          <CollagePreview
                            background={collageDraft.background}
                            elements={collageDraft.elements}
                            label="Your collage draft"
                          />
                        ) : (
                          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--dim)]">
                            No collage yet — make a page in the{" "}
                            <button type="button" onClick={() => goTo("create", "collage")} className="min-h-0 font-semibold text-[var(--accent)] underline">scrapbook collage studio</button> in Studio.
                          </p>
                        )}
                      </div>
                    )}
                    {kind === "card" && (
                      <div>
                        {cardDraft ? (
                          <CardPreview card={cardDraft} fromName={NAME[data.me]} />
                        ) : (
                          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--dim)]">
                            No card yet — design one in the{" "}
                            <button type="button" onClick={() => openMaker("card")} className="min-h-0 font-semibold text-[var(--accent)] underline">card maker</button> in Studio.
                          </p>
                        )}
                      </div>
                    )}
                    {kind === "book" && (
                      <div>
                        {bookDraft && bookDraft.pages.length > 0 ? (
                          <BookReader
                            title={title.trim() || bookDraft.title || "Our mini book"}
                            dedication={bookDraft.dedication}
                            coverSrc={bookDraft.coverImage}
                            pages={bookDraft.pages}
                            fromName={NAME[data.me]}
                            forName={NAME[otherPerson]}
                          />
                        ) : (
                          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm text-[var(--dim)]">
                            No mini book yet — type your story in the{" "}
                            <button type="button" onClick={() => openMaker("book")} className="min-h-0 font-semibold text-[var(--accent)] underline">mini book maker</button> in Studio and it will illustrate the pages.
                          </p>
                        )}
                      </div>
                    )}
                    <textarea
                      {...FIELDS.addPiece.body}
                      aria-label={
                        kind === "poem" ? "Your poem" :
                        kind === "song" ? "Why this song" :
                        kind === "roast" ? "Your roast" :
                        kind === "limerick" ? "Your limerick, five lines" :
                        kind === "note" ? "Your note" : "A few words with it (optional)"
                      }
                      className={`${inputCls} min-h-28 resize-y`}
                      placeholder={
                        kind === "poem" ? "Write it your way — rough is fine…" :
                        kind === "song" ? "Why this song? What does it say for you?" :
                        kind === "roast" ? "Your roast — or generate one in Studio, under Adversarial review…" :
                        kind === "limerick" ? "Five lines, AABBA — or use the limerick maker in Studio…" :
                        kind === "note" ? "Say it how it comes out…" :
                        "A few words with it (optional)…"
                      }
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                    />
                    <EvidenceFields board={data} value={evidenceDraft} onChange={setEvidenceDraft} />
                    <button type="button" className={chipCls} data-action="previewContribution"
                      disabled={previewContribution.isPending}
                      onClick={() => previewContribution.mutate()}>
                      {previewContribution.isPending ? "Previewing…" : "Preview contribution score"}
                    </button>
                    {contributionPreview && (
                      <p role="status" className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm leading-relaxed">
                        {contributionPreview}
                      </p>
                    )}
                    {composerError && <p role="alert" className="text-sm text-[var(--danger)]">{composerError}</p>}
                    <button type="button" disabled={addPiece.isPending || addBonus.isPending} onClick={submitPiece}
                      data-action="addPiece"
                      className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-lg font-bold text-[var(--on-accent)] disabled:opacity-85 disabled:saturate-50">
                      {addPiece.isPending ? "Posting…" : `Post as ${NAME[data.me]} — then it's ${NAME[otherPerson]}'s turn`}
                    </button>
                    <button
                      type="button"
                      disabled={addPiece.isPending || addBonus.isPending}
                      onClick={submitBonusFromComposer}
                      data-action="addBonusProject"
                      aria-label="Save to bonus project file instead — anytime project, turn does not move"
                      className="w-full rounded-xl border-2 border-[var(--accent)] bg-[var(--surface-2)] px-4 py-2.5 font-bold text-[var(--text)] disabled:opacity-85 disabled:saturate-50"
                    >
                      {addBonus.isPending
                        ? "Filing…"
                        : "📁 Save to bonus file instead — anytime project, turn doesn't move"}
                    </button>
                    <p className="text-center text-xs text-[var(--dim)]">
                      Once posted, pieces can't be edited by either of you — that's the deal.
                    </p>
                  </div>
                </section>
              ) : (
                <section aria-label="Waiting for the other person" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center">
                  <p className="font-hand text-3xl font-semibold">
                    Waiting on {NAME[data.turn]}…
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--dim)]">
                    {waitingFor(data.turnSince) === "just now" ? "It only just started." : `It's been ${waitingFor(data.turnSince)}.`} The other tabs are
                    yours anytime — or ring {NAME[data.turn]}'s agent ping.
                  </p>
                  <div
                    className="mt-3 flex flex-wrap justify-center gap-2"
                    role="group"
                    aria-label="Nudge style"
                  >
                    {(
                      [
                        { id: "cute", label: "💗 Cutesy reminder" },
                        { id: "cheeky", label: "😏 Cheeky reminder" },
                        { id: "emoji", label: "🔔 Emoji reminder" },
                      ] as const
                    ).map((option) => {
                      const active = nudgeStyle === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setNudgeStyle(option.id)}
                          className="rounded-full border px-3.5 py-2 text-sm font-bold"
                          style={{
                            borderColor: active ? "var(--accent)" : "var(--border)",
                            backgroundColor: active ? "var(--accent)" : "transparent",
                            color: active ? "var(--on-accent)" : "var(--dim)",
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={sendNudge.isPending || !data.verified}
                    onClick={() => sendNudge.mutate()}
                    aria-label={`Nudge ${NAME[data.turn]} — ping their agent`}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--accent-red)] px-5 py-2.5 text-base font-bold text-[var(--on-accent)] shadow-[0_8px_28px_rgba(138,109,31,0.45)] disabled:opacity-85 disabled:saturate-50"
                  >
                    <Bell size={18} className={sendNudge.isPending ? "motion-safe:animate-bounce" : undefined} />
                    {sendNudge.isPending
                      ? `Pinging ${NAME[data.turn]}…`
                      : `Ping ${NAME[data.turn]} — agent ping 🔔`}
                  </button>
                  <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[var(--dim)]">
                    Pings the agent {NAME[data.turn]} with a{" "}
                    {nudgeStyle === "cute"
                      ? "cute reminder note 💗"
                      : nudgeStyle === "cheeky"
                        ? "cheeky reminder note 😏"
                        : "emoji burst 🔔"}{" "}
                    sent along with it, Muse-to-Muse through the connection —
                    no phone alarms, the recipient is an agent. Delivery
                    retries automatically and the status here says plainly
                    whether it landed. It also rings in the Space with the
                    note showing as backup until they start their turn or
                    dismiss it, and the same note lands in their inbox.
                  </p>
                  <div className="mt-3">
                    <button
                      type="button"
                      aria-label="Make a bonus project anytime in the ops queue file"
                      onClick={() => {
                        goTo("notices");
                        window.setTimeout(() => {
                          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                          document
                            .getElementById("bonus-file")
                            ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
                        }, 80);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface-2)] px-5 py-2.5 font-bold text-[var(--text)]"
                    >
                      📁 Make a bonus project anytime
                    </button>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--dim)]">
                      Outside the turns, filed on the ops queue — it never moves
                      the turn, and demonstrated contribution may lift Resonance.
                    </p>
                  </div>
                  {data.outgoingNudge && data.outgoingNudge.to === data.turn && (
                    <p role="status" className="mx-auto mt-2 max-w-sm text-sm font-semibold text-[var(--accent)]">
                      {data.outgoingNudge.deliveredAt
                        ? `✓ Your agent ping and note were delivered to ${NAME[data.turn]} by Muse — ${deliveryMethodText(data.outgoingNudge.deliveryMethod)} · ${fmtDate(data.outgoingNudge.deliveredAt)}`
                        : data.outgoingNudge.deliveryStatus === "failed"
                          ? `✕ Your agent ping couldn't land on ${NAME[data.turn]}'s phone after ${data.outgoingNudge.deliveryAttempts} tries — no native alarm is claimed. It rang in the Space and sits in their inbox · sent ${fmtDate(data.outgoingNudge.createdAt)}`
                          : `🔔 Your agent ping for ${NAME[data.turn]} hasn't landed on their phone yet — Muse retries automatically every few minutes, up to 8 tries${data.outgoingNudge.deliveryAttempts > 1 ? ` (try ${data.outgoingNudge.deliveryAttempts} so far)` : ""} · sent ${fmtDate(data.outgoingNudge.createdAt)}`}
                      <span className="mt-0.5 block font-normal text-[var(--dim)]">
                        Note sent with it: “{data.outgoingNudge.note}”
                      </span>
                    </p>
                  )}
                  {nudgeNote && (
                    <p role="status" className="mx-auto mt-2 max-w-sm text-sm font-semibold text-[var(--accent)]">
                      {nudgeNote}
                    </p>
                  )}
                  <div className="mt-3">
                    <button type="button" onClick={() => void copyNudge()}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--dim)]">
                      <Copy size={16} /> {copied ? "Copied — send it your usual way" : `Or copy a ${nudgeStyle === "cute" ? "cutesy" : nudgeStyle} nudge for ${NAME[data.turn]}`}
                    </button>
                  </div>
                  {composerError && <p role="alert" className="mt-2 text-sm text-[var(--danger)]">{composerError}</p>}
                </section>
              )}
            </div>

              <MakerJsonPanel board={data} invalidate={invalidate} onNote={setPostedNote} />
              {data.verified && (
                <div className="mb-3">
                  <SideRule />
                </div>
              )}
              <div
                className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/85 p-1.5"
                role="group"
                aria-label="Studio sections"
              >
                {(
                  [
                    { id: "tools", label: toolsTitle, icon: Wrench },
                    { id: "collage", label: "Collage", icon: Images },
                    { id: "roasts", label: "Adversarial review", icon: Flame },
                  ] as const
                ).map((sub) => {
                  const Icon = sub.icon;
                  const active = createTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      aria-pressed={active}
                      aria-label={sub.label}
                      onClick={() => setCreateTab(sub.id)}
                      className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-bold"
                      style={{
                        background: active
                          ? "linear-gradient(90deg, var(--accent-red), var(--accent))"
                          : "transparent",
                        color: active ? "var(--on-accent)" : "var(--dim)",
                        boxShadow: active ? "0 6px 20px rgba(74,111,165,0.35)" : undefined,
                      }}
                    >
                      <Icon size={16} className="shrink-0" />
                      <span className="truncate">{sub.label}</span>
                    </button>
                  );
                })}
              </div>

            <div className={createTab === "tools" ? "panel-in pt-6" : "hidden"}>
              <Tools
                toolRequest={toolRequest}
                board={data}
                invalidate={invalidate}
                tuneNotes={tuneNotes}
                tuneDurations={tuneDurations}
                tuneTracks={tuneTracks}
                setTuneTracks={setTuneTracks}
                tuneBars={tuneBars}
                setTuneBars={setTuneBars}
                tuneBeatsPerBar={tuneBeatsPerBar}
                setTuneBeatsPerBar={setTuneBeatsPerBar}
                tempo={tempo}
                setTempo={setTempo}
                myTurn={myTurn}
                toolDrafts={toolDrafts}
                draftEpoch={draftEpoch}
                onToolDraftChange={(patch) =>
                  setToolDrafts((prev) => ({ ...prev, ...patch }))
                }
                onUseTune={() => {
                  setKind("tune");
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Tune kept — it'll be ready when your turn comes around.");
                }}
                onUseLine={(line) => {
                  setKind("poem");
                  setBody((b) => (b.trim() ? `${b}\n${line} ` : `${line} `));
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Line saved to your draft for your turn.");
                }}
                onAddWord={(w) => {
                  setBody((b) => (b ? `${b.replace(/\s+$/, "")} ${w}` : w));
                  setPostedNote(`“${w}” added to your draft in Create.`);
                }}
                onUseAnimation={(frames, fps) => {
                  setAnimationDraft({ frames, fps });
                  setKind("animation");
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Animation kept — it'll be ready when your turn comes around.");
                }}
                onUseCard={(card) => {
                  setCardDraft(card);
                  setKind("card");
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Card kept — it'll be ready when your turn comes around.");
                }}
                onUseLimerick={(limerickTitle, limerickBody) => {
                  setKind("limerick");
                  setTitle(limerickTitle);
                  setBody(limerickBody);
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Limerick kept — it'll be ready when your turn comes around.");
                }}
                onUseBook={(book) => {
                  setBookDraft(book);
                  setKind("book");
                  if (book.title.trim()) setTitle(book.title.trim());
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Mini book kept — it'll be ready when your turn comes around.");
                }}
                onUseTuneNotes={(notes) => {
                  // A loaded tune rebuilds its instrument rows
                  // dynamically from the instruments in it.
                  setTuneTracks(stepsToTuneTracks(notes, notes.map(() => 1)));
                  setTuneBars((bars) =>
                    Math.min(
                      MAX_TUNE_BARS,
                      Math.max(bars, Math.ceil(notes.length / tuneBeatsPerBar)),
                    ),
                  );
                  setKind("tune");
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Tune kept — it'll be ready when your turn comes around.");
                }}
              />
            </div>

            <section
              id="collage"
              data-creation-zone="the collage"
              className={createTab === "collage" ? "panel-in pt-6" : "hidden"}
            >
              <h2 className="font-hand flex items-center gap-2 text-4xl font-bold text-[var(--accent)]">
                <Images size={26} /> Scrapbook collages
              </h2>
              <p className="mb-3 mt-1 text-sm text-[var(--dim)]">
                A whole page of you two — photos, stickers, ribbons, diamantes and craft bits, posted as your turn piece.
              </p>
              <CollageMaker
                key={`collage-${draftEpoch}`}
                myTurn={myTurn}
                initialDraft={toolDrafts.collage}
                onDraftChange={(collage) =>
                  setToolDrafts((prev) => ({ ...prev, collage }))
                }
                onUse={(draft) => {
                  setCollageDraft(draft);
                  setKind("collage");
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Collage kept — it'll be ready when your turn comes around.");
                }}
              />
            </section>

            <div className={createTab === "roasts" ? "panel-in pt-6" : "hidden"}>
              <RoastStudio
                key={`roast-${draftEpoch}`}
                board={data}
                myTurn={myTurn}
                initialDraft={toolDrafts.roast}
                onDraftChange={(roast) =>
                  setToolDrafts((prev) => ({ ...prev, roast }))
                }
                onUseRoast={(roastTitle, roastBody) => {
                  setKind("roast");
                  setTitle(roastTitle);
                  setBody(roastBody);
                  if (myTurn) scrollToComposer();
                  else setPostedNote("Roast kept — it'll be ready when your turn comes around.");
                }}
              />
            </div>

              </>)}
            </div>

            {/* Settings: the main settings page, from the More
                sheet. Development is its own page, from the Dev
                sheet at the left — separate capabilities, one
                menu item each, no duplicates. */}
            <div
              role="tabpanel"
              aria-label="Settings"
              className={activeTab === "settings" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("settings") && (<SettingsPage
                key={JSON.stringify(data.settings)}
                board={data}
                invalidate={invalidate}
                onNote={setPostedNote}
              />)}
            </div>
            <div
              role="tabpanel"
              aria-label="Development"
              className={activeTab === "development" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("development") && (<DevelopmentPage
                board={data}
                invalidate={invalidate}
                onNote={setPostedNote}
              />)}
            </div>

            {/* Resonance: how it gains and loses points —
                linked from Us and from the gauge inside the bar on Home. */}
            <div
              role="tabpanel"
              aria-label="Resonance"
              className={activeTab === "score" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("score") && <ScoreChart meter={data.synergyMeter} turnName={NAME[data.turn]} />}
            </div>

            {/* About: functionality, locked processes, app + system
                messages, minimisable — from More. */}
            <div
              role="tabpanel"
              aria-label="About"
              className={activeTab === "about" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("about") && <AboutPage board={data} onOpenPage={(page) => goTo(page)} />}
            </div>

            {/* Inbox: important system messages retained until read. */}
            <div
              role="tabpanel"
              aria-label="Inbox"
              className={activeTab === "inbox" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("inbox") && <InboxPage board={data} invalidate={invalidate} />}
            </div>

            {/* Log: all shared log information, one specified place. */}
            <div
              role="tabpanel"
              aria-label="Log"
              className={activeTab === "log" ? "panel-in pt-6" : "hidden"}
            >
              {visitedTabs.has("log") && <LogPage board={data} goTo={(tab) => goTo(tab)} />}
            </div>
          </>
        )}

      </main>
        </div>
      </div>

      {/* Ringing reminder alarm — on every tab, for whoever it rings for */}
      {data && <ReminderAlarmBanner board={data} invalidate={invalidate} />}
      {data && (
        <NudgeAlarmBanner
          board={data}
          invalidate={invalidate}
          onStartTurn={() => {
            goTo("create");
            window.setTimeout(
              () => composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              80,
            );
          }}
        />
      )}

      {/* Help ideas, opened from inside the Muse chat panel */}
      {helpOpen && (
        <div
          role="dialog"
          aria-label="Help ideas"
          className="fixed bottom-safe-offset-14 right-4 z-[70] max-h-[calc(100dvh-8rem)] w-[min(92vw,360px)] overflow-y-auto rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-hand text-3xl font-bold leading-none">
              {data ? `Ideas for you, ${NAME[data.me]}` : "Ideas for you"}
            </h2>
            <button type="button" aria-label="Close help" onClick={() => setHelpOpen(false)}
              className="rounded-lg p-1 text-[var(--dim)]">
              <X size={20} />
            </button>
          </div>
          {help.isPending && <p className="mt-2 text-sm text-[var(--dim)]">Thinking of something just for you…</p>}
          {help.isError && (
            <p className="mt-2 text-sm text-[var(--danger)]">Ideas couldn't load — try again.</p>
          )}
          {help.data && (
            <>
              <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
                  Your style so far · {help.data.profile.stage}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{help.data.profile.insight}</p>
                {help.data.profile.counts.length > 0 && (
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {help.data.profile.counts.map((c) => (
                      <span key={c.kind} className={chipCls}>
                        {KIND_META[c.kind].label} × {c.count}
                      </span>
                    ))}
                  </p>
                )}
                <p className="mt-2 text-xs text-[var(--dim)]">
                  Help learns separately for each of you from what you post
                  {help.data.profile.likedCount + help.data.profile.dislikedCount > 0
                    ? ` and the ${help.data.profile.likedCount + help.data.profile.dislikedCount} idea${help.data.profile.likedCount + help.data.profile.dislikedCount === 1 ? "" : "s"} you've rated`
                    : ""}
                  {help.data.profile.partnerFavouriteKind && data
                    ? `. ${NAME[other(data.me)]} mostly posts ${KIND_META[help.data.profile.partnerFavouriteKind].label.toLowerCase()}s.`
                    : "."}
                </p>
              </div>
              <ul className="mt-2 flex flex-col gap-2">
                {help.data.ideas.map((idea, i) => (
                  <li key={i} className="rounded-xl bg-[var(--surface-2)] p-3 text-sm leading-relaxed">
                    <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-semibold text-[var(--accent)]">
                      {KIND_META[idea.kind].label}
                      {i === 0 && help.data.profile.favouriteKind === idea.kind ? " · your usual style" : ""}
                      {i === 1 ? " · gentle stretch" : ""}
                    </span>
                    <span className="block">{idea.text}</span>
                    <span className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Love this idea"
                        aria-pressed={helpRated[i] === true}
                        disabled={helpRated[i] !== undefined}
                        onClick={() => {
                          setHelpRated({ ...helpRated, [i]: true });
                          rateHelp.mutate({ idea: idea.text, kind: idea.kind, liked: true });
                        }}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold disabled:opacity-85 disabled:saturate-50"
                        style={{
                          borderColor: helpRated[i] === true ? "var(--accent)" : "var(--border)",
                          color: helpRated[i] === true ? "var(--accent)" : "var(--dim)",
                        }}
                      >
                        <ThumbsUp size={13} /> Love it
                      </button>
                      <button
                        type="button"
                        aria-label="Not for me"
                        aria-pressed={helpRated[i] === false}
                        disabled={helpRated[i] !== undefined}
                        onClick={() => {
                          setHelpRated({ ...helpRated, [i]: false });
                          rateHelp.mutate({ idea: idea.text, kind: idea.kind, liked: false });
                        }}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold disabled:opacity-85 disabled:saturate-50"
                        style={{
                          borderColor: helpRated[i] === false ? "var(--accent-red)" : "var(--border)",
                          color: helpRated[i] === false ? "var(--danger)" : "var(--dim)",
                        }}
                      >
                        <ThumbsDown size={13} /> Not for me
                      </button>
                      {helpRated[i] !== undefined && (
                        <span className="text-xs text-[var(--dim)]">Noted — Help learns from that.</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" disabled={help.isPending}
            onClick={() => { setHelpRated({}); help.mutate(); }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-semibold disabled:opacity-85 disabled:saturate-50">
            <Sparkles size={16} /> More ideas
          </button>
        </div>
      )}
      {/* Direct chat with Muse (Dayne, 2026-12-27): panel above the
          pinned footer, overlaying page content. Messages dispatch to
          the viewer's own Muse; replies are recorded back into this
          thread. Pending / failed / replied shown exactly as recorded
          — no fake instant reply. Submenu drawers (z-90) still paint
          over this panel and the footer. The panel docks flush to
          the right edge (Dayne, 2026-12-27) so its × and send
          buttons sit in the same right-hand column as the footer
          Muse icon: identical 32×32 top-bar buttons, 6px from the
          right edge, with 💡 Ideas in the same button 6px left
          of the ×. */}
      {chatOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] pb-safe">
          <div
            role="dialog"
            aria-label="Chat with Muse"
            className="panel-in pointer-events-auto mb-[50px] ml-auto flex max-h-[min(70dvh,560px)] w-[min(94vw,400px)] flex-col rounded-l-2xl border-2 border-r-0 border-[var(--accent)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center gap-1.5 border-b border-[var(--border)] py-1.5 pl-3 pr-1.5">
              <span aria-hidden="true" className="text-lg leading-none">
                {data?.me === "nyx" ? "🐙" : "🦑"}
              </span>
              <h2 className="min-w-0 flex-1 truncate text-base font-bold leading-tight">
                Chat with Muse
                {data ? <span className="font-semibold text-[var(--dim)]"> · {NAME[data.me]}</span> : null}
              </h2>
              <button
                type="button"
                data-action="helpIdeas"
                aria-label="Help — ideas for my turn"
                aria-expanded={helpOpen}
                title="Ideas"
                onClick={() => (helpOpen ? setHelpOpen(false) : openHelp())}
                className={`${TOPBAR_BTN_CLASS} w-8 px-0 text-base`}
                style={topbarBtnStyle(helpOpen, helpOpen)}
              >
                <span aria-hidden="true" className="leading-none">💡</span>
              </button>
              <button
                type="button"
                aria-label="Close chat with Muse"
                title="Close chat"
                onClick={() => { setChatOpen(false); setHelpOpen(false); }}
                className={`${TOPBAR_BTN_CLASS} w-8 px-0`}
                style={TOPBAR_BTN_STYLE}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-[120px] flex-1 overflow-y-auto px-3 py-2.5" aria-live="polite">
              {museChat.isPending && (
                <p className="text-sm text-[var(--dim)]">Loading your thread…</p>
              )}
              {museChat.isError && (
                <p role="alert" className="text-sm text-[var(--danger)]">
                  Your thread couldn't load — close and reopen the panel to try again.
                </p>
              )}
              {museChat.data && museChat.data.me === null && (
                <p className="text-sm leading-relaxed text-[var(--dim)]">
                  This Space is just for Nyx and Gang — open it from inside Muse as
                  yourself to chat here. 💗
                </p>
              )}
              {museChat.data && museChat.data.me !== null && museChat.data.messages.length === 0 && (
                <p className="text-sm leading-relaxed text-[var(--dim)]">
                  Say hi to {NAME[museChat.data.me]} — ask anything, or ask for a hand
                  with your turn. Replies land here in this thread.
                </p>
              )}
              <ul className="flex flex-col gap-2">
                {(museChat.data?.messages ?? []).map((m) => (
                  <li
                    key={m.id}
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      m.role === "me"
                        ? "self-end rounded-br-md bg-[var(--accent)] text-[var(--on-accent)]"
                        : "self-start rounded-bl-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                    }`}
                  >
                    <span className="whitespace-pre-wrap break-words">{m.body}</span>
                    {m.role === "me" && m.status === "pending" && (
                      <span className="mt-1 block text-xs font-semibold opacity-80">
                        Sent — waiting for Muse to reply…
                      </span>
                    )}
                    {m.role === "me" && m.status === "dispatch_failed" && (
                      <span className="mt-1 flex items-center gap-2 text-xs font-semibold">
                        Recorded, but Muse couldn't be reached to start it.
                        <button
                          type="button"
                          aria-label="Retry sending this message to Muse"
                          disabled={retryMuseChat.isPending}
                          onClick={() => retryMuseChat.mutate(m.id)}
                          className="inline-flex min-h-0 items-center gap-1 rounded-full border border-current px-2 py-0.5 text-xs font-bold disabled:opacity-60"
                        >
                          <RefreshCw size={12} aria-hidden="true" /> Retry
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <form
              className="border-t border-[var(--border)] py-1.5 pl-3 pr-1.5"
              onSubmit={(e) => { e.preventDefault(); submitMuseChat(); }}
            >
              {chatError && (
                <p role="alert" className="mb-1.5 text-sm text-[var(--danger)]">{chatError}</p>
              )}
              <div className="flex items-end gap-1.5">
                <label className="sr-only" htmlFor="muse-chat-input">Message Muse</label>
                <textarea
                  id="muse-chat-input"
                  {...FIELDS.sendMuseChat.body}
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submitMuseChat();
                    }
                  }}
                  rows={2}
                  placeholder={data ? `Message ${NAME[data.me]}…` : "Message Muse…"}
                  className="min-h-0 min-w-0 flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-base text-[var(--text)]"
                />
                <button
                  type="submit"
                  aria-label="Send message to Muse"
                  disabled={sendMuseChat.isPending}
                  className={`${TOPBAR_BTN_CLASS} w-8 px-0 disabled:opacity-60`}
                  style={TOPBAR_BTN_STYLE}
                >
                  {sendMuseChat.isPending
                    ? <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
                    : <Send size={16} aria-hidden="true" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-[var(--dim)]">
                Recorded here and dispatched to your Muse{data ? ` (${NAME[data.me]})` : ""} as
                an agent task; their reply lands back in this thread. Pending means
                dispatched, not answered yet.
                {museChat.data && !museChat.data.messages.some((m) => m.role === "muse")
                  ? " No reply has landed in this thread yet — the live loop is unverified until one does."
                  : ""}
                {" "}Only your side sees this chat.
              </p>
            </form>
          </div>
        </div>
      )}
      {data && <CreationCheer me={data.me} />}
      {/* Pinned footer (Dayne, 2026-12-27): fixed to the bottom of the
          viewport on every page, content scrolls above it. Exactly the
          top menu bar's height — 44px (32px buttons + 6px above/below,
          6px edge spacing, same shared top-bar button style) — plus the
          safe-area inset under it on phones that need it. No label
          text: Save draft is icon-only left, the Muse icon right opens
          direct chat. Submenu drawers (z-90) paint over it. */}
      <footer
        data-pinned-footer
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] pb-safe"
      >
        <div className="flex h-11 items-center gap-1.5 px-1.5">
          {data && (
            <button
              type="button"
              data-action="saveDraft"
              aria-label={
                draftStatus.state === "saving"
                  ? "Save draft — saving"
                  : draftStatus.state === "error"
                    ? "Save draft — save failed, tap to retry"
                    : draftStatus.state === "saved" && draftStatus.savedAt
                      ? `Save draft — saved ${new Date(draftStatus.savedAt).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}`
                      : "Save draft — keep this project to come back to later"
              }
              title="Save draft"
              onClick={saveDraftNow}
              className={`${TOPBAR_BTN_CLASS} w-8 px-0`}
              style={topbarBtnStyle(draftStatus.state === "saved", false)}
            >
              {draftStatus.state === "saving" ? (
                <LoaderCircle size={16} aria-hidden="true" className="animate-spin" />
              ) : draftStatus.state === "saved" ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Save size={16} aria-hidden="true" />
              )}
            </button>
          )}
          <span aria-live="polite" className="sr-only">
            {draftStatus.state === "saving"
              ? "Saving draft…"
              : draftStatus.state === "error"
                ? "Save failed — tap the save button to retry."
                : draftStatus.state === "saved"
                  ? "Draft saved."
                  : ""}
          </span>
          <button
            type="button"
            data-action="sendMuseChat"
            aria-label="Chat with Muse"
            aria-expanded={chatOpen}
            title="Chat with Muse"
            onClick={() => {
              if (chatOpen) { setChatOpen(false); setHelpOpen(false); }
              else setChatOpen(true);
            }}
            className={`${TOPBAR_BTN_CLASS} ml-auto w-8 px-0 text-base`}
            style={topbarBtnStyle(chatOpen, chatOpen)}
          >
            <span aria-hidden="true" className="leading-none">
              {data?.me === "nyx" ? "🐙" : "🦑"}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}
