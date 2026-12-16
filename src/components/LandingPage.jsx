import React, { useEffect, useState } from 'react';
import { MaterialIcon } from './SharedUI';

const TAGLINE = 'Plan. Track. Achieve.';

function BullseyeLogo({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#FFFFFF" />
      <circle cx="24" cy="24" r="18" fill="#F97316" />
      <circle cx="24" cy="24" r="12.5" fill="#FFFFFF" />
      <circle cx="24" cy="24" r="7" fill="#EA580C" />
      <circle cx="24" cy="24" r="2.8" fill="#FFFFFF" />
      {/* Blue dart arrow */}
      <path
        d="M25 23 L39 9 M39 9 L34 9 M39 9 L39 14"
        stroke="#0EA5E9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <polygon points="36,6 42,6 39,11" fill="#38BDF8" />
    </svg>
  );
}

export default function LandingPage({ onContinue }) {
  const [typedText, setTypedText] = useState('');
  const [typingDone, setTypingDone] = useState(false);

  useEffect(() => {
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setTypedText(TAGLINE.slice(0, idx));
      if (idx >= TAGLINE.length) {
        window.clearInterval(timer);
        setTypingDone(true);
      }
    }, 85);
    return () => window.clearInterval(timer);
  }, []);

  const features = [
    { icon: 'track_changes', label: 'Set Goals', color: 'text-orange-400' },
    { icon: 'bar_chart', label: 'Track Progress', color: 'text-sky-400' },
    { icon: 'menu_book', label: 'Learn Smart', color: 'text-cyan-300' },
    { icon: 'emoji_events', label: 'Achieve More', color: 'text-amber-400' },
  ];

  return (
    <div className="landing-navy-stage min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden relative pb-safe text-white">
      {/* Decorative Corner Waves & Subtle Glows */}
      <div className="landing-glow-center" aria-hidden="true" />
      <svg
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 right-0 w-56 sm:w-80 md:w-[420px] h-28 sm:h-40 opacity-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="topWaveOrange" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id="topWaveBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <path d="M110,0 C190,75 290,95 400,65 L400,0 Z" fill="url(#topWaveOrange)" opacity="0.88" />
        <path d="M180,0 C250,95 330,130 400,115 L400,0 Z" fill="url(#topWaveBlue)" opacity="0.45" />
      </svg>

      <svg
        viewBox="0 0 1200 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-16 sm:h-24 opacity-95"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="botWaveOrange" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F97316" />
            <stop offset="55%" stopColor="#FB923C" stopOpacity="0.35" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
          <linearGradient id="botWaveBlue" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="transparent" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>
        <path d="M0,70 C240,25 460,135 820,135 L0,160 Z" fill="url(#botWaveOrange)" />
        <path d="M360,145 C680,120 960,55 1200,85 L1200,160 L360,160 Z" fill="url(#botWaveBlue)" />
      </svg>

      {/* Top Brand Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-2.5 sm:pt-3.5 flex items-center justify-between shrink-0">
        <div className="inline-flex items-center gap-2">
          <BullseyeLogo className="w-7 h-7 sm:w-9 sm:h-9 drop-shadow-[0_4px_12px_rgba(249,115,22,0.45)] shrink-0" />
          <div className="relative">
            <span className="font-brush text-xl sm:text-2xl font-bold tracking-normal text-white">
              g2r2 Folks
            </span>
            <svg
              viewBox="0 0 120 10"
              className="w-full h-1.5 sm:h-2 -mt-0.5 text-orange-400"
              aria-hidden="true"
            >
              <path
                d="M2,7 Q60,1 118,5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <MaterialIcon name="auto_awesome" className="text-[15px] sm:text-[17px] text-amber-300" />
        </div>
      </header>

      {/* Main Responsive Center Stage */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-2 flex flex-col items-center justify-evenly sm:justify-center text-center min-h-0">
        {/* Hero Headline */}
        <div className="space-y-1">
          <div className="inline-flex items-center justify-center gap-2 sm:gap-3 relative">
            <h1 className="font-brush text-5xl sm:text-5xl md:text-5xl font-bold tracking-normal leading-none">
              <span className="text-white">Hey </span>
              <span className="text-[#FFA726] relative inline-block">
                Folks!
                <svg
                  viewBox="0 0 140 14"
                  className="w-full h-2 sm:h-2.5 mt-0.5 text-[#FB923C]"
                  aria-hidden="true"
                >
                  <path
                    d="M4,9 Q70,2 136,8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            {/* Accent rays */}
            <svg viewBox="0 0 28 32" className="w-4 h-5 sm:w-6 sm:h-7 text-orange-400 -mt-2" aria-hidden="true">
              <path d="M4,12 L18,4 M6,18 L24,16 M4,24 L18,28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>

          <p className="font-mono text-xs sm:text-sm tracking-[0.18em] text-slate-200 flex items-center justify-center gap-2.5 sm:gap-3">
            <span>Track</span>
            <span className="text-orange-400">•</span>
            <span>Learn</span>
            <span className="text-orange-400">•</span>
            <span>Grow</span>
          </p>
        </div>

        {/* Centerpiece: Cute Orange & Blue Robo + Floating Holo Cards */}
        <div className="relative w-full max-w-sm sm:max-w-sm md:max-w-md my-1 sm:my-2.5 flex flex-col items-center justify-center">
          {/* Floating Left-Top Analytics Card */}
          <div
            className="holo-float-a absolute left-2 sm:left-3 top-2 sm:top-4 z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0D234A]/80 border border-sky-400/70 shadow-[0_0_20px_rgba(56,189,248,0.4)] backdrop-blur-md flex items-center justify-center -rotate-6"
            aria-hidden="true"
          >
            <MaterialIcon name="trending_up" className="text-[24px] sm:text-[26px] text-sky-300" />
          </div>

          {/* Floating Left-Bottom Trophy Card */}
          <div
            className="holo-float-b absolute left-4 sm:left-6 bottom-3 sm:bottom-5 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#0D234A]/80 border border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.3)] backdrop-blur-md flex items-center justify-center rotate-3"
            aria-hidden="true"
          >
            <MaterialIcon name="emoji_events" className="text-[22px] sm:text-[24px] text-amber-300" />
          </div>

          {/* Floating Right-Top Graduation Card */}
          <div
            className="holo-float-a absolute right-2 sm:right-3 top-4 sm:top-5 z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0D234A]/80 border border-sky-400/70 shadow-[0_0_20px_rgba(56,189,248,0.4)] backdrop-blur-md flex items-center justify-center rotate-6"
            aria-hidden="true"
          >
            <MaterialIcon name="school" className="text-[24px] sm:text-[26px] text-sky-300" />
          </div>

          {/* Subtle Moving Robot SVG */}
          <div className="robo-gentle-bob relative z-10">
            <svg
              viewBox="0 0 260 240"
              className="w-56 h-52 sm:w-48 sm:h-44 md:w-52 md:h-48 drop-shadow-[0_14px_28px_rgba(14,165,233,0.35)]"
              role="img"
              aria-label="Friendly orange and blue robot buddy"
            >
              <defs>
                <linearGradient id="roboOrange" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FDBA74" />
                  <stop offset="45%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#C2410C" />
                </linearGradient>
                <linearGradient id="roboBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" />
                  <stop offset="50%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
                <linearGradient id="roboVisor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#020617" />
                </linearGradient>
              </defs>

              {/* Antenna */}
              <line x1="130" y1="22" x2="130" y2="42" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
              <circle cx="130" cy="18" r="9" fill="#38BDF8" className="robo-antenna-pulse" />
              <circle cx="127" cy="15" r="3" fill="#E0F2FE" />

              {/* Blue Ear Pods */}
              <rect x="46" y="70" width="18" height="36" rx="9" fill="url(#roboBlue)" />
              <rect x="196" y="70" width="18" height="36" rx="9" fill="url(#roboBlue)" />

              {/* Orange Rounded Head */}
              <rect x="60" y="42" width="140" height="88" rx="34" fill="url(#roboOrange)" stroke="#FDBA74" strokeWidth="2.5" />

              {/* Dark Visor Screen */}
              <rect x="74" y="56" width="112" height="60" rx="22" fill="url(#roboVisor)" stroke="#38BDF8" strokeWidth="2" opacity="0.96" />

              {/* Happy Glowing Cyan Eyes (^ ^) & Smile */}
              <path
                d="M92,84 Q102,71 112,84"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M148,84 Q158,71 168,84"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M118,97 Q130,108 142,97"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Neck */}
              <rect x="116" y="128" width="28" height="10" rx="4" fill="#1E40AF" />

              {/* Torso */}
              <rect x="86" y="136" width="88" height="56" rx="22" fill="url(#roboBlue)" />
              <rect x="94" y="142" width="72" height="20" rx="10" fill="url(#roboOrange)" />

              {/* Left Arm holding Tablet */}
              <path d="M88,148 Q64,154 68,176" fill="none" stroke="url(#roboOrange)" strokeWidth="16" strokeLinecap="round" />
              <circle cx="72" cy="176" r="10" fill="url(#roboBlue)" />

              {/* Tablet with Bullseye */}
              <rect x="92" y="148" width="76" height="44" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
              <circle cx="130" cy="170" r="13" fill="#FFFFFF" />
              <circle cx="130" cy="170" r="10" fill="#F97316" />
              <circle cx="130" cy="170" r="6" fill="#FFFFFF" />
              <circle cx="130" cy="170" r="2.8" fill="#EA580C" />
              <path d="M131,169 L140,160" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />

              {/* Right Arm Thumbs-Up (subtle wiggle!) */}
              <g className="robo-thumbs-up" style={{ transformOrigin: '174px 152px' }}>
                <path d="M172,150 Q198,154 202,130" fill="none" stroke="url(#roboOrange)" strokeWidth="16" strokeLinecap="round" />
                <circle cx="203" cy="126" r="11" fill="url(#roboBlue)" />
                {/* Thumb */}
                <rect x="199" y="108" width="8" height="16" rx="4" fill="#60A5FA" />
                {/* 3 Sparkle Rays */}
                <path d="M192,98 L188,88 M206,96 L212,86 M216,108 L226,104" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
              </g>

              {/* Sitting Legs & Blue Feet */}
              <ellipse cx="96" cy="204" rx="22" ry="12" fill="url(#roboOrange)" />
              <ellipse cx="164" cy="204" rx="22" ry="12" fill="url(#roboOrange)" />
              <rect x="88" y="192" width="24" height="24" rx="10" fill="url(#roboBlue)" />
              <rect x="148" y="192" width="24" height="24" rx="10" fill="url(#roboBlue)" />
            </svg>
          </div>
        </div>

        {/* Typewriter Tagline */}
        <div className="mt-0.5 min-h-[26px] flex items-center justify-center">
          <p className="font-mono text-sm sm:text-base font-semibold tracking-[0.14em] text-slate-100 flex items-center gap-1.5">
            <span>{typedText}</span>
            <span
              className={`inline-block w-1 sm:w-1.5 h-4 sm:h-5 bg-[#FFA726] rounded-xs ${
                typingDone ? 'animate-pulse' : 'robo-cursor-blink'
              }`}
              aria-hidden="true"
            />
          </p>
        </div>

        {/* Primary Gradient Pill CTA Button */}
        <div className="mt-2.5 sm:mt-3.5 flex items-center justify-center gap-2 sm:gap-3">
          <svg viewBox="0 0 20 26" className="w-3.5 h-5 sm:w-4 sm:h-6 text-amber-400 shrink-0" aria-hidden="true">
            <path d="M16,5 L4,2 M16,13 L2,13 M16,21 L4,24" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <button
            type="button"
            onClick={onContinue}
            className="landing-cta-pill inline-flex items-center gap-2.5 rounded-full p-1.5 pr-5 text-slate-950 font-extrabold text-sm tracking-wider uppercase shadow-[0_0_28px_rgba(251,146,60,0.45)] hover:brightness-105 active:scale-[0.98] transition"
          >
            <BullseyeLogo className="w-8 h-8 shrink-0" />
            <span>ENTER YOUR WORLD</span>
            <MaterialIcon name="arrow_forward" className="text-[17px] sm:text-[19px] font-bold" />
          </button>
          <svg viewBox="0 0 20 26" className="w-3.5 h-5 sm:w-4 sm:h-6 text-amber-400 shrink-0" aria-hidden="true">
            <path d="M4,5 L16,2 M4,13 L18,13 M4,21 L16,24" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
      </main>

      {/* Bottom 4-Item Feature Strip */}
      <footer className="relative z-10 w-full max-w-3xl mx-auto px-3 sm:px-6 pb-3 sm:pb-4 pt-1 shrink-0">
        <div className="grid grid-cols-4 divide-x divide-white/15 text-center">
          {features.map((item) => (
            <div key={item.label} className="px-1 sm:px-3 flex flex-col items-center gap-1">
              <MaterialIcon name={item.icon} className={`text-[20px] sm:text-[24px] ${item.color}`} />
              <span className="text-[10px] sm:text-xs font-semibold text-slate-200 leading-tight">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
