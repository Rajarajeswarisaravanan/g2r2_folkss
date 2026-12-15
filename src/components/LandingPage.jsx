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

        {/* Walking & Waving Robo-Boy Stage */}
        <div className="relative w-full max-w-md h-48 sm:h-56 flex items-end justify-center overflow-visible">
          {/* Ground shadow */}
          <div
            className={`robo-shadow ${arrived ? 'robo-shadow--settled' : ''}`}
            aria-hidden="true"
          />

          {/* Robo-Boy Character */}
          <div className={`robo-walker ${arrived ? 'robo-walker--arrived' : ''}`}>
            <svg
              viewBox="0 0 180 200"
              className="w-36 h-40 sm:w-44 sm:h-48 drop-shadow-[0_12px_24px_rgba(109,40,217,0.45)]"
              role="img"
              aria-label="Animated robot buddy walking in and waving"
            >
              {/* Antenna */}
              <line x1="90" y1="18" x2="90" y2="34" stroke="#C084FC" strokeWidth="4" strokeLinecap="round" />
              <circle cx="90" cy="14" r="6" fill="#F472B6" className="robo-antenna-glow" />

              {/* Head */}
              <rect x="52" y="34" width="76" height="54" rx="16" fill="#F8FAFC" stroke="#A855F7" strokeWidth="3.5" />
              {/* Cap / Boy Hair Visor */}
              <path
                d="M52 50 C52 34, 68 28, 90 28 C112 28, 128 34, 128 50 L128 45 C115 38, 65 38, 52 45 Z"
                fill="#7C3AED"
              />
              {/* Digital Face Screen */}
              <rect x="61" y="47" width="58" height="30" rx="9" fill="#1E1B4B" />
              {/* Eyes */}
              <circle cx="77" cy="62" r="5" fill="#38BDF8" />
              <circle cx="103" cy="62" r="5" fill="#38BDF8" />
              {/* Smile */}
              <path
                d="M81 70 Q90 76 99 70"
                fill="none"
                stroke="#34D399"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* Neck */}
              <rect x="82" y="88" width="16" height="8" rx="3" fill="#94A3B8" />

              {/* Torso */}
              <rect x="56" y="96" width="68" height="54" rx="14" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="3.5" />
              {/* Chest Badge */}
              <rect x="72" y="108" width="36" height="22" rx="6" fill="#312E81" />
              <circle cx="82" cy="119" r="3.5" fill="#F472B6" />
              <rect x="90" y="116" width="12" height="6" rx="2" fill="#38BDF8" />

              {/* Left Arm (stationary/subtle swing) */}
              <g className={arrived ? '' : 'robo-arm-walk-left'}>
                <rect x="36" y="100" width="16" height="38" rx="8" fill="#E2E8F0" stroke="#7C3AED" strokeWidth="2.5" />
                <circle cx="44" cy="140" r="7" fill="#C084FC" />
              </g>

              {/* Right Arm (waves once arrived!) */}
              <g
                className={arrived ? 'robo-arm-wave' : 'robo-arm-walk-right'}
                style={{ transformOrigin: '132px 106px' }}
              >
                <rect x="128" y="100" width="16" height="38" rx="8" fill="#E2E8F0" stroke="#7C3AED" strokeWidth="2.5" />
                <circle cx="136" cy="140" r="7" fill="#F472B6" />
              </g>

              {/* Left Leg */}
              <g
                className={arrived ? '' : 'robo-leg-left'}
                style={{ transformOrigin: '74px 150px' }}
              >
                <rect x="66" y="150" width="16" height="30" rx="7" fill="#CBD5E1" stroke="#6D28D9" strokeWidth="2.5" />
                <rect x="61" y="175" width="24" height="11" rx="5" fill="#7C3AED" />
              </g>

              {/* Right Leg */}
              <g
                className={arrived ? '' : 'robo-leg-right'}
                style={{ transformOrigin: '106px 150px' }}
              >
                <rect x="98" y="150" width="16" height="30" rx="7" fill="#CBD5E1" stroke="#6D28D9" strokeWidth="2.5" />
                <rect x="95" y="175" width="24" height="11" rx="5" fill="#7C3AED" />
              </g>
            </svg>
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
