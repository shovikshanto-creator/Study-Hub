/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcuts = [
    { label: "Search everything", keys: ["⌘", "K"] },
    { label: "Jump to all subjects", keys: ["G", "S"] },
    { label: "Jump to progress", keys: ["G", "P"] },
    { label: "Go back / close / exit focus", keys: ["Esc"] },
    { label: "Show shortcuts menu", keys: ["?"] },
  ];

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/75 backdrop-blur-md flex items-center justify-center p-6 animate-[kbd-fade_0.25s_ease]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] bg-[#0B0F19] border border-neutral-800 rounded-2xl p-[30px] shadow-2xl animate-[kbd-zoom_0.28s_cubic-bezier(0.16,1,0.3,1)]">
        <h3 className="font-serif text-xl font-semibold mb-5 text-white">Keyboard shortcuts</h3>
        <div className="divide-y divide-neutral-800/60">
          {shortcuts.map((shortcut) => (
            <div
              key={shortcut.label}
              className="flex items-center justify-between py-3.5 text-[13.5px] text-[#93A0BD]"
            >
              <span>{shortcut.label}</span>
              <div className="flex gap-1.5">
                {shortcut.keys.map((key) => (
                  <kbd
                    key={key}
                    className="font-mono text-[11px] bg-[#161D2E] border border-neutral-800 rounded-lg px-2.5 py-1 text-white shadow-[0_2px_0_#1C2436] font-semibold"
                  >
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes kbd-fade {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes kbd-zoom {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
