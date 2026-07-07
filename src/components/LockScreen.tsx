/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Lock, ArrowRight } from "lucide-react";
import { audioEngine } from "./AudioEngine";

interface LockScreenProps {
  onUnlock: () => void;
}

const SITE_PASSWORD = "7891m789";
const UNLOCK_KEY = "studyhub_unlocked_v1";

export default function LockScreen({ onUnlock }: LockScreenProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem(UNLOCK_KEY) === "1") {
      setUnlocked(true);
      onUnlock();
    } else {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [onUnlock]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (password === SITE_PASSWORD) {
      sessionStorage.setItem(UNLOCK_KEY, "1");
      audioEngine.play("chime");
      setUnlocked(true);
      onUnlock();
    } else {
      setError(true);
      setPassword("");
      setShaking(true);
      audioEngine.play("notify");
      inputRef.current?.focus();
      setTimeout(() => setShaking(false), 400);
    }
  };

  if (unlocked) return null;

  return (
    <div className="fixed inset-0 z-500 bg-[#080B12] flex items-center justify-center p-6">
      {/* Background glow effects */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_900px_500px_at_50%_0%,rgba(237,170,69,0.12),transparent_60%)]" />

      <div className="relative z-10 w-full max-w-[380px] bg-[#0B0F19] border border-neutral-800/60 rounded-2xl p-9 text-center shadow-2xl animate-fade-in">
        <div className="w-13 h-13 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto mb-5 animate-bounce-slow">
          <Lock className="w-6 h-6" strokeWidth={1.8} />
        </div>

        <h2 className="font-serif text-2xl font-semibold mb-2 text-white">Command</h2>
        <p className="text-sm text-[#93A0BD] leading-relaxed mb-6">
          This is a private study hub. Enter the password to continue.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            ref={inputRef}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(false);
            }}
            placeholder="Password"
            autoComplete="off"
            className={`w-full bg-[#161D2E] border border-neutral-800 rounded-xl px-4 py-3 text-base text-white text-center tracking-widest outline-none focus:border-amber-500/65 focus:ring-4 focus:ring-amber-500/10 transition-all ${
              shaking ? "animate-shake" : ""
            }`}
          />

          <div
            className={`text-xs text-red-400 mt-1.5 h-4 transition-opacity duration-200 ${
              error ? "opacity-100" : "opacity-0"
            }`}
          >
            That's not it — try again.
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-[#080B12] hover:shadow-[0_8px_20px_-6px_rgba(237,170,69,0.5)] active:scale-95 transition-all cursor-pointer"
          >
            Enter <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      <style>{`
        .animate-bounce-slow {
          animation: float-bounce 3s ease-in-out infinite;
        }
        @keyframes float-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        .animate-fade-in {
          animation: fade-up-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes fade-up-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-shake {
          animation: shake-anim 0.4s ease;
        }
        @keyframes shake-anim {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(3px); }
        }
      `}</style>
    </div>
  );
}
