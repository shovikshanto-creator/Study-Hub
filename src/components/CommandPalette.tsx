/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { Subject, SearchItem, AppState } from "../types";
import { audioEngine } from "./AudioEngine";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  onSelect: (subjectId: string, kind?: "chapters" | "personalNotes", index?: number) => void;
  appState: AppState;
}

export default function CommandPalette({
  isOpen,
  onClose,
  subjects,
  onSelect,
  appState,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Focus input on mount
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Handle global shortcuts to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Build searchable flat items index
  const items: SearchItem[] = [];
  subjects.forEach((subject) => {
    // Add Subject
    items.push({
      type: "subject",
      subjectId: subject.id,
      title: subject.name,
      sub: `${subject.chapters.length} chapters · ${subject.personalNotes.length} notes`,
      icon: subject.icon,
      status: "",
    });

    // Add Chapters
    subject.chapters.forEach((chapter, idx) => {
      const key = `${subject.id}::chapters::${idx}`;
      const itemState = appState[key];
      const reviewed = itemState?.reviewed || false;
      const progress = itemState?.text || itemState?.files?.length > 0 || !!chapter.file;

      items.push({
        type: "chapter",
        subjectId: subject.id,
        kind: "chapters",
        index: idx,
        title: chapter.title,
        sub: `${subject.name} · Chapter`,
        icon: subject.icon,
        status: reviewed ? "done" : progress ? "progress" : "",
      });
    });

    // Add Personal Notes
    subject.personalNotes.forEach((note, idx) => {
      const key = `${subject.id}::personalNotes::${idx}`;
      const itemState = appState[key];
      const reviewed = itemState?.reviewed || false;
      const progress = itemState?.text || itemState?.files?.length > 0 || !!note.file;

      items.push({
        type: "note",
        subjectId: subject.id,
        kind: "personalNotes",
        index: idx,
        title: note.title,
        sub: `${subject.name} · Personal note`,
        icon: subject.icon,
        status: reviewed ? "done" : progress ? "progress" : "",
      });
    });
  });

  const filteredItems = query.trim()
    ? items.filter((item) =>
        item.title.toLowerCase().includes(query.toLowerCase().trim())
      )
    : items.filter((item) => item.type === "subject"); // Default display subjects on empty search

  const finalResults = filteredItems.slice(0, 30);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, finalResults.length - 1));
      scrollIntoView();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
      scrollIntoView();
    } else if (e.key === "Enter") {
      e.preventDefault();
      triggerSelect(selectedIndex);
    }
  };

  const scrollIntoView = () => {
    setTimeout(() => {
      const activeEl = resultsRef.current?.querySelector(".cmdk-item-active");
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }, 20);
  };

  const triggerSelect = (index: number) => {
    const item = finalResults[index];
    if (item) {
      audioEngine.play("page");
      onSelect(item.subjectId, item.kind, item.index);
      onClose();
    }
  };

  const highlightMatch = (text: string, search: string) => {
    if (!search.trim()) return <span>{text}</span>;
    const matchIndex = text.toLowerCase().indexOf(search.toLowerCase().trim());
    if (matchIndex === -1) return <span>{text}</span>;

    const before = text.substring(0, matchIndex);
    const match = text.substring(matchIndex, matchIndex + search.trim().length);
    const after = text.substring(matchIndex + search.trim().length);

    return (
      <span>
        {before}
        <mark className="bg-amber-400/20 text-amber-400 rounded-xs px-0.5">{match}</mark>
        {after}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-md flex items-start justify-center p-[12vh_20px_20px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[600px] bg-[#0B0F19] border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-[cmdk-in_0.25s_cubic-bezier(0.16,1,0.3,1)]"
        onKeyDown={handleKeyDown}
      >
        {/* Input Bar */}
        <div className="flex items-center gap-3.5 px-5 py-4 border-b border-neutral-800/80">
          <Search className="w-5 h-5 text-[#5B6483] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search subjects, chapters, notes…"
            autoComplete="off"
            spellCheck="false"
            className="flex-1 bg-transparent border-none outline-none text-white placeholder-[#5B6483] text-base"
          />
          <span className="font-mono text-[10.5px] text-[#5B6483] border border-neutral-800 rounded-md px-2 py-1 leading-none select-none">
            ESC
          </span>
        </div>

        {/* Results Container */}
        <div ref={resultsRef} className="max-h-[50vh] overflow-y-auto p-2 scrollbar-none">
          {!query.trim() && (
            <div className="text-[10.5px] uppercase tracking-wider text-[#5B6483] font-semibold px-3.5 py-2.5">
              Jump to a subject
            </div>
          )}

          {finalResults.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5B6483]">
              No matches for "{query}"
            </div>
          ) : (
            finalResults.map((item, idx) => {
              const isActive = idx === selectedIndex;
              return (
                <div
                  key={`${item.subjectId}-${item.kind || "subj"}-${item.index || 0}`}
                  onClick={() => triggerSelect(idx)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3.5 p-3 rounded-xl cursor-pointer transition-colors ${
                    isActive ? "cmdk-item-active bg-[#1C2436]" : "hover:bg-[#161D2E]/40"
                  }`}
                >
                  {/* Icon */}
                  <div className="w-8 h-8 rounded-lg bg-[#161D2E] border border-neutral-800 flex items-center justify-center text-lg shrink-0">
                    {item.icon}
                  </div>

                  {/* Text Details */}
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-medium text-white truncate">
                      {highlightMatch(item.title, query)}
                    </div>
                    <div className="text-[11.5px] text-[#5B6483] mt-0.5 truncate">
                      {item.sub}
                    </div>
                  </div>

                  {/* Status Indicator */}
                  {item.status && (
                    <div
                      className={`w-[7px] h-[7px] rounded-full shrink-0 ${
                        item.status === "done"
                          ? "bg-[#4ADE80] shadow-[0_0_10px_rgba(74,222,128,0.6)]"
                          : "bg-amber-400 shadow-[0_0_10px_rgba(237,170,69,0.6)] animate-pulse"
                      }`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Command Palette Footer */}
        <div className="flex items-center gap-4 border-t border-neutral-800/80 p-3 text-[11px] text-[#5B6483] select-none font-medium">
          <div className="flex items-center gap-1">
            <kbd className="font-mono bg-[#161D2E] border border-neutral-800 rounded px-1.5 py-0.5 text-white">
              ↑
            </kbd>
            <kbd className="font-mono bg-[#161D2E] border border-neutral-800 rounded px-1.5 py-0.5 text-white">
              ↓
            </kbd>
            <span>navigate</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="font-mono bg-[#161D2E] border border-neutral-800 rounded px-1.5 py-0.5 text-white">
              ↵
            </kbd>
            <span>open</span>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <kbd className="font-mono bg-[#161D2E] border border-neutral-800 rounded px-1.5 py-0.5 text-white">
              esc
            </kbd>
            <span>close</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes cmdk-in {
          from { opacity: 0; transform: translateY(-14px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
