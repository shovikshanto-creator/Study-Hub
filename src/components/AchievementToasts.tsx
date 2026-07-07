/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { AlertCircle, CheckCircle } from "lucide-react";

export interface ToastItem {
  id: string;
  message: string;
  type?: "default" | "danger" | "achievement";
  achievementIcon?: string;
  achievementTitle?: string;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}

export default function ToastStack({ toasts, onRemove }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-7 left-1/2 -translate-x-1/2 z-[250] flex flex-col-reverse gap-2.5 items-center w-[90%] max-w-[400px]">
      {toasts.map((toast) => {
        if (toast.type === "achievement") {
          return (
            <div
              key={toast.id}
              onClick={() => onRemove(toast.id)}
              className="w-full bg-gradient-to-br from-[#161D2E] to-[#0B0F19] text-white border border-amber-500/35 p-4.5 rounded-2xl flex items-center gap-4 cursor-pointer shadow-[0_20px_50px_-12px_rgba(237,170,69,0.3)] animate-[toast-slide-up_0.35s_cubic-bezier(0.34,1.56,0.64,1)_forwards]"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center text-lg shrink-0">
                {toast.achievementIcon || "🏆"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-semibold text-amber-400/95 uppercase tracking-wider">
                  Achievement unlocked
                </div>
                <div className="text-[13px] font-bold text-white truncate mt-0.5">
                  {toast.achievementTitle || toast.message}
                </div>
              </div>
            </div>
          );
        }

        const isDanger = toast.type === "danger";

        return (
          <div
            key={toast.id}
            onClick={() => onRemove(toast.id)}
            className="flex items-center gap-3 bg-neutral-100 hover:bg-white text-neutral-900 px-5 py-3.5 rounded-xl text-[13.5px] font-semibold shadow-2xl cursor-pointer w-full select-none animate-[toast-slide-up_0.32s_cubic-bezier(0.34,1.56,0.64,1)_forwards]"
          >
            <div
              className={`w-2 h-2 rounded-full shrink-0 ${
                isDanger ? "bg-red-500" : "bg-[#4ADE80]"
              }`}
            />
            <span className="flex-1 truncate">{toast.message}</span>
          </div>
        );
      })}

      <style>{`
        @keyframes toast-slide-up {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
