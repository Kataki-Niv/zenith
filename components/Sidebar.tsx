"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type React from "react";
import {
  Activity,
  BarChart3,
  Trash2,
  Landmark,
  Home,
  Zap,
} from "lucide-react";
import { ZENITH_SERVICES, type ZenithService } from "@/lib/services";

const SERVICE_ICONS: Record<ZenithService["id"], React.ReactNode> = {
  service1: <Activity size={18} />,
  service2: <Landmark size={18} />,
  service3: <BarChart3 size={18} />,
  service4: <Home size={18} />,
  service5: <Zap size={18} />,
};

const ZENITH_LOCAL_STORAGE_KEYS = [
  "service1Data",
  "service2Data",
  "photonHunterData",
] as const;

const ZENITH_SESSION_STORAGE_KEYS = [
  "fsResult",
  "fsInput",
  "rooftop_hw",
] as const;

export default function Sidebar() {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [clearMessage, setClearMessage] = useState("");

  const isActive = (path: string) => pathname === path;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const clearZenithData = () => {
    if (typeof window === "undefined") return;

    ZENITH_LOCAL_STORAGE_KEYS.forEach((key) => {
      window.localStorage.removeItem(key);
    });
    ZENITH_SESSION_STORAGE_KEYS.forEach((key) => {
      window.sessionStorage.removeItem(key);
    });

    setShowClearDialog(false);
    setClearMessage("All Zenith project data has been cleared.");

    window.setTimeout(() => {
      window.location.reload();
    }, 650);
  };

  const baseClasses =
    "relative flex items-center gap-3 px-4 py-3 rounded-lg transition group";

  const activeClasses =
    "text-[#22D3EE] bg-[#0A2A35]";

  const inactiveClasses =
    "text-[#F3F4F4]/70 hover:bg-[#0A2A35]";

  const clearDialog =
    isMounted && showClearDialog
      ? createPortal(
          <div className="fixed inset-0 z-[1000] flex min-h-dvh items-center justify-center bg-black/70 px-4 py-6">
            <div className="w-full max-w-md rounded-2xl border border-[#5F9598]/25 bg-[#061116] p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-[#F3F4F4]">
                Clear all Zenith project data?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#F3F4F4]/70">
                This will remove saved user/project data and return services to
                their clean/default states. Built-in demo and fallback scenarios
                will remain available.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowClearDialog(false)}
                  className="rounded-lg border border-[#5F9598]/25 px-4 py-2 text-sm font-semibold text-[#F3F4F4]/80 transition hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={clearZenithData}
                  className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400"
                >
                  Clear Data
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
    <aside
      className="
        w-64
        h-screen
        bg-[#020B10]
        border-r border-[#5F9598]/20
        px-6 py-8
      "
    >
      <h2 className="text-sm uppercase tracking-wider text-[#F3F4F4]/60 mb-6">
        Command Center
      </h2>

      <nav className="flex flex-col gap-2">

        {ZENITH_SERVICES.map((service) => (
          <Link
            key={service.id}
            href={service.href}
            className={`${baseClasses} ${
              isActive(service.href) ? activeClasses : inactiveClasses
            }`}
            aria-current={isActive(service.href) ? "page" : undefined}
          >
            {isActive(service.href) && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 bg-cyan-400 rounded-full" />
            )}

            {SERVICE_ICONS[service.id]}
            <span>{service.name}</span>
          </Link>
        ))}

      </nav>

      <div className="mt-8 border-t border-[#5F9598]/20 pt-5">
        <button
          type="button"
          onClick={() => setShowClearDialog(true)}
          className="flex w-full items-center gap-3 rounded-lg border border-red-400/15 px-4 py-3 text-left text-sm text-red-100/70 transition hover:border-red-300/30 hover:bg-red-500/10 hover:text-red-100"
        >
          <Trash2 size={16} />
          <span>Clear Zenith Data</span>
        </button>
        {clearMessage && (
          <p className="mt-3 text-xs leading-relaxed text-emerald-200/80">
            {clearMessage}
          </p>
        )}
      </div>
    </aside>
    {clearDialog}
    </>
  );
}
