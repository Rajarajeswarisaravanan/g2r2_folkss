import React, { useEffect, useState } from 'react';
import { MaterialIcon } from './SharedUI';

const WELCOME_MESSAGES = [
  'Hey buddy! Ready to level up your skills?',
  'Welcome back, Champion! Your next achievement awaits!',
  "Every expert was once a beginner. Let's grow together!",
  "New day, new skills, new possibilities. Let's go!",
  'Your journey to greatness starts right here. Ready?',
];

const AMBIENT_PARTICLES = [
  { top: '14%', left: '10%', size: 4, color: 'rgba(34,211,238,0.7)', delay: '0s' },
  { top: '24%', left: '84%', size: 5, color: 'rgba(168,85,247,0.75)', delay: '-1.5s' },
  { top: '42%', left: '16%', size: 3, color: 'rgba(96,165,250,0.7)', delay: '-2.8s' },
  { top: '54%', left: '88%', size: 4, color: 'rgba(34,211,238,0.65)', delay: '-0.8s' },
  { top: '72%', left: '12%', size: 5, color: 'rgba(168,85,247,0.65)', delay: '-3.4s' },
  { top: '78%', left: '78%', size: 3, color: 'rgba(52,211,153,0.7)', delay: '-2.1s' },
];

// Measured geometry of public/icons/robo.png (896x681)
const ROBO_ORB_CX = 398.5;
const ROBO_ORB_CY = 346.5;
const ROBO_ORB_R = 291.5;
const ROBO_ORB_COLOR = [214, 232, 255];
const SHOULDER_CX = 536;
const SHOULDER_CY = 357;
const SHOULDER_CAP_R = 27.5;

export default function LandingPage({ onContinue }) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  // Randomize greeting message on every fresh page reload
  const [messageIndex, setMessageIndex] = useState(() =>
    Math.floor(Math.random() * WELCOME_MESSAGES.length)
  );
  const [typedText, setTypedText] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? WELCOME_MESSAGES[0]
      : ''
  );
  const [typingPhase, setTypingPhase] = useState('typing'); // 'typing' | 'pausing' | 'erasing'
  const [roboLayers, setRoboLayers] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Split public/icons/robo.png once into static body, waving arm+hand, shoulder cap, and wave arcs
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = '/icons/robo.png';

    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth || 896;
      const h = img.naturalHeight || 681;
      const scaleX = w / 896;
      const scaleY = h / 681;

      const makeCanvas = () => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
      };

      const srcCanvas = makeCanvas();
      const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      if (!sctx) return;
      sctx.drawImage(img, 0, 0, w, h);

      const srcData = sctx.getImageData(0, 0, w, h);
      const baseData = new ImageData(new Uint8ClampedArray(srcData.data), w, h);
      const armData = new ImageData(w, h);
      const shoulderData = new ImageData(w, h);
      const waveData = new ImageData(w, h);

      const sd = srcData.data;
      const bd = baseData.data;
      const ad = armData.data;
      const shd = shoulderData.data;
      const wd = waveData.data;

      const orbCx = ROBO_ORB_CX * scaleX;
      const orbCy = ROBO_ORB_CY * scaleY;
      const orbR = ROBO_ORB_R * scaleX;
      const shCx = SHOULDER_CX * scaleX;
      const shCy = SHOULDER_CY * scaleY;
      const shR = SHOULDER_CAP_R * scaleX;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const off = (y * w + x) * 4;
          const a = sd[off + 3];
          if (a === 0) continue;

          const r = sd[off];
          const g = sd[off + 1];
          const b = sd[off + 2];
          const nx = x / scaleX;
          const ny = y / scaleY;

          // Shoulder blue joint cap sits above the rotating arm pivot
          if (Math.hypot(x - shCx, y - shCy) <= shR) {
            shd[off] = r;
            shd[off + 1] = g;
            shd[off + 2] = b;
            shd[off + 3] = a;
          }

          // Wave arcs at the upper-right of the hand (nx: 664..740, ny: 185..305)
          if (nx >= 664 && nx <= 740 && ny >= 185 && ny <= 305) {
            wd[off] = r;
            wd[off + 1] = g;
            wd[off + 2] = b;
            wd[off + 3] = a;
            bd[off + 3] = 0;
            continue;
          }

          // Raised forearm & blue hand region (excluding right ear and lower-right star)
          const inArmRegion =
            nx >= 530 &&
            nx <= 663 &&
            ny >= 200 &&
            ny <= 358 &&
            !(nx < 564 && ny < 262) &&
            !(nx > 625 && ny > 315);

          if (inArmRegion) {
            const distToOrb =
              Math.abs(r - ROBO_ORB_COLOR[0]) +
              Math.abs(g - ROBO_ORB_COLOR[1]) +
              Math.abs(b - ROBO_ORB_COLOR[2]);

            if (distToOrb > 6) {
              if (Math.hypot(x - shCx, y - shCy) > shR - 3) {
                // Copy forearm & hand pixels onto arm layer
                if (distToOrb > 14) {
                  ad[off] = r;
                  ad[off + 1] = g;
                  ad[off + 2] = b;
                  ad[off + 3] = a;
                }

                // Erase static arm from base layer cleanly into orb color or transparent
                if (Math.hypot(x - orbCx, y - orbCy) <= orbR) {
                  bd[off] = ROBO_ORB_COLOR[0];
                  bd[off + 1] = ROBO_ORB_COLOR[1];
                  bd[off + 2] = ROBO_ORB_COLOR[2];
                  bd[off + 3] = 255;
                } else {
                  bd[off + 3] = 0;
                }
              }
            }
          }
        }
      }

      const toDataUrl = (imgData) => {
        const c = makeCanvas();
        const cctx = c.getContext('2d');
        if (!cctx) return '';
        cctx.putImageData(imgData, 0, 0);
        return c.toDataURL('image/png');
      };

      setRoboLayers({
        base: toDataUrl(baseData),
        arm: toDataUrl(armData),
        shoulder: toDataUrl(shoulderData),
        wave: toDataUrl(waveData),
      });
    };

    return () => {
      cancelled = true;
    };
  }, []);

  // Dynamic character-by-character typewriter + pause + erase + random cycle
  useEffect(() => {
    const currentMsg = WELCOME_MESSAGES[messageIndex];
    if (reducedMotion) {
      setTypedText(currentMsg);
      return undefined;
    }

    let timerId;
    if (typingPhase === 'typing') {
      if (typedText.length < currentMsg.length) {
        timerId = window.setTimeout(() => {
          setTypedText(currentMsg.slice(0, typedText.length + 1));
        }, 38);
      } else {
        timerId = window.setTimeout(() => {
          setTypingPhase('pausing');
        }, 120);
      }
    } else if (typingPhase === 'pausing') {
      timerId = window.setTimeout(() => {
        setTypingPhase('erasing');
      }, 2600);
    } else if (typingPhase === 'erasing') {
      if (typedText.length > 0) {
        timerId = window.setTimeout(() => {
          setTypedText((prev) => prev.slice(0, -1));
        }, 20);
      } else {
        timerId = window.setTimeout(() => {
          setMessageIndex((prev) => {
            if (WELCOME_MESSAGES.length <= 1) return 0;
            let next = Math.floor(Math.random() * WELCOME_MESSAGES.length);
            if (next === prev) next = (prev + 1) % WELCOME_MESSAGES.length;
            return next;
          });
          setTypingPhase('typing');
        }, 300);
      }
    }

    return () => window.clearTimeout(timerId);
  }, [reducedMotion, typingPhase, typedText, messageIndex]);

  return (
    <div className="min-h-[100dvh] w-full lobby-stage flex flex-col justify-center items-center relative overflow-hidden px-4 py-6 pb-safe">
      {/* Futuristic Cyber World Backdrop */}
      <div className="lobby-grid-bg" aria-hidden="true" />
      <div className="lobby-scanline" aria-hidden="true" />
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {AMBIENT_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="lobby-particle"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 12px ${p.color}`,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Centered Robot & Welcome Dialog Only */}
      <main className="relative z-10 w-full max-w-2xl flex flex-col items-center justify-center text-center">
        {/* Compact Brand Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B112B]/80 border border-cyan-400/25 backdrop-blur-md text-white mb-4 sm:mb-5 shadow-[0_0_18px_rgba(34,211,238,0.16)]">
          <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center text-white">
            <MaterialIcon name="track_changes" className="text-[15px]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide">
            g2r2 folks
          </span>
        </div>

        {/* Larger Standing & Waving Robot from public/icons/robo.png */}
        <div className="relative flex flex-col items-center justify-end">
          <div
            className="absolute -bottom-2 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/15 to-purple-500/25 blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div
            className={`relative z-10 aspect-[896/681] w-[280px] sm:w-[360px] md:w-[420px] select-none ${
              reducedMotion ? 'robo-walker--reduced' : 'robo-center-greet'
            }`}
          >
            {roboLayers ? (
              <>
                <img
                  src={roboLayers.base}
                  alt="Welcome robot"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  draggable={false}
                />
                <img
                  src={roboLayers.arm}
                  alt=""
                  aria-hidden="true"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
                    reducedMotion ? '' : 'robo-png-arm-wave'
                  }`}
                  draggable={false}
                />
                <img
                  src={roboLayers.shoulder}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  draggable={false}
                />
                <img
                  src={roboLayers.wave}
                  alt=""
                  aria-hidden="true"
                  className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
                    reducedMotion ? '' : 'robo-wave-arcs'
                  }`}
                  draggable={false}
                />
              </>
            ) : (
              <img
                src="/icons/robo.png"
                alt="Welcome robot"
                className="w-full h-full object-contain pointer-events-none"
                draggable={false}
              />
            )}
          </div>

          <div className="lobby-holo-ring -mt-3" aria-hidden="true" />
        </div>

        {/* Typewriter Welcome Text Container */}
        <div className="mt-5 sm:mt-6 w-full max-w-xl">
          <div className="rounded-2xl bg-[#0B112B]/85 backdrop-blur-xl border border-cyan-400/40 shadow-[0_0_32px_rgba(34,211,238,0.2)] px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                ROBO GUIDE // WELCOME SIGNAL
              </span>
              <span className="text-[10px] font-mono text-purple-300/90">
                LINK ACTIVE
              </span>
            </div>
            <div className="min-h-[3.25rem] sm:min-h-[2.25rem] flex items-center justify-center text-center">
              <p className="font-mono text-sm sm:text-base md:text-lg font-semibold tracking-wide text-cyan-100">
                {typedText}
                <span
                  className="inline-block w-2 h-4 sm:h-5 ml-1.5 align-middle bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)] robo-cursor-blink"
                  aria-hidden="true"
                />
              </p>
            </div>
          </div>
        </div>

        {/* Enter World Button */}
        <div className="mt-6 sm:mt-7">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white px-7 py-3.5 text-sm sm:text-base font-bold tracking-wide shadow-[0_0_28px_rgba(59,130,246,0.45)] hover:shadow-[0_0_36px_rgba(34,211,238,0.55)] hover:-translate-y-0.5 active:scale-[0.98] transition"
          >
            <MaterialIcon name="sports_esports" className="text-[20px]" />
            <span>ENTER YOUR WORLD</span>
          </button>
        </div>
      </main>
    </div>
  );
}
