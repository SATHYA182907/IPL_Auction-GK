"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { VirtualIplLogo } from "@/components/franchise/FranchiseCrest";

export function CinematicIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadyPlayed = sessionStorage.getItem("vipl_intro_seen");
    if (prefersReduced || alreadyPlayed) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => setVisible(true));
    const timer = window.setTimeout(() => {
      sessionStorage.setItem("vipl_intro_seen", "1");
      setVisible(false);
    }, 1850);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    sessionStorage.setItem("vipl_intro_seen", "1");
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050B19] overflow-hidden"
          aria-label="Virtual IPL broadcast intro"
        >
          {/* Animated Stadium Floodlight Beams */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: [0, 0.9, 0.55], scale: [0.85, 1.15, 1.05] }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 20% 15%, rgba(59,130,246,0.28), transparent 45%), radial-gradient(circle at 80% 15%, rgba(245,196,81,0.24), transparent 45%)",
            }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="relative flex flex-col items-center gap-4"
          >
            <div className="relative p-6 rounded-3xl border border-[#F5C451]/30 bg-[#09152B]/80 shadow-[0_0_80px_rgba(37,99,235,0.35)]">
              <VirtualIplLogo className="scale-125" />
            </div>
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "220px", opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.7, ease: "easeOut" }}
              className="h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#F5C451] to-transparent"
            />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45, duration: 0.5 }}
              className="text-xs uppercase tracking-[0.32em] text-[#A9B8D0]"
            >
              10 Franchises • Live Broadcast Simulation
            </motion.p>
          </motion.div>

          <button
            type="button"
            onClick={dismiss}
            className="absolute bottom-8 right-8 rounded-full border border-[rgba(148,163,184,0.25)] bg-[#101E38]/80 px-4 py-1.5 text-xs font-medium text-[#A9B8D0] hover:text-white hover:border-[#F5C451]/50 transition-colors"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
