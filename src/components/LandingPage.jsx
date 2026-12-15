import React, { useEffect, useState } from 'react';
import { MaterialIcon } from './SharedUI';

const FULL_GREETING = 'welcome buddy!';

export default function LandingPage({ onContinue }) {
  const [arrived, setArrived] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [typingDone, setTypingDone] = useState(false);

  useEffect(() => {
    const arriveTimer = window.setTimeout(() => {
      setArrived(true);
    }, 2100);
    return () => window.clearTimeout(arriveTimer);
  }, []);

  useEffect(() => {
    if (!arrived) return undefined;
    let idx = 0;
    const typeTimer = window.setInterval(() => {
      idx += 1;
      setTypedText(FULL_GREETING.slice(0, idx));
      if (idx >= FULL_GREETING.length) {
        window.clearInterval(typeTimer);
        setTypingDone(true);
      }
    }, 95);
    return () => window.clearInterval(typeTimer);
  }, [arrived]);

  return (
    <div className="min-h-[100dvh] w-full auth-3d-stage flex flex-col justify-between overflow-hidden relative pb-safe">
      <div className="auth-3d-grid" aria-hidden="true" />
      <div className="auth-3d-lines-layer" aria-hidden="true">
        <span className="auth-line auth-line-orange auth-line-1" />
        <span className="auth-line auth-line-blue auth-line-2" />
        <span className="auth-line auth-line-orange auth-line-3" />
        <span className="auth-line auth-line-blue auth-line-4" />
        <span className="auth-line auth-line-orange auth-line-5" />
      </div>

      {/* Top gradient accent */}
      <div className="h-1.5 w-full bg-purple-pink-gradient relative z-10 shrink-0" />

      {/* Center Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 text-center">
        {/* Brand pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-white mb-6 sm:mb-8">
          <span className="h-6 w-6 rounded-lg bg-purple-pink-gradient flex items-center justify-center">
            <MaterialIcon name="track_changes" className="text-[15px]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide">
            g2r2 folks
          </span>
        </div>

        {/* Walking & Waving Video Stage */}
        <div className="relative w-full max-w-md min-h-[190px] sm:min-h-[240px] flex items-end justify-center overflow-visible">
          {/* Ground shadow */}
          <div
            className={`robo-shadow ${arrived ? 'robo-shadow--settled' : ''}`}
            aria-hidden="true"
          />

          {/* Video Character */}
          <div className={`robo-walker ${arrived ? 'robo-walker--arrived' : ''}`}>
            <video
              src="/icons/landing%20video.mp4"
              autoPlay
              muted
              loop
              playsInline
              className="w-44 h-44 sm:w-56 sm:h-56 object-contain rounded-2xl border-2 border-purple-400/50 bg-[#14072b]/60 shadow-[0_14px_34px_rgba(109,40,217,0.45)]"
            />
          </div>
        </div>

        {/* Digital Game-Style Typewriter Box below Robo */}
        <div className="mt-5 sm:mt-6 w-full max-w-sm">
          <div className="rounded-xl bg-[#0F1028]/90 border-2 border-purple-400/70 shadow-[0_0_24px_rgba(168,85,247,0.35)] px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex items-center justify-center gap-2 font-mono text-base sm:text-xl font-bold tracking-[0.14em] uppercase text-[#67E8F9] min-h-[28px]">
              <span>{typedText}</span>
              <span
                className={`inline-block w-2.5 h-5 bg-[#34D399] ${
                  typingDone ? 'animate-pulse' : 'robo-cursor-blink'
                }`}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 sm:mt-7">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-2 rounded-xl bg-purple-pink-gradient text-white px-6 py-3 text-sm sm:text-base font-bold shadow-lg hover:opacity-95 active:scale-[0.98] transition"
          >
            <span>Get Started</span>
            <MaterialIcon name="arrow_forward" className="text-[19px]" />
          </button>
        </div>
      </main>

      <footer className="relative z-10 text-center pb-4 px-4 text-[11px] text-white/60">
        SkillTrack Learning Platform
      </footer>
    </div>
  );
}
