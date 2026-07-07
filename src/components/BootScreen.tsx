/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { Subject } from "../types";

interface BootScreenProps {
  subjects: Subject[];
  onDone: () => void;
}

export default function BootScreen({ subjects, onDone }: BootScreenProps) {
  const [text, setText] = useState("Loading study hub");
  const [percent, setPercent] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    // Reduced motion support
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      onDone();
      return;
    }

    const totalEntries = subjects.reduce(
      (acc, s) => acc + s.chapters.length + s.personalNotes.length,
      0
    );

    // Speed ramp for the progress bar
    const interval = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.floor(Math.random() * 15) + 5;
      });
    }, 80);

    const t1 = setTimeout(() => {
      setText(`${subjects.length} subjects · ${totalEntries} entries indexed`);
    }, 350);

    const t2 = setTimeout(() => {
      setIsDone(true);
      const t3 = setTimeout(() => {
        onDone();
      }, 600); // match transition out
      return () => clearTimeout(t3);
    }, 850);

    return () => {
      clearInterval(interval);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [subjects, onDone]);

  return (
    <div
      className={`fixed inset-0 z-[900] bg-[#080B12] flex flex-col items-center justify-center gap-5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isDone ? "opacity-0 invisible pointer-events-none" : "opacity-100 visible"
      }`}
    >
      <svg
        className="w-11 h-9 select-none pointer-events-none"
        viewBox="0 0 64 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          className="stroke-amber-400 draw-path"
          d="M32 8C27 5 19 3.5 11 4C6.5 4.3 3.5 5.6 2 6.8V38C3.5 37 6.5 35.7 11 35.3C19 34.7 27 36 32 39C37 36 45 34.7 53 35.3C57.5 35.7 60.5 37 62 38V6.8C60.5 5.6 57.5 4.3 53 4C45 3.5 37 5 32 8Z"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 210,
            strokeDashoffset: 0,
            animation: "boot-draw 1.2s cubic-bezier(0.16,1,0.3,1) forwards",
          }}
        />
        <path
          className="stroke-amber-400 draw-path-center"
          d="M32 8V39"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{
            strokeDasharray: 32,
            strokeDashoffset: 0,
            animation: "boot-draw 0.8s cubic-bezier(0.16,1,0.3,1) 0.3s forwards",
          }}
        />
      </svg>

      <div className="font-mono text-xs tracking-widest text-[#93A0BD] flex items-center gap-2.5 uppercase select-none">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
        <span>{text}</span>
      </div>

      <div className="w-48 h-0.5 bg-[#161D2E] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-amber-200 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>

      <style>{`
        @keyframes boot-draw {
          from {
            stroke-dashoffset: 210;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}
