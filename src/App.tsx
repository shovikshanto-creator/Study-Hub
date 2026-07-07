/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  BookOpen,
  Atom,
  ChevronDown,
  ChevronRight,
  Maximize2,
  Trash2,
  Search,
  FileText,
  Clock,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Check,
  Volume2,
  VolumeX,
  FileUp,
  Image,
  ArrowRight,
  Sparkles,
  Award,
  HelpCircle,
  Monitor
} from "lucide-react";

import {
  Subject,
  ItemState,
  MetaState,
  AppState,
  FileAttachment,
  Achievement
} from "./types";

import BootScreen from "./components/BootScreen";
import LockScreen from "./components/LockScreen";
import CommandPalette from "./components/CommandPalette";
import KeyboardShortcutsModal from "./components/KeyboardShortcutsModal";
import ToastStack, { ToastItem } from "./components/AchievementToasts";
import FloatingAssets3D from "./components/FloatingAssets3D";
import { audioEngine } from "./components/AudioEngine";

const EXAM_DATE = "2026-08-01";
const STORAGE_KEY = "studyhub_state_v1";

const SUBJECTS: Subject[] = [
  {
    id: "physics",
    name: "Physics",
    icon: "⚛️",
    chapters: [
      { title: "Laws of Motion" },
      { title: "Work, Energy & Power" },
      { title: "Gravitation" },
      { title: "Thermodynamics" }
    ],
    personalNotes: [
      { title: "Formula sheet — mechanics" }
    ]
  },
  {
    id: "chemistry",
    name: "Chemistry",
    icon: "🧪",
    chapters: [
      { title: "Periodic Classification" },
      { title: "Chemical Bonding" },
      { title: "States of Matter" }
    ],
    personalNotes: []
  },
  {
    id: "math",
    name: "Mathematics",
    icon: "📐",
    chapters: [
      { title: "Trigonometric Functions" },
      { title: "Sequences & Series" },
      { title: "Straight Lines" },
      { title: "Conic Sections" },
      { title: "Probability" }
    ],
    personalNotes: [
      { title: "Doubt list — Ch. 4" },
      { title: "Shortcut tricks" }
    ]
  },
  {
    id: "biology",
    name: "Biology",
    icon: "🧬",
    chapters: [
      { title: "The Living World" },
      { title: "Cell — The Unit of Life" },
      { title: "Plant Physiology" }
    ],
    personalNotes: []
  },
  {
    id: "ict",
    name: "ICT",
    icon: "💻",
    chapters: [
      { title: "Introduction to ICT" },
      { title: "Computer Fundamentals" },
      { title: "Data Communication & Networking" },
      { title: "Web Design & HTML" },
      { title: "Programming Basics" }
    ],
    personalNotes: [
      { title: "Shortcut keys & syntax cheatsheet" }
    ]
  },
  {
    id: "english",
    name: "English",
    icon: "📖",
    chapters: [
      { title: "Prose — Unit 1" },
      { title: "Poetry — Unit 1" },
      { title: "Grammar & Writing" }
    ],
    personalNotes: []
  }
];

const ACHIEVEMENTS: Achievement[] = [
  { id: "streak_3", icon: "🔥", title: "3-day streak", description: "Keep studying for 3 consecutive days." },
  { id: "streak_7", icon: "🔥", title: "7-day streak", description: "Incredible persistence! 7 days of deep work." },
  { id: "first_chapter", icon: "✅", title: "First chapter reviewed", description: "Began reviewing and ticking off exam topics." },
  { id: "ten_chapters", icon: "📚", title: "10 chapters reviewed", description: "Double digits! 10 complete chapters logged." },
  { id: "first_subject_done", icon: "🏆", title: "First subject fully reviewed", description: "Cleared every single chapter of a subject." },
  { id: "first_upload", icon: "📎", title: "First file published", description: "Uploaded a learning resource or summary document." }
];

export default function App() {
  // --- Core Application States ---
  const [appState, setAppState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  });

  const [currentView, setCurrentView] = useState<"subjects" | "chapters" | "doc" | "stats">("subjects");
  const [currentSubjectId, setCurrentSubjectId] = useState<string | null>(null);
  const [currentKind, setCurrentKind] = useState<"chapters" | "personalNotes" | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  
  const [activeChapterTab, setActiveChapterTab] = useState<"chapters" | "notes">("chapters");
  const [isBooted, setIsBooted] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [soundOn, setSoundOn] = useState(() => {
    // Sync starting audio state
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed._meta?.soundOn !== false;
    } catch {
      return true;
    }
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [guideOpen, setGuideOpen] = useState(false);
  
  // Lightbox view for image/PDF attachments
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxFiles, setLightboxFiles] = useState<FileAttachment[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  
  // Custom confirm dialog for inline file deletions
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAnchor, setConfirmDeleteAnchor] = useState<HTMLElement | null>(null);

  // --- Pomodoro State ---
  const [focusTimeLeft, setFocusTimeLeft] = useState(25 * 60);
  const [focusPhase, setFocusPhase] = useState<"focus" | "break">("focus");
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusSessionsToday, setFocusSessionsToday] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeSubjectCardsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // Keyboard chord shortcuts tracker (e.g. G -> S)
  const gPressedRef = useRef<number>(0);

  // --- Utility Functions ---
  const saveState = useCallback((nextState: AppState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      // Over LocalStorage 5-10MB quota (frequent when stacking attachments)
      triggerToast("Storage quota reached — delete older files to free space", "danger");
    }
  }, []);

  const getMeta = useCallback((): MetaState => {
    if (!appState._meta) {
      return {
        activeDays: [],
        dailyTarget: null,
        dailyTargetSnapshotDay: null,
        dailyTargetSnapshotCount: null,
        soundOn: true,
        focusSessionsByDay: {},
        achievementsUnlocked: []
      };
    }
    const m = appState._meta;
    return {
      activeDays: Array.isArray(m.activeDays) ? m.activeDays : [],
      dailyTarget: typeof m.dailyTarget === "number" ? m.dailyTarget : null,
      dailyTargetSnapshotDay: m.dailyTargetSnapshotDay || null,
      dailyTargetSnapshotCount: typeof m.dailyTargetSnapshotCount === "number" ? m.dailyTargetSnapshotCount : null,
      soundOn: typeof m.soundOn === "boolean" ? m.soundOn : true,
      focusSessionsByDay: m.focusSessionsByDay || {},
      achievementsUnlocked: Array.isArray(m.achievementsUnlocked) ? m.achievementsUnlocked : []
    };
  }, [appState]);

  const updateMeta = useCallback((updater: (m: MetaState) => void) => {
    setAppState((prev) => {
      const meta = { ...prev._meta } as MetaState;
      if (!meta.activeDays) {
        meta.activeDays = [];
        meta.soundOn = true;
        meta.focusSessionsByDay = {};
        meta.achievementsUnlocked = [];
        meta.dailyTarget = null;
        meta.dailyTargetSnapshotDay = null;
        meta.dailyTargetSnapshotCount = null;
      }
      updater(meta);
      const next = { ...prev, _meta: meta };
      saveState(next);
      return next;
    });
  }, [saveState]);

  const getItemState = useCallback((subjId: string, kind: "chapters" | "personalNotes", index: number): ItemState => {
    const key = `${subjId}::${kind}::${index}`;
    const entry = appState[key] as ItemState;
    if (!entry) {
      return { reviewed: false, reviewedOn: null, text: "", files: [] };
    }
    return {
      reviewed: !!entry.reviewed,
      reviewedOn: entry.reviewedOn || null,
      text: entry.text || "",
      files: Array.isArray(entry.files) ? entry.files : []
    };
  }, [appState]);

  const updateItemState = useCallback((subjId: string, kind: "chapters" | "personalNotes", index: number, updater: (st: ItemState) => void) => {
    const key = `${subjId}::${kind}::${index}`;
    setAppState((prev) => {
      const current = { ...prev[key] } as ItemState;
      if (!current.files) {
        current.reviewed = false;
        current.reviewedOn = null;
        current.text = "";
        current.files = [];
      }
      updater(current);
      const next = { ...prev, [key]: current };
      saveState(next);
      return next;
    });
  }, [saveState]);

  const todayStr = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const triggerToast = (msg: string, type?: "default" | "danger" | "achievement", title?: string, icon?: string) => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [{ id, message: msg, type, achievementIcon: icon, achievementTitle: title }, ...prev].slice(0, 4));

    const delay = type === "achievement" ? 3400 : 2500;
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, delay);
  };

  // Log active engagement vectors (streak milestones)
  const markActiveToday = useCallback(() => {
    const t = todayStr();
    const meta = getMeta();
    if (!meta.activeDays.includes(t)) {
      updateMeta((m) => {
        m.activeDays.push(t);
        m.activeDays.sort();
      });
    }
  }, [getMeta, updateMeta]);

  const computeStreak = useCallback((): number => {
    const meta = getMeta();
    if (meta.activeDays.length === 0) return 0;
    const daySet = new Set(meta.activeDays);
    const oneDay = 86400000;
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    const formatCursor = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    // If today is empty, count starting from yesterday
    if (!daySet.has(formatCursor(cursor))) {
      cursor = new Date(cursor.getTime() - oneDay);
    }

    let streak = 0;
    while (daySet.has(formatCursor(cursor))) {
      streak++;
      cursor = new Date(cursor.getTime() - oneDay);
    }
    return streak;
  }, [getMeta]);

  // Evaluates chapters reviewed, files uploaded, notes started across subjects
  const computeGlobalStats = useCallback(() => {
    let totalChapters = 0;
    let reviewedChapters = 0;
    let totalFiles = 0;
    let notesInProgress = 0;
    let totalNotes = 0;

    SUBJECTS.forEach((subject) => {
      totalChapters += subject.chapters.length;
      subject.chapters.forEach((_, idx) => {
        const item = getItemState(subject.id, "chapters", idx);
        if (item.reviewed) reviewedChapters++;
        totalFiles += item.files.length;
      });

      totalNotes += subject.personalNotes.length;
      subject.personalNotes.forEach((_, idx) => {
        const item = getItemState(subject.id, "personalNotes", idx);
        totalFiles += item.files.length;
        if (item.text.trim().length > 0 || item.files.length > 0) {
          notesInProgress++;
        }
      });
    });

    const overallPct = totalChapters > 0 ? Math.round((reviewedChapters / totalChapters) * 100) : 0;
    return { totalChapters, reviewedChapters, totalFiles, notesInProgress, totalNotes, overallPct };
  }, [getItemState]);

  // Sound Engine Mute toggles
  useEffect(() => {
    audioEngine.setSoundOn(soundOn);
    updateMeta((m) => {
      m.soundOn = soundOn;
    });
  }, [soundOn, updateMeta]);

  // --- Ticking Countdown ---
  const [countdownString, setCountdownString] = useState("— days");
  const [countdownUrgent, setCountdownUrgent] = useState(false);

  useEffect(() => {
    const calculateCountdown = () => {
      const target = new Date(EXAM_DATE + "T00:00:00");
      const now = new Date();
      const diffMs = target.getTime() - now.getTime();
      const days = Math.ceil(diffMs / 86400000);

      if (isNaN(days)) {
        setCountdownString("— days");
        return;
      }

      if (days > 1) {
        setCountdownString(`${days} days left`);
        setCountdownUrgent(days <= 7);
      } else if (days === 1) {
        setCountdownString(`1 day left`);
        setCountdownUrgent(true);
      } else if (days === 0) {
        setCountdownString("Exam Day");
        setCountdownUrgent(true);
      } else {
        // Ticking countdown under 24 hours
        if (diffMs > -86400000 && diffMs <= 0) {
          const absDiff = Math.abs(diffMs);
          const hrs = Math.floor(absDiff / 3600000);
          const mins = Math.floor((absDiff % 3600000) / 60000);
          const secs = Math.floor((absDiff % 60000) / 1000);
          setCountdownString(`${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")} remaining`);
          setCountdownUrgent(true);
        } else {
          setCountdownString("Completed");
          setCountdownUrgent(false);
        }
      }
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Achievement checks ---
  const checkAchievements = useCallback(() => {
    const meta = getMeta();
    const stats = computeGlobalStats();
    const streak = computeStreak();

    ACHIEVEMENTS.forEach((ach) => {
      if (meta.achievementsUnlocked.includes(ach.id)) return;

      let hit = false;
      if (ach.id === "streak_3" && streak >= 3) hit = true;
      if (ach.id === "streak_7" && streak >= 7) hit = true;
      if (ach.id === "first_chapter" && stats.reviewedChapters >= 1) hit = true;
      if (ach.id === "ten_chapters" && stats.reviewedChapters >= 10) hit = true;
      if (ach.id === "first_subject_done" && SUBJECTS.some((subj) => {
        const total = subj.chapters.length;
        if (total === 0) return false;
        let d = 0;
        subj.chapters.forEach((_, idx) => {
          if (getItemState(subj.id, "chapters", idx).reviewed) d++;
        });
        return d === total;
      })) hit = true;
      if (ach.id === "first_upload" && stats.totalFiles >= 1) hit = true;

      if (hit) {
        updateMeta((m) => {
          m.achievementsUnlocked.push(ach.id);
        });
        audioEngine.play("chime");
        triggerToast(ach.description, "achievement", ach.title, ach.icon);
      }
    });
  }, [getMeta, computeGlobalStats, computeStreak, updateMeta, getItemState]);

  // --- Pomodoro Ticker Loop ---
  useEffect(() => {
    if (focusRunning) {
      timerRef.current = setInterval(() => {
        setFocusTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            
            // Phase change completed
            audioEngine.play("notify");
            if (focusPhase === "focus") {
              const t = todayStr();
              updateMeta((m) => {
                m.focusSessionsByDay[t] = (m.focusSessionsByDay[t] || 0) + 1;
              });
              setFocusSessionsToday((c) => c + 1);
              triggerToast("Focus session complete — 5 min break started");
              setFocusPhase("break");
              setFocusTimeLeft(5 * 60);
              checkAchievements();
            } else {
              triggerToast("Break's over — ready for another round?");
              setFocusPhase("focus");
              setFocusTimeLeft(25 * 60);
            }
            setFocusRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [focusRunning, focusPhase, checkAchievements, updateMeta]);

  // Sync starting focus stats
  useEffect(() => {
    const meta = getMeta();
    const t = todayStr();
    setFocusSessionsToday(meta.focusSessionsByDay[t] || 0);
  }, [getMeta]);

  // --- Key Shortcuts Chord Listener ---
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      const tag = (e.target as any)?.tagName?.toLowerCase();
      const isTyping = tag === "input" || tag === "textarea";

      // ⌘K/Ctrl+K Search toggle
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdkOpen((o) => !o);
        return;
      }

      if (isTyping) return;

      // Esc handler to escape overlays or views
      if (e.key === "Escape") {
        if (cmdkOpen) { setCmdkOpen(false); return; }
        if (shortcutsOpen) { setShortcutsOpen(false); return; }
        if (lightboxOpen) { setLightboxOpen(false); return; }
        if (isFocusMode) { setIsFocusMode(false); return; }
        if (currentView === "doc") {
          audioEngine.play("page");
          setCurrentView("chapters");
          return;
        }
        if (currentView === "chapters" || currentView === "stats") {
          audioEngine.play("page");
          setCurrentView("subjects");
          return;
        }
      }

      // Show shortcuts helper on ?
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      // Chorded keystrokes: G then S / G then P
      if (e.key.toLowerCase() === "g") {
        gPressedRef.current = Date.now();
        return;
      }

      if (Date.now() - gPressedRef.current < 900) {
        if (e.key.toLowerCase() === "s") {
          audioEngine.play("page");
          setCurrentView("subjects");
          gPressedRef.current = 0;
        } else if (e.key.toLowerCase() === "p") {
          audioEngine.play("page");
          setCurrentView("stats");
          gPressedRef.current = 0;
        }
      }
    };

    window.addEventListener("keydown", handleGlobalShortcuts);
    return () => window.removeEventListener("keydown", handleGlobalShortcuts);
  }, [cmdkOpen, shortcutsOpen, lightboxOpen, isFocusMode, currentView]);

  // --- Drifting Ambient study particle canvas ---
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const canvas = document.getElementById("particleField") as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const kinds = ["book", "atom", "pencil", "glyph"];
    const glyphs = ["∑", "π", "√", "∞", "≈", "Δ"];
    const tints = ["244,199,119", "244,147,74", "139,143,232"];

    let count = Math.min(34, Math.floor((w * h) / 40000));
    let particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      kind: kinds[i % kinds.length],
      glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      size: 16 + Math.random() * 18,
      depth: 0.4 + Math.random() * 0.6,
      vx: (Math.random() - 0.5) * 0.09,
      vy: -0.045 - Math.random() * 0.09,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.0016,
      alpha: 0.28 + Math.random() * 0.34,
      tint: tints[Math.floor(Math.random() * tints.length)],
      phase: Math.random() * Math.PI * 2
    }));

    const handleResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", handleResize);

    // Vector drawing functions for particles
    const drawBook = (c: CanvasRenderingContext2D, s: number, color: string, alpha: number) => {
      c.strokeStyle = `rgba(${color},${alpha})`;
      c.lineWidth = Math.max(1, s * 0.06);
      c.beginPath();
      c.moveTo(0, -s * 0.32);
      c.quadraticCurveTo(-s * 0.62, -s * 0.5, -s * 0.62, -s * 0.08);
      c.quadraticCurveTo(-s * 0.62, s * 0.36, 0, s * 0.5);
      c.quadraticCurveTo(0, s * 0.02, 0, -s * 0.32);
      c.stroke();
      c.beginPath();
      c.moveTo(0, -s * 0.32);
      c.quadraticCurveTo(s * 0.62, -s * 0.5, s * 0.62, -s * 0.08);
      c.quadraticCurveTo(s * 0.62, s * 0.36, 0, s * 0.5);
      c.stroke();
    };

    const drawAtom = (c: CanvasRenderingContext2D, s: number, color: string, alpha: number) => {
      c.strokeStyle = `rgba(${color},${alpha})`;
      c.lineWidth = Math.max(1, s * 0.055);
      for (let k = 0; k < 3; k++) {
        c.save();
        c.rotate((Math.PI / 3) * k);
        c.beginPath();
        c.ellipse(0, 0, s * 0.62, s * 0.24, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      c.fillStyle = `rgba(${color},${Math.min(1, alpha * 1.6)})`;
      c.beginPath();
      c.arc(0, 0, s * 0.11, 0, Math.PI * 2);
      c.fill();
    };

    const drawPencil = (c: CanvasRenderingContext2D, s: number, color: string, alpha: number) => {
      c.strokeStyle = `rgba(${color},${alpha})`;
      c.lineWidth = Math.max(1, s * 0.17);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-s * 0.55, s * 0.55);
      c.lineTo(s * 0.32, -s * 0.32);
      c.stroke();
    };

    const drawGlyph = (c: CanvasRenderingContext2D, s: number, color: string, alpha: number, char: string) => {
      c.fillStyle = `rgba(${color},${alpha})`;
      c.font = `600 ${s}px 'JetBrains Mono', monospace`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(char, 0, 0);
    };

    let animationFrameId: number;
    let t = 0;

    const render = () => {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx * p.depth;
        p.y += p.vy * p.depth;
        p.rot += p.vrot;

        const sway = Math.sin(t * 0.35 + p.phase) * 0.14;
        p.x += sway * p.depth;

        if (p.y < -30) p.y = h + 30;
        if (p.x < -30) p.x = w + 30;
        if (p.x > w + 30) p.x = -30;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const a = p.alpha * p.depth;
        const s = p.size * (0.8 + p.depth * 0.5);

        if (p.kind === "book") drawBook(ctx, s, p.tint, a);
        else if (p.kind === "atom") drawAtom(ctx, s, p.tint, a);
        else if (p.kind === "pencil") drawPencil(ctx, s, p.tint, a);
        else drawGlyph(ctx, s * 1.3, p.tint, a, p.glyph);

        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isBooted]);

  // --- Chalk trail pointer effects ---
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    let lastSpawn = 0;
    const handleMouseMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - lastSpawn < 55) return;
      lastSpawn = now;

      const mote = document.createElement("div");
      mote.className = "chalk-mote";
      const size = 2 + Math.random() * 3;
      mote.style.width = mote.style.height = `${size}px`;
      mote.style.left = `${e.clientX - size / 2}px`;
      mote.style.top = `${e.clientY - size / 2}px`;
      mote.style.opacity = (0.12 + Math.random() * 0.18).toFixed(2);
      document.body.appendChild(mote);

      const dx = (Math.random() - 0.5) * 22;
      const dy = 10 + Math.random() * 18;

      mote.animate(
        [
          { transform: "translate(0,0)", opacity: mote.style.opacity },
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }
        ],
        { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.6,.4,1)" }
      );

      setTimeout(() => mote.remove(), 1350);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // --- Mouse card localized glow ---
  const handleCardMouseMove = (id: string, e: React.MouseEvent<HTMLDivElement>) => {
    const card = activeSubjectCardsRef.current[id];
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
  };

  // --- Document details & attachments uploading ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    if (currentSubjectId === null || currentKind === null || currentIndex === null) return;

    const files = Array.from(fileList) as File[];
    let accepted = 0;
    let rejectedType = 0;
    let rejectedSize = 0;
    let pending = files.length;

    const newlyAddedIds: string[] = [];
    const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB

    const finish = () => {
      if (pending > 0) return;
      markActiveToday();
      checkAchievements();
      e.target.value = ""; // clear
    };

    files.forEach((file) => {
      const isPdf = file.type === "application/pdf";
      const isImage = file.type.startsWith("image/");
      if (!isPdf && !isImage) {
        rejectedType++;
        pending--;
        finish();
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        rejectedSize++;
        pending--;
        finish();
        return;
      }

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const id = "f_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        const attachment: FileAttachment = {
          id,
          data: loadEvent.target?.result as string,
          type: isPdf ? "pdf" : "image",
          name: file.name
        };

        updateItemState(currentSubjectId, currentKind, currentIndex, (st) => {
          st.files.push(attachment);
        });

        newlyAddedIds.push(id);
        accepted++;
        pending--;
        finish();
        triggerToast(`Added "${file.name}"`);
      };

      reader.onerror = () => {
        pending--;
        finish();
      };

      reader.readAsDataURL(file);
    });
  };

  const handleRemoveAttachment = (fileId: string) => {
    if (currentSubjectId === null || currentKind === null || currentIndex === null) return;

    updateItemState(currentSubjectId, currentKind, currentIndex, (st) => {
      const idx = st.files.findIndex((f) => f.id === fileId);
      if (idx !== -1) {
        const removed = st.files[idx];
        st.files.splice(idx, 1);
        triggerToast(`Removed "${removed.name}"`, "danger");
      }
    });

    if (lightboxOpen) {
      const updatedFiles = lightboxFiles.filter((f) => f.id !== fileId);
      if (updatedFiles.length === 0) {
        setLightboxOpen(false);
      } else {
        setLightboxFiles(updatedFiles);
        setLightboxIndex((prev) => Math.min(prev, updatedFiles.length - 1));
      }
    }
    setConfirmDeleteId(null);
  };

  const triggerCaretRipple = (textarea: HTMLTextAreaElement) => {
    audioEngine.play("key");

    // Mirror logic mimicking the mechanical keystroke caret blooms
    let mirror = document.getElementById("caretMirror");
    if (!mirror) {
      mirror = document.createElement("div");
      mirror.id = "caretMirror";
      document.body.appendChild(mirror);
    }

    const cs = window.getComputedStyle(textarea);
    ["fontFamily", "fontSize", "lineHeight", "padding", "border", "width", "letterSpacing"].forEach((p) => {
      mirror!.style[p as any] = cs[p as any];
    });

    const caretPos = textarea.selectionStart;
    const before = textarea.value.substring(0, caretPos);
    mirror.textContent = before;

    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);

    const taRect = textarea.getBoundingClientRect();
    const markerRect = marker.getBoundingClientRect();
    const mirrorRect = mirror.getBoundingClientRect();

    const blot = document.createElement("div");
    blot.className = "ink-blot";
    blot.style.left = `${taRect.left + (markerRect.left - mirrorRect.left) - textarea.scrollLeft + window.scrollX}px`;
    blot.style.top = `${taRect.top + (markerRect.top - mirrorRect.top) - textarea.scrollTop + window.scrollY}px`;
    document.body.appendChild(blot);
    
    setTimeout(() => blot.remove(), 750);
  };

  // --- Autosaving Text Input ---
  const [typedNotesVal, setTypedNotesVal] = useState("");
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (currentSubjectId === null || currentKind === null || currentIndex === null) return;
    const item = getItemState(currentSubjectId, currentKind, currentIndex);
    setTypedNotesVal(item.text);
  }, [currentSubjectId, currentKind, currentIndex, getItemState]);

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setTypedNotesVal(val);

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      if (currentSubjectId !== null && currentKind !== null && currentIndex !== null) {
        updateItemState(currentSubjectId, currentKind, currentIndex, (st) => {
          st.text = val;
        });
        markActiveToday();
        checkAchievements();
        
        // Brief save indication
        const dot = document.getElementById("saveDot");
        if (dot) {
          dot.classList.add("show");
          setTimeout(() => dot.classList.remove("show"), 900);
        }
      }
    }, 500);
  };

  // --- HTML Drag & Drop reorder ---
  const handleDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.setData("text/plain", String(idx));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, toIdx: number) => {
    e.preventDefault();
    const fromIdxStr = e.dataTransfer.getData("text/plain");
    if (!fromIdxStr) return;
    const fromIdx = parseInt(fromIdxStr);
    if (isNaN(fromIdx) || fromIdx === toIdx) return;

    if (currentSubjectId === null || currentKind === null || currentIndex === null) return;

    updateItemState(currentSubjectId, currentKind, currentIndex, (st) => {
      const [moved] = st.files.splice(fromIdx, 1);
      st.files.splice(toIdx, 0, moved);
    });
    triggerToast("Reordered tiles");
  };

  // --- Focus View helper ---
  useEffect(() => {
    document.body.classList.toggle("focus-mode", isFocusMode);
    return () => {
      document.body.classList.remove("focus-mode");
    };
  }, [isFocusMode]);

  // --- Subject Nav Helpers ---
  const handleSubjectSelect = (id: string) => {
    audioEngine.play("page");
    setCurrentSubjectId(id);
    setCurrentKind(null);
    setCurrentIndex(null);
    setActiveChapterTab("chapters");
    setCurrentView("chapters");
  };

  const handleDocSelect = (subjId: string, kind: "chapters" | "personalNotes", idx: number) => {
    audioEngine.play("page");
    setCurrentSubjectId(subjId);
    setCurrentKind(kind);
    setCurrentIndex(idx);
    setCurrentView("doc");
  };

  // --- Command Palette select routing ---
  const handleCmdkSelect = (subjId: string, kind?: "chapters" | "personalNotes", idx?: number) => {
    if (kind !== undefined && idx !== undefined) {
      handleDocSelect(subjId, kind, idx);
    } else {
      handleSubjectSelect(subjId);
    }
  };

  const currentSubject = SUBJECTS.find((s) => s.id === currentSubjectId);
  const currentDocItem = currentKind && currentIndex !== null ? getItemState(currentSubjectId!, currentKind, currentIndex) : null;
  const currentDocDef = currentKind && currentIndex !== null ? (currentKind === "chapters" ? currentSubject?.chapters[currentIndex] : currentSubject?.personalNotes[currentIndex]) : null;

  // --- Daily Targets Ring computations ---
  const [dailyTargetVal, setDailyTargetVal] = useState<number | null>(null);
  const [dailyTargetDone, setDailyTargetDone] = useState(0);

  useEffect(() => {
    const meta = getMeta();
    setDailyTargetVal(meta.dailyTarget);

    const todayKey = todayStr();
    if (meta.dailyTarget) {
      const stats = computeGlobalStats();
      const initialCount = meta.dailyTargetSnapshotCount || 0;
      setDailyTargetDone(Math.max(0, stats.reviewedChapters - initialCount));
    }
  }, [appState, getMeta, computeGlobalStats]);

  const handleSetDailyTarget = () => {
    const currentGoal = dailyTargetVal || "";
    const promptVal = prompt("How many chapters do you want to review today? (Enter 0 or leave empty to clear)", String(currentGoal));
    if (promptVal === null) return;

    const trimmed = promptVal.trim();
    if (!trimmed || trimmed === "0") {
      updateMeta((m) => {
        m.dailyTarget = null;
        m.dailyTargetSnapshotDay = null;
        m.dailyTargetSnapshotCount = null;
      });
      triggerToast("Goal cleared");
      return;
    }

    const n = parseInt(trimmed, 10);
    if (isNaN(n) || n < 1) {
      triggerToast("Enter a valid number", "danger");
      return;
    }

    const stats = computeGlobalStats();
    updateMeta((m) => {
      m.dailyTarget = n;
      m.dailyTargetSnapshotDay = todayStr();
      m.dailyTargetSnapshotCount = stats.reviewedChapters;
    });
    triggerToast(`Today's goal set to ${n} chapters`);
  };

  // Toggle chapter reviewed checkboxes
  const handleToggleReviewed = (e: React.MouseEvent) => {
    if (currentSubjectId === null || currentKind === null || currentIndex === null) return;
    const key = `${currentSubjectId}::${currentKind}::${currentIndex}`;
    const wasReviewed = appState[key]?.reviewed || false;

    updateItemState(currentSubjectId, currentKind, currentIndex, (st) => {
      st.reviewed = !st.reviewed;
      st.reviewedOn = st.reviewed ? todayStr() : null;
    });

    audioEngine.play("chime");
    triggerToast(!wasReviewed ? "Marked as reviewed" : "Unmarked reviewed");

    if (!wasReviewed) {
      markActiveToday();
      checkAchievements();
      
      // Celebrate full subject reviewed
      setTimeout(() => {
        const stats = computeGlobalStats();
        const subject = SUBJECTS.find((s) => s.id === currentSubjectId);
        if (subject) {
          const total = subject.chapters.length;
          let done = 0;
          subject.chapters.forEach((_, idx) => {
            if (getItemState(subject.id, "chapters", idx).reviewed) done++;
          });
          if (done === total && total > 0) {
            triggerToast(`Every chapter of ${subject.name} fully reviewed! 🎉`);
          }
        }
      }, 50);
    } else {
      // Retract active stamp if no other reviewed item is left
      const yesterday = todayStr();
      setTimeout(() => {
        let stillFound = false;
        SUBJECTS.forEach((subj) => {
          subj.chapters.forEach((_, idx) => {
            if (getItemState(subj.id, "chapters", idx).reviewedOn === yesterday) stillFound = true;
          });
          subj.personalNotes.forEach((_, idx) => {
            if (getItemState(subj.id, "personalNotes", idx).reviewedOn === yesterday) stillFound = true;
          });
        });
        if (!stillFound) {
          updateMeta((m) => {
            m.activeDays = m.activeDays.filter((d) => d !== yesterday);
          });
        }
      }, 50);
    }
  };

  return (
    <>
      {/* 01 Loading boots */}
      <BootScreen subjects={SUBJECTS} onDone={() => setIsBooted(true)} />

      {/* 02 Password lock page */}
      <LockScreen onUnlock={() => setIsUnlocked(true)} />

      {/* Ambient background grids */}
      <div id="bgGlow" className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(ellipse_1000px_560px_at_12%_-8%,rgba(237,170,69,0.11),transparent_60%)]" />
      <div className="fixed inset-0 pointer-events-none z-0 opacity-40 bg-[linear-gradient(rgba(148,163,196,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,196,0.12)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_80%_55%_at_50%_15%,black_15%,transparent_72%)]" />
      <canvas id="particleField" className="fixed inset-0 pointer-events-none z-0 opacity-70" />

      {/* Focus Mode floating banner */}
      {isFocusMode && (
        <button
          onClick={() => setIsFocusMode(false)}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[400] bg-[#101623] border border-neutral-800 rounded-full px-5 py-2.5 text-xs text-[#93A0BD] flex items-center gap-2.5 shadow-xl hover:text-white transition-colors cursor-pointer select-none"
        >
          <span>Focus mode is active</span>
          <kbd className="font-mono bg-[#161D2E] border border-neutral-800 rounded px-1.5 py-0.5 leading-none">ESC</kbd>
        </button>
      )}

      {/* Immersive GSAP scrolling 3D study objects */}
      {isBooted && isUnlocked && (
        <FloatingAssets3D currentView={currentView} isFocusMode={isFocusMode} />
      )}

      {/* Structural layout rail sidebar + main view */}
      {isBooted && isUnlocked && (
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-[300px_1fr] min-h-screen">
          {/* Left Rail Navigation */}
          <aside className="rail-sidebar border-r border-neutral-800/60 p-7.5 flex flex-col gap-7.5 h-screen sticky top-0 bg-gradient-to-b from-white/[0.01] to-transparent bg-[#080B12]/40 backdrop-blur-xs max-md:hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-[#c97f1f] flex items-center justify-center font-serif font-bold text-lg text-[#080B12] shadow-[0_8px_20px_-6px_rgba(237,170,69,0.55)]">
                  S
                </div>
                <div>
                  <div className="font-serif font-semibold text-lg text-white leading-tight">Command</div>
                  <div className="text-[10.5px] text-[#93A0BD] tracking-wider uppercase mt-0.5">Study Hub</div>
                </div>
              </div>
            </div>

            {/* Quick launch search */}
            <button
              onClick={() => setCmdkOpen(true)}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-neutral-800/85 bg-[#101623] text-[#5B6483] hover:text-[#93A0BD] text-xs transition-colors cursor-pointer w-full"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>Search everything…</span>
              <kbd className="font-mono text-[10.5px] ml-auto border border-neutral-800 rounded px-1.5 py-0.5">⌘K</kbd>
            </button>

            {/* Exam ticking Countdown Card */}
            <div className={`p-5 rounded-2xl border bg-gradient-to-br from-[#161D2E] to-[#101623] relative overflow-hidden transition-all duration-300 ${
              countdownUrgent ? "border-red-500/30" : "border-neutral-800"
            }`}>
              <div className={`text-[10.5px] uppercase tracking-wider font-semibold flex items-center gap-2 mb-2 ${
                countdownUrgent ? "text-red-400" : "text-amber-400"
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                <span>Half-yearly exam</span>
              </div>
              <div className="font-mono text-3xl font-semibold text-white leading-none tracking-tight">
                {countdownString}
              </div>
              <div className="text-xs text-[#93A0BD] leading-relaxed mt-2.5">
                Every chapter reviewed now is one less to cram later.
              </div>
            </div>

            {/* Pomodoro Focus Timer Card */}
            <div className="p-5 rounded-2xl border border-neutral-800 bg-gradient-to-br from-[#161D2E] to-[#101623] flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="text-[10.5px] uppercase tracking-wider font-semibold text-amber-400 flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full bg-current ${focusRunning ? "animate-pulse" : ""}`} />
                  <span>{focusPhase === "focus" ? "Focus Timer" : "Break"}</span>
                </div>
                <div className="font-mono text-[10.5px] text-[#5B6483]">
                  {focusSessionsToday} completed
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full rotate-[-90deg]">
                    <circle cx="32" cy="32" r="27" className="fill-none stroke-[#1C2436] stroke-[4]" />
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      className="fill-none stroke-amber-500 stroke-[4] stroke-linecap-round transition-all duration-1000"
                      style={{
                        strokeDasharray: 2 * Math.PI * 27,
                        strokeDashoffset: 2 * Math.PI * 27 * (1 - focusTimeLeft / (focusPhase === "focus" ? 25 * 60 : 5 * 60))
                      }}
                    />
                  </svg>
                  <div className="absolute font-mono text-xs font-semibold text-white tracking-tighter">
                    {formatMMSS(focusTimeLeft)}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-white truncate">
                    {focusRunning ? (focusPhase === "focus" ? "Deep work in progress" : "Break time") : "Ready when you are"}
                  </div>
                  <div className="text-[11.5px] text-[#5B6483] leading-relaxed mt-0.5">
                    25m work / 5m break
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-1">
                <button
                  onClick={startPauseFocusTimer}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-[#080B12] transition-all cursor-pointer"
                >
                  {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {focusRunning ? "Pause" : "Start"}
                </button>
                <button
                  onClick={resetFocusTimer}
                  className="px-3 py-2.5 rounded-lg border border-neutral-800 bg-[#161D2E] text-white hover:border-neutral-700 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Sidebar Rail Links */}
            <nav className="flex flex-col gap-1.5">
              <div className="text-[10.5px] uppercase tracking-wider text-[#5B6483] font-semibold mb-1 px-1">
                Navigate
              </div>
              <button
                onClick={() => {
                  audioEngine.play("page");
                  setCurrentView("subjects");
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer text-left ${
                  currentView === "subjects" ? "bg-amber-400/10 text-amber-400 border border-amber-400/20" : "text-[#93A0BD] hover:bg-[#161D2E]"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>All subjects</span>
              </button>
              <button
                onClick={() => {
                  audioEngine.play("page");
                  setCurrentView("stats");
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer text-left ${
                  currentView === "stats" ? "bg-amber-400/10 text-amber-400 border border-amber-400/20" : "text-[#93A0BD] hover:bg-[#161D2E]"
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Progress overview</span>
              </button>
              <button
                onClick={() => {
                  setGuideOpen(true);
                  document.getElementById("guide-section")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#93A0BD] hover:bg-[#161D2E] cursor-pointer text-left"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Setup guide</span>
              </button>
            </nav>

            {/* Progress indicators */}
            <div className="mt-auto pt-4 border-t border-neutral-800/40">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#5B6483]">Total reviewed</span>
                <span className="font-mono text-white font-semibold">{computeGlobalStats().overallPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#161D2E] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-[#4ADE80] rounded-full transition-all duration-1000"
                  style={{ width: `${computeGlobalStats().overallPct}%` }}
                />
              </div>
            </div>

            {/* Audio Synth toggle controls */}
            <div className="flex items-center justify-between text-xs text-[#5B6483] pt-4">
              <span className="flex items-center gap-2">
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                Sound effects
              </span>
              <button
                onClick={() => setSoundOn((o) => !o)}
                className={`w-10 h-5.5 rounded-full relative p-0.5 transition-colors cursor-pointer ${
                  soundOn ? "bg-amber-500" : "bg-[#1C2436]"
                }`}
              >
                <div className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${soundOn ? "translate-x-4.5" : "translate-x-0"}`} />
              </button>
            </div>
          </aside>

          {/* Main Content Pane */}
          <main className="main-topbar px-6 py-9 md:px-12 md:py-10 max-w-[1200px] w-full min-h-screen">
            
            {/* Horizontal Head section */}
            <header className="flex items-center justify-between mb-8.5 gap-4">
              <div className="flex items-center gap-3 md:hidden">
                <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center font-serif font-bold text-sm text-[#080B12]">
                  S
                </div>
                <div className="font-serif font-semibold text-base text-white">Command</div>
              </div>

              {/* Breadcrumbs */}
              <div className="flex items-center gap-2 font-mono text-[12.5px] text-[#93A0BD] max-md:hidden">
                <button onClick={() => { audioEngine.play("page"); setCurrentView("subjects"); }} className="hover:text-amber-400 transition-colors cursor-pointer">
                  All subjects
                </button>
                {currentSubjectId && (
                  <>
                    <span className="text-[#3C4258]">/</span>
                    <button onClick={() => { audioEngine.play("page"); setCurrentView("chapters"); }} className="hover:text-amber-400 transition-colors cursor-pointer">
                      {SUBJECTS.find((s) => s.id === currentSubjectId)?.name}
                    </button>
                  </>
                )}
                {currentDocDef && (
                  <>
                    <span className="text-[#3C4258]">/</span>
                    <span className="text-white truncate max-w-[200px]">{currentDocDef.title}</span>
                  </>
                )}
              </div>

              {/* Search triggers */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCmdkOpen(true)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-neutral-800/80 bg-[#101623]/80 text-[#5B6483] hover:text-[#93A0BD] text-xs font-medium cursor-pointer"
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span className="max-md:hidden">Search everything…</span>
                  <kbd className="font-mono bg-[#161D2E] border border-neutral-800/60 rounded px-1.5 py-0.5 leading-none max-md:hidden">⌘K</kbd>
                </button>

                {/* Mobile specific audio control */}
                <button
                  onClick={() => setSoundOn((o) => !o)}
                  className="md:hidden w-10 h-10 rounded-xl border border-neutral-800/80 bg-[#101623]/80 flex items-center justify-center text-[#93A0BD]"
                >
                  {soundOn ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
                </button>
              </div>
            </header>

            {/* --- VIEW 1: SUBJECTS LIST --- */}
            {currentView === "subjects" && (
              <section className="animate-fade-in">
                <div className="mb-8.5">
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest flex items-center gap-2 mb-3.5">
                    <span className="w-5 h-[1px] bg-amber-400/50" />
                    Half-yearly exam prep
                  </span>
                  <h1 className="font-serif font-semibold text-4xl md:text-5xl text-white tracking-tight leading-tight mb-3">
                    Pick a subject, <em className="italic text-amber-400 font-medium">then get to work.</em>
                  </h1>
                  <p className="text-sm md:text-base text-[#93A0BD] max-w-[620px] leading-relaxed">
                    Every subject opens into detailed chapters and notes. Everything is editable and custom designed around active recall.
                  </p>
                </div>

                {/* Daily Targets check panel */}
                <div className="flex flex-wrap items-center gap-4 p-4.5 rounded-2xl border border-neutral-800 bg-[#101623] mb-7.5">
                  <div className="relative w-10 h-10 shrink-0">
                    <svg className="w-full h-full rotate-[-90deg]">
                      <circle cx="20" cy="20" r="17" className="fill-none stroke-[#1C2436] stroke-[3]" />
                      <circle
                        cx="20"
                        cy="20"
                        r="17"
                        className={`fill-none stroke-[3] stroke-linecap-round transition-all duration-700 ${
                          dailyTargetVal && dailyTargetDone >= dailyTargetVal ? "stroke-[#4ADE80]" : "stroke-[#8B8FE8]"
                        }`}
                        style={{
                          strokeDasharray: 2 * Math.PI * 17,
                          strokeDashoffset: dailyTargetVal
                            ? 2 * Math.PI * 17 * (1 - Math.min(1, dailyTargetDone / dailyTargetVal))
                            : 2 * Math.PI * 17
                        }}
                      />
                    </svg>
                  </div>
                  <div className="flex-1 text-sm text-[#93A0BD]">
                    {dailyTargetVal ? (
                      dailyTargetDone >= dailyTargetVal ? (
                        <span>
                          <strong className="text-white">Goal accomplished</strong> — you reviewed {dailyTargetDone}/{dailyTargetVal} chapters today 🎯
                        </span>
                      ) : (
                        <span>
                          <strong className="text-white">{dailyTargetDone}/{dailyTargetVal}</strong> chapters reviewed today
                        </span>
                      )
                    ) : (
                      "Set a chapter target goal for today"
                    )}
                  </div>
                  <button
                    onClick={handleSetDailyTarget}
                    className="px-3.5 py-2 rounded-xl border border-neutral-800 bg-[#161D2E] hover:border-neutral-700 hover:text-white transition-all text-xs font-semibold text-[#93A0BD] cursor-pointer"
                  >
                    {dailyTargetVal ? "Change goal" : "Set goal"}
                  </button>
                </div>

                {/* Grid of Interactive subjects */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {SUBJECTS.map((subj, sIdx) => {
                    const total = subj.chapters.length;
                    let done = 0;
                    subj.chapters.forEach((_, idx) => {
                      if (getItemState(subj.id, "chapters", idx).reviewed) done++;
                    });
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                    const isComplete = pct === 100 && total > 0;

                    return (
                      <div
                        key={subj.id}
                        ref={(el) => { activeSubjectCardsRef.current[subj.id] = el; }}
                        onMouseMove={(e) => handleCardMouseMove(subj.id, e)}
                        onClick={() => handleSubjectSelect(subj.id)}
                        className="subject-card group relative bg-[#101623] border border-neutral-800 rounded-2xl p-6.5 cursor-pointer overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/35 hover:shadow-xl"
                        style={{
                          animationDelay: `${sIdx * 0.05}s`
                        }}
                      >
                        {/* Glow follower styling */}
                        <div
                          className="absolute inset-0 pointer-events-none rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                          style={{
                            background: "radial-gradient(180px circle at var(--mx, 50%) var(--my, 50%), rgba(237,170,69,0.12), transparent 70%)"
                          }}
                        />

                        <div className="flex items-start justify-between mb-6 relative z-10">
                          <div className="w-11 h-11 rounded-xl bg-[#161D2E] border border-neutral-800 flex items-center justify-center text-xl group-hover:rotate-[-6deg] group-hover:scale-110 transition-all duration-500">
                            {subj.icon}
                          </div>
                          
                          {/* Radial progress circle */}
                          <div className="relative w-11 h-11">
                            <svg className="w-full h-full rotate-[-90deg]">
                              <circle cx="22" cy="22" r="17" className="fill-none stroke-neutral-800 stroke-[3]" />
                              <circle
                                cx="22"
                                cy="22"
                                r="17"
                                className={`fill-none stroke-[3] stroke-linecap-round transition-all duration-1000 ${
                                  isComplete ? "stroke-[#4ADE80]" : "stroke-amber-500"
                                }`}
                                style={{
                                  strokeDasharray: 2 * Math.PI * 17,
                                  strokeDashoffset: 2 * Math.PI * 17 * (1 - done / Math.max(1, total))
                                }}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold text-white">
                              {pct}%
                            </div>
                          </div>
                        </div>

                        <h3 className="font-serif font-semibold text-xl mb-1.5 text-white relative z-10">
                          {subj.name}
                        </h3>
                        <div className="text-xs text-[#93A0BD] flex items-center gap-1.5 relative z-10">
                          <span>{subj.chapters.length} chapters</span>
                          <span className="text-[#3C4258]">·</span>
                          <span>{subj.personalNotes.length} notes</span>
                        </div>
                        {isComplete && (
                          <div className="absolute top-5 right-5 text-[10.5px] font-bold text-[#4ADE80] uppercase tracking-wider flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Reviewed
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* --- VIEW 2: CHAPTER LISTS --- */}
            {currentView === "chapters" && currentSubject && (
              <section className="animate-fade-in">
                <div className="mb-7.5">
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest flex items-center gap-2 mb-3.5">
                    <span className="w-5 h-[1px] bg-amber-400/50" />
                    Subject modules
                  </span>
                  <h1 className="font-serif font-semibold text-4xl text-white mb-2">
                    {currentSubject.name}
                  </h1>
                  <p className="text-sm text-[#93A0BD] leading-relaxed">
                    Select a topic or chapter card below to open study documents or write summaries.
                  </p>
                </div>

                {/* Chapters tabs */}
                <div className="flex gap-1.5 bg-[#101623] border border-neutral-800 p-1 rounded-xl max-w-xs mb-6 relative">
                  <button
                    onClick={() => { audioEngine.play("key"); setActiveChapterTab("chapters"); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      activeChapterTab === "chapters" ? "bg-amber-400 text-[#080B12]" : "text-[#93A0BD] hover:text-white"
                    }`}
                  >
                    Chapters
                  </button>
                  <button
                    onClick={() => { audioEngine.play("key"); setActiveChapterTab("notes"); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      activeChapterTab === "notes" ? "bg-amber-400 text-[#080B12]" : "text-[#93A0BD] hover:text-white"
                    }`}
                  >
                    Personal notes
                  </button>
                </div>

                {/* List rows */}
                <div className="flex flex-col gap-3">
                  {(activeChapterTab === "chapters" ? currentSubject.chapters : currentSubject.personalNotes).length === 0 ? (
                    <div className="border border-dashed border-neutral-800 rounded-xl p-9 text-center text-sm text-[#5B6483] leading-relaxed">
                      No notes available here yet. Click on the Setup Guide at the bottom to configure entries.
                    </div>
                  ) : (
                    (activeChapterTab === "chapters" ? currentSubject.chapters : currentSubject.personalNotes).map((item, idx) => {
                      const itemState = getItemState(currentSubject.id, activeChapterTab === "chapters" ? "chapters" : "personalNotes", idx);
                      const hasStaticFile = !!item.file;
                      const fileCount = itemState.files.length;
                      
                      let status: "done" | "progress" | "" = "";
                      if (itemState.reviewed) status = "done";
                      else if (hasStaticFile || itemState.text || fileCount > 0) status = "progress";

                      let statusText = "Not started";
                      if (itemState.reviewed) statusText = "Reviewed";
                      else if (hasStaticFile) statusText = "Published Resource";
                      else if (fileCount > 0) {
                        const imgs = itemState.files.filter((f) => f.type === "image").length;
                        const pdfs = fileCount - imgs;
                        statusText = [
                          imgs > 0 ? `${imgs} img` : "",
                          pdfs > 0 ? `${pdfs} pdf` : ""
                        ].filter(Boolean).join(" & ") + " attached";
                      } else if (itemState.text) statusText = "Drafting notes";

                      return (
                        <div
                          key={item.title}
                          onClick={() => handleDocSelect(currentSubject.id, activeChapterTab === "chapters" ? "chapters" : "personalNotes", idx)}
                          className="flex items-center gap-5 p-4.5 rounded-xl border border-neutral-800 bg-[#101623]/80 hover:bg-[#161D2E] hover:translate-x-1.5 transition-all cursor-pointer group"
                        >
                          <div className="font-mono text-xs text-[#5B6483] w-8">
                            {String(idx + 1).padStart(2, "0")}
                          </div>

                          <div className="relative w-2.5 h-2.5 shrink-0 flex items-center justify-center">
                            <span className={`w-2.5 h-2.5 rounded-full ${
                              status === "done" ? "bg-[#4ADE80]" : status === "progress" ? "bg-amber-400" : "bg-[#3C4258]"
                            }`} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="text-[14.5px] font-medium text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-xs text-[#5B6483] mt-0.5">
                              {statusText}
                            </div>
                          </div>

                          <ChevronRight className="w-5 h-5 text-[#5B6483] group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {/* --- VIEW 3: DOCUMENT VIEWER & EDITOR --- */}
            {currentView === "doc" && currentSubject && currentDocItem && currentDocDef && (
              <section className="animate-[page-turn_0.55s_cubic-bezier(0.16,1,0.3,1)_forwards]">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
                  <div>
                    <span className="text-[11px] font-semibold text-[#5B6483] uppercase tracking-widest flex items-center gap-2 mb-2.5">
                      {currentSubject.name} · {currentKind === "chapters" ? "Chapter" : "Personal Note"}
                    </span>
                    <h1 className="font-serif font-semibold text-3xl text-white">
                      {currentDocDef.title}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Focus Mode button */}
                    <button
                      onClick={() => setIsFocusMode((f) => !f)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-800 text-xs font-semibold cursor-pointer transition-all ${
                        isFocusMode ? "bg-amber-400 text-[#080B12] border-amber-400" : "bg-[#101623] text-[#93A0BD] hover:text-white"
                      }`}
                    >
                      <Maximize2 className="w-4 h-4" />
                      <span>Focus mode</span>
                    </button>

                    {/* Mark reviewed button */}
                    <button
                      onClick={handleToggleReviewed}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                        currentDocItem.reviewed
                          ? "bg-[#4ADE80] text-[#080B12] border-[#4ADE80] shadow-[0_0_15px_rgba(74,222,128,0.4)]"
                          : "bg-[#101623] text-[#93A0BD] border-neutral-800 hover:text-white hover:border-neutral-700"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{currentDocItem.reviewed ? "Reviewed" : "Mark reviewed"}</span>
                    </button>
                  </div>
                </div>

                {/* Preview block or Upload area */}
                <div className="relative bg-[#101623] border border-neutral-800 rounded-2xl min-h-[460px] flex flex-col overflow-hidden">
                  
                  {/* File Display */}
                  {currentDocDef.file ? (
                    <div className="p-4 flex-1 flex flex-col">
                      <embed
                        src={currentDocDef.file}
                        type={currentDocDef.file.endsWith(".pdf") ? "application/pdf" : undefined}
                        className="w-full flex-1 min-h-[440px] rounded-lg border border-neutral-800/80 bg-neutral-900"
                      />
                      <div className="mt-3.5 pt-3.5 border-t border-neutral-800/40 text-xs text-[#5B6483] font-mono flex items-center justify-between">
                        <span>Published file: {currentDocDef.file}</span>
                        <span className="text-amber-400 font-bold uppercase tracking-wider">Static Note</span>
                      </div>
                    </div>
                  ) : currentDocItem.files.length > 0 ? (
                    
                    /* Draggable / interactive gallery */
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-xs text-[#5B6483] mb-4">
                        <div className="font-semibold">{currentDocItem.files.length} active attachments</div>
                        <div className="max-md:hidden">Click to enlarge · drag tiles to re-arrange</div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                        {currentDocItem.files.map((file, idx) => {
                          const isPdf = file.type === "pdf";
                          return (
                            <div
                              key={file.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, idx)}
                              onDragOver={handleDragOver}
                              onDrop={(e) => handleDrop(e, idx)}
                              onClick={() => {
                                setLightboxFiles(currentDocItem.files);
                                setLightboxIndex(idx);
                                setLightboxOpen(true);
                              }}
                              className="relative aspect-square rounded-xl bg-[#161D2E] border border-neutral-800 overflow-hidden cursor-zoom-in hover:border-amber-400/40 group active:cursor-grabbing transition-all"
                            >
                              {isPdf ? (
                                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#93A0BD] text-xs">
                                  <FileText className="w-8 h-8 text-amber-400 mb-2" />
                                  <div className="truncate w-full font-medium">{file.name}</div>
                                </div>
                              ) : (
                                <img src={file.data} alt={file.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                              )}

                              <div className="absolute inset-0 bg-gradient-to-t from-[#080B12]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex items-end">
                                <span className="text-[10px] text-white truncate w-full">{file.name}</span>
                              </div>

                              {/* Deletion overlay trigger */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(file.id);
                                  setConfirmDeleteAnchor(e.currentTarget);
                                }}
                                className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-[#080B12]/80 backdrop-blur-xs border border-white/10 flex items-center justify-center text-[#93A0BD] hover:bg-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}

                        {/* Extra tile to trigger attachments upload */}
                        <button
                          onClick={() => document.getElementById("doc-file-upload")?.click()}
                          className="aspect-square border border-dashed border-neutral-800 rounded-xl hover:bg-amber-400/[0.03] hover:border-amber-400/40 transition-colors flex flex-col items-center justify-center gap-2 text-[#93A0BD] text-xs font-semibold cursor-pointer"
                        >
                          <div className="w-9 h-9 rounded-lg bg-[#161D2E] border border-neutral-800 flex items-center justify-center text-amber-400">
                            <Plus className="w-4.5 h-4.5" />
                          </div>
                          <span>Add resource</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    
                    /* Upload zone */
                    <div
                      onClick={() => document.getElementById("doc-file-upload")?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (e.dataTransfer.files) handleFileUpload({ target: { files: e.dataTransfer.files } } as any);
                      }}
                      className="flex-1 flex flex-col items-center justify-center p-8 text-center cursor-pointer hover:bg-amber-400/[0.01] transition-colors"
                    >
                      <div className="w-13 h-13 rounded-xl bg-[#161D2E] border border-neutral-800 text-amber-400 flex items-center justify-center mb-4 shadow-sm">
                        <FileUp className="w-6 h-6" />
                      </div>
                      <h4 className="font-semibold text-white mb-1">Upload study sheets or PDFs</h4>
                      <p className="text-xs text-[#5B6483] max-w-[320px] leading-relaxed">
                        Select multiple files or drag them straight here. Supported sizes up to 8MB.
                      </p>
                    </div>
                  )}

                  <input
                    id="doc-file-upload"
                    type="file"
                    accept="application/pdf,image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                {/* Standard Rich-Notes Textarea (hidden if file path exists) */}
                {!currentDocDef.file && currentDocItem.files.length === 0 && (
                  <div className="bg-[#101623] border border-neutral-800 rounded-2xl p-6.5 mt-5">
                    <textarea
                      ref={textareaRef}
                      value={typedNotesVal}
                      onChange={handleNotesChange}
                      onKeyDown={(e) => triggerCaretRipple(e.currentTarget)}
                      placeholder="Or start writing your summary study guides directly here..."
                      className="w-full min-h-[380px] bg-transparent border-none outline-none resize-y text-white leading-relaxed text-[15px] font-sans placeholder-[#5B6483]"
                    />
                    <div className="flex items-center justify-between text-xs text-[#5B6483] mt-4 pt-4 border-t border-neutral-800/40">
                      <div className="flex items-center gap-1.5">
                        <span id="saveDot" className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] opacity-0 transition-opacity duration-300" />
                        <span id="saveLabel">Autosaved to browser</span>
                      </div>
                      <div className="font-mono">
                        {typedNotesVal.trim().length ? typedNotesVal.trim().split(/\s+/).length : 0} words
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* --- VIEW 4: PROGRESS OVERVIEW DASHBOARD --- */}
            {currentView === "stats" && (
              <section className="animate-fade-in">
                <div className="mb-8.5">
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest flex items-center gap-2 mb-3.5">
                    <span className="w-5 h-[1px] bg-amber-400/50" />
                    Study telemetry
                  </span>
                  <h1 className="font-serif font-semibold text-4xl text-white tracking-tight leading-tight mb-2">
                    Prep, <em className="italic text-amber-400 font-medium">measured honestly.</em>
                  </h1>
                  <p className="text-sm text-[#93A0BD] max-w-[580px] leading-relaxed">
                    Reviewed topics and uploaded reference materials compiled across all subjects.
                  </p>
                </div>

                {/* Dashboard stats cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <Check className="w-5 h-5 text-amber-400 mb-3" />
                    <div className="font-mono text-3xl font-semibold text-white">
                      {computeGlobalStats().reviewedChapters}
                      <span className="text-sm text-[#5B6483] ml-1">/{computeGlobalStats().totalChapters}</span>
                    </div>
                    <div className="text-xs text-[#93A0BD] mt-1.5">Chapters completed</div>
                  </div>

                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <FileUp className="w-5 h-5 text-amber-400 mb-3" />
                    <div className="font-mono text-3xl font-semibold text-white">
                      {computeGlobalStats().totalFiles}
                    </div>
                    <div className="text-xs text-[#93A0BD] mt-1.5">Files uploaded</div>
                  </div>

                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <FileText className="w-5 h-5 text-amber-400 mb-3" />
                    <div className="font-mono text-3xl font-semibold text-white">
                      {computeGlobalStats().notesInProgress}
                      <span className="text-sm text-[#5B6483] ml-1">/{computeGlobalStats().totalNotes}</span>
                    </div>
                    <div className="text-xs text-[#93A0BD] mt-1.5">Draft notes started</div>
                  </div>

                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <Award className="w-5 h-5 text-amber-400 mb-3" />
                    <div className="font-mono text-3xl font-semibold text-white">
                      {computeGlobalStats().overallPct}%
                    </div>
                    <div className="text-xs text-[#93A0BD] mt-1.5">Overall index index</div>
                  </div>
                </div>

                {/* Progress bar per subject */}
                <div className="space-y-4">
                  <h3 className="font-serif font-semibold text-lg text-white mb-4">Subject details</h3>
                  {SUBJECTS.map((subject) => {
                    const total = subject.chapters.length;
                    let done = 0;
                    subject.chapters.forEach((_, idx) => {
                      if (getItemState(subject.id, "chapters", idx).reviewed) done++;
                    });
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                    return (
                      <div key={subject.id} className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-serif font-medium text-white text-sm flex items-center gap-2">
                            <span>{subject.icon}</span>
                            <span>{subject.name}</span>
                          </span>
                          <span className="font-mono text-xs text-[#93A0BD]">{pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-[#161D2E] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${
                              pct === 100 ? "bg-[#4ADE80]" : "bg-amber-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* --- SETUP GUIDE (At bottom of page) --- */}
            <section id="guide-section" className="mt-14 pt-9 border-t border-neutral-800/40">
              <button
                onClick={() => setGuideOpen((o) => !o)}
                className="w-full flex items-center justify-between text-left cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className={`transition-transform duration-300 ${guideOpen ? "rotate-180" : ""}`}>
                    <ChevronDown className="w-5 h-5 text-amber-400" />
                  </div>
                  <h3 className="font-serif font-semibold text-xl text-white">How to edit &amp; publish notes</h3>
                  <span className="text-[10.5px] font-semibold text-amber-400 bg-amber-400/10 rounded-full px-2.5 py-0.5 uppercase tracking-wider">
                    Read Once
                  </span>
                </div>
              </button>

              {guideOpen && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6 animate-fade-in">
                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <span className="font-mono text-[11px] text-amber-400 uppercase tracking-wider block mb-2">01 — Adding subjects</span>
                    <h4 className="font-semibold text-white mb-1.5">Edit <code>SUBJECTS</code> list</h4>
                    <p className="text-xs text-[#93A0BD] leading-relaxed">
                      Copy any subject block inside the constant, update its ID, title, emoji icon, and topics.
                    </p>
                  </div>

                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <span className="font-mono text-[11px] text-amber-400 uppercase tracking-wider block mb-2">02 — Attaching resources</span>
                    <h4 className="font-semibold text-white mb-1.5">Drop summaries or images</h4>
                    <p className="text-xs text-[#93A0BD] leading-relaxed">
                      Upload multiple images or PDFs directly inside chapters. Previews load instantly and are re-orderable.
                    </p>
                  </div>

                  <div className="bg-[#101623] border border-neutral-800 rounded-xl p-5">
                    <span className="font-mono text-[11px] text-amber-400 uppercase tracking-wider block mb-2">03 — Writing summaries</span>
                    <h4 className="font-semibold text-white mb-1.5">Autosaves while typing</h4>
                    <p className="text-xs text-[#93A0BD] leading-relaxed">
                      No attachments? Write notes inside the text box. Word counts update dynamically and save locally.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </main>
        </div>
      )}

      {/* --- COMMAND PALETTE (⌘K) MODAL --- */}
      <CommandPalette
        isOpen={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        subjects={SUBJECTS}
        onSelect={handleCmdkSelect}
        appState={appState}
      />

      {/* --- KEYBOARD SHORTCUTS SHEET MODAL --- */}
      <KeyboardShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* --- RE-ORDERABLE FILE LIGHTBOX VIEWER --- */}
      {lightboxOpen && lightboxFiles.length > 0 && (
        <div
          className="fixed inset-0 z-[400] bg-black/90 backdrop-blur-md flex flex-col justify-between p-6 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          {/* Header controls */}
          <div className="flex items-center justify-between z-10">
            <div className="text-xs text-[#93A0BD] font-mono">
              {lightboxFiles[lightboxIndex].name}
            </div>
            <button
              onClick={() => setLightboxOpen(false)}
              className="px-3.5 py-1.5 rounded-lg border border-neutral-800 bg-[#101623] text-xs text-[#93A0BD] hover:text-white transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Central image or PDF frame */}
          <div className="flex-1 flex items-center justify-center p-4">
            {lightboxFiles[lightboxIndex].type === "pdf" ? (
              <embed src={lightboxFiles[lightboxIndex].data} className="w-full max-w-4xl h-[70vh] rounded-lg border border-neutral-800 bg-neutral-900" />
            ) : (
              <img src={lightboxFiles[lightboxIndex].data} alt="Lightbox view" className="max-w-full max-h-[75vh] object-contain rounded-lg" />
            )}
          </div>

          {/* Gallery navigation controls */}
          <div className="flex items-center justify-between text-xs text-[#5B6483] z-10 max-w-md mx-auto w-full">
            <button
              onClick={() => setLightboxIndex((p) => (p - 1 + lightboxFiles.length) % lightboxFiles.length)}
              className="px-4 py-2 bg-[#101623] rounded-lg border border-neutral-800 hover:text-white"
            >
              Prev
            </button>
            <span className="font-mono text-white font-medium">
              {lightboxIndex + 1} / {lightboxFiles.length}
            </span>
            <button
              onClick={() => setLightboxIndex((p) => (p + 1) % lightboxFiles.length)}
              className="px-4 py-2 bg-[#101623] rounded-lg border border-neutral-800 hover:text-white"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* --- INLINE FILE DELETION COMFIRMATION POPOVER --- */}
      {confirmDeleteId && confirmDeleteAnchor && (
        <div
          className="fixed z-[450] bg-[#161D2E] border border-neutral-800/80 rounded-xl p-4.5 w-56 shadow-2xl animate-[kbd-zoom_0.15s_cubic-bezier(0.16,1,0.3,1)_forwards]"
          style={{
            left: `${Math.max(10, Math.min(confirmDeleteAnchor.getBoundingClientRect().right - 224, window.innerWidth - 234))}px`,
            top: `${confirmDeleteAnchor.getBoundingClientRect().bottom + window.scrollY + 8}px`
          }}
        >
          <p className="text-xs text-[#EEF0F4] leading-relaxed mb-3">
            Remove this file? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmDeleteId(null)}
              className="flex-1 py-1.5 rounded-lg border border-neutral-800 bg-[#101623] text-[11px] text-[#93A0BD] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => handleRemoveAttachment(confirmDeleteId)}
              className="flex-1 py-1.5 rounded-lg bg-red-500 text-[11px] font-bold text-white cursor-pointer"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {/* --- GLOBAL STACKED TOAST NOTIFICATIONS --- */}
      <ToastStack toasts={toasts} onRemove={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
    </>
  );

  // --- Clock formatting utility ---
  function formatMMSS(totalSeconds: number): string {
    const s = Math.max(0, Math.round(totalSeconds));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  function startPauseFocusTimer() {
    audioEngine.play("key");
    setFocusRunning((r) => !r);
  }

  function resetFocusTimer() {
    audioEngine.play("key");
    setFocusRunning(false);
    setFocusPhase("focus");
    setFocusTimeLeft(25 * 60);
  }
}
