import React, { useEffect, useState } from 'react';
import { MaterialIcon } from './SharedUI';

const WELCOME_MESSAGES = [
  'Hey buddy! Ready to level up your skills?',
  'Welcome back, Champion! Your next achievement awaits!',
  "Every expert was once a beginner. Let's grow together!",
  "New day, new skills, new possibilities. Let's go!",
  'Your journey to greatness starts right here. Ready?',
];

const LAST_WELCOME_KEY = 'g2r2_last_welcome_idx';

function pickNextWelcomeIndex() {
  let prev = -1;
  try {
    const raw = sessionStorage.getItem(LAST_WELCOME_KEY);
    if (raw !== null && raw !== '') {
      const parsed = Number(raw);
      if (Number.isInteger(parsed) && parsed >= 0 && parsed < WELCOME_MESSAGES.length) {
        prev = parsed;
      }
    }
  } catch {
    // ignore storage failures
  }

  const candidates = WELCOME_MESSAGES.map((_, i) => i).filter((i) => i !== prev);
  const pool = candidates.length > 0 ? candidates : [0];
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  try {
    sessionStorage.setItem(LAST_WELCOME_KEY, String(chosen));
  } catch {
    // ignore storage failures
  }
  return chosen;
}

const ARENA_SPARKS = [
  { top: '14%', left: '9%', size: 6, color: 'rgba(34,211,238,0.85)', delay: '0s' },
  { top: '20%', left: '88%', size: 7, color: 'rgba(249,115,22,0.85)', delay: '-1.4s' },
  { top: '42%', left: '15%', size: 5, color: 'rgba(16,185,129,0.85)', delay: '-2.6s' },
  { top: '52%', left: '84%', size: 6, color: 'rgba(56,189,248,0.8)', delay: '-0.9s' },
  { top: '70%', left: '11%', size: 7, color: 'rgba(251,191,36,0.8)', delay: '-3.1s' },
  { top: '76%', left: '80%', size: 5, color: 'rgba(34,211,238,0.75)', delay: '-2.0s' },
];

// Measured geometry of public/icons/robo.png (896x681)
const ROBO_ORB_COLOR = [214, 232, 255];
const SHOULDER_CX = 536;
const SHOULDER_CY = 357;
const SHOULDER_CAP_R = 27.5;

export default function LandingPage({ onContinue }) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  // Pick ONE message per visit, guaranteed different from the previous visit
  const [welcomeMsg] = useState(() => WELCOME_MESSAGES[pickNextWelcomeIndex()]);
  const [typedText, setTypedText] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? welcomeMsg
      : ''
  );
  const [roboLayers, setRoboLayers] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Type out the single selected message once cleanly and keep it visible
  useEffect(() => {
    if (reducedMotion) {
      setTypedText(welcomeMsg);
      return undefined;
    }
    if (typedText.length >= welcomeMsg.length) return undefined;

    const timerId = window.setTimeout(() => {
      setTypedText(welcomeMsg.slice(0, typedText.length + 1));
    }, 36);
    return () => window.clearTimeout(timerId);
  }, [reducedMotion, typedText, welcomeMsg]);

  // Remove pale orb & floor shadow from public/icons/robo.png so robot merges cleanly into the game world,
  // and split the waving arm+hand, shoulder cap, and wave arcs for smooth animation.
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
      const sd = srcData.data;
      const total = w * h;

      // 1. Flood-fill out the pale #D6E8FF orb backdrop & transparent exterior & gap pixels
      const bgMask = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isPaleBackdropPixel = (r, g, b, a) => {
        if (a < 25) return true;
        const distOrb =
          Math.abs(r - ROBO_ORB_COLOR[0]) +
          Math.abs(g - ROBO_ORB_COLOR[1]) +
          Math.abs(b - ROBO_ORB_COLOR[2]);
        const distShadow = Math.abs(r - 180) + Math.abs(g - 204) + Math.abs(b - 237);
        const distShadow2 = Math.abs(r - 214) + Math.abs(g - 223) + Math.abs(b - 237);
        return distOrb <= 38 || distShadow <= 28 || distShadow2 <= 28;
      };

      const tryEnqueue = (idx) => {
        if (idx < 0 || idx >= total || bgMask[idx]) return;
        const off = idx * 4;
        if (isPaleBackdropPixel(sd[off], sd[off + 1], sd[off + 2], sd[off + 3])) {
          bgMask[idx] = 1;
          queue[tail++] = idx;
        }
      };

      // Seed outer corners, orb interior edges, between legs, and between torso & raised arm
      const seedPoints = [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
        [Math.round(145 * scaleX), Math.round(340 * scaleY)],
        [Math.round(670 * scaleX), Math.round(340 * scaleY)],
        [Math.round(398 * scaleX), Math.round(70 * scaleY)],
        [Math.round(398 * scaleX), Math.round(555 * scaleY)],
        [Math.round(518 * scaleX), Math.round(295 * scaleY)],
        [Math.round(400 * scaleX), Math.round(625 * scaleY)],
      ];
      seedPoints.forEach(([sx, sy]) => {
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          tryEnqueue(sy * w + sx);
        }
      });

      while (head < tail) {
        const cur = queue[head++];
        const x = cur % w;
        const y = (cur - x) / w;
        if (x > 0) tryEnqueue(cur - 1);
        if (x < w - 1) tryEnqueue(cur + 1);
        if (y > 0) tryEnqueue(cur - w);
        if (y < h - 1) tryEnqueue(cur + w);
      }

      // Clean pixel arrays for each animation layer
      const baseData = new ImageData(w, h);
      const armData = new ImageData(w, h);
      const shoulderData = new ImageData(w, h);
      const waveData = new ImageData(w, h);

      const bd = baseData.data;
      const ad = armData.data;
      const shd = shoulderData.data;
      const wd = waveData.data;

      const shCx = SHOULDER_CX * scaleX;
      const shCy = SHOULDER_CY * scaleY;
      const shR = SHOULDER_CAP_R * scaleX;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          if (bgMask[idx]) continue;

          const off = idx * 4;
          let r = sd[off];
          let g = sd[off + 1];
          let b = sd[off + 2];
          let a = sd[off + 3];
          if (a === 0) continue;

          const nx = x / scaleX;
          const ny = y / scaleY;

          // Remove outer flat 2D dots/stars & feet ground shadow so only the robot + wave arcs remain
          if (
            nx < 216 ||
            ny > 617 ||
            (nx > 625 && ny > 315) ||
            (nx > 665 && ny < 185)
          ) {
            continue;
          }

          // Anti-fringe decontamination against pale #D6E8FF orb around silhouette boundaries
          const nearBg =
            (x > 0 && bgMask[idx - 1]) ||
            (x < w - 1 && bgMask[idx + 1]) ||
            (y > 0 && bgMask[idx - w]) ||
            (y < h - 1 && bgMask[idx + w]);
          if (nearBg) {
            const distOrb =
              Math.abs(r - ROBO_ORB_COLOR[0]) +
              Math.abs(g - ROBO_ORB_COLOR[1]) +
              Math.abs(b - ROBO_ORB_COLOR[2]);
            if (distOrb < 85 && b >= r) {
              const alpha = Math.max(0, Math.min(1, (distOrb - 25) / 60));
              if (alpha <= 0.08) continue;
              r = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * ROBO_ORB_COLOR[0]) / alpha)));
              g = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * ROBO_ORB_COLOR[1]) / alpha)));
              b = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * ROBO_ORB_COLOR[2]) / alpha)));
              a = Math.round(alpha * a);
            }
          }

          // Wave arcs at the upper-right of the hand
          if (nx >= 664 && nx <= 740 && ny >= 185 && ny <= 305) {
            wd[off] = r;
            wd[off + 1] = g;
            wd[off + 2] = b;
            wd[off + 3] = a;
            continue;
          }

          // Shoulder blue joint cap sits above the rotating arm pivot
          const distShoulder = Math.hypot(x - shCx, y - shCy);
          if (distShoulder <= shR) {
            shd[off] = r;
            shd[off + 1] = g;
            shd[off + 2] = b;
            shd[off + 3] = a;
          }

          // Raised forearm & blue hand region (excluding right ear and lower-right star)
          const inArmRegion =
            nx >= 530 &&
            nx <= 663 &&
            ny >= 200 &&
            ny <= 358 &&
            !(nx < 564 && ny < 262);

          if (inArmRegion && distShoulder > shR - 3) {
            ad[off] = r;
            ad[off + 1] = g;
            ad[off + 2] = b;
            ad[off + 3] = a;
            continue;
          }

          // Everything else belongs to the main robot body layer
          bd[off] = r;
          bd[off + 1] = g;
          bd[off + 2] = b;
          bd[off + 3] = a;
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

  return (
    <div className="min-h-[100dvh] w-full lobby-stage flex flex-col justify-center items-center relative overflow-hidden px-4 py-6 pb-safe">
      {/* Video-Game Arena Perspective Floor, Horizon & Corner Brackets */}
      <div className="lobby-arena-floor" aria-hidden="true" />
      <div className="lobby-arena-horizon" aria-hidden="true" />
      <span className="lobby-hud-corner top-4 left-4 border-t-2 border-l-2 rounded-tl-lg" aria-hidden="true" />
      <span className="lobby-hud-corner top-4 right-4 border-t-2 border-r-2 rounded-tr-lg" aria-hidden="true" />
      <span className="lobby-hud-corner bottom-4 left-4 border-b-2 border-l-2 rounded-bl-lg" aria-hidden="true" />
      <span className="lobby-hud-corner bottom-4 right-4 border-b-2 border-r-2 rounded-br-lg" aria-hidden="true" />

      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {ARENA_SPARKS.map((p, idx) => (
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
        {/* Compact Brand Pill with App Logo */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#041428]/85 border border-cyan-400/35 backdrop-blur-md text-white mb-4 sm:mb-5 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
          <span className="h-7 w-7 rounded-lg bg-black overflow-hidden border border-white/20 flex items-center justify-center shrink-0">
            <img
              src="/icons/logo.jpeg"
              alt="g2r2 folks logo"
              className="h-full w-full object-cover"
            />
          </span>
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide">
            g2r2 folks
          </span>
        </div>

        {/* Standing & Waving Robot Merged Seamlessly into Arena Portal */}
        <div className="relative flex flex-col items-center justify-end">
          <div className="lobby-portal-ring top-1/2 -translate-y-1/2" aria-hidden="true" />
          <div
            className="lobby-portal-ring lobby-portal-ring--inner top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-2 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-cyan-500/20 via-sky-500/15 to-orange-500/20 blur-2xl pointer-events-none"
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
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_12px_24px_rgba(34,211,238,0.22)]"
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
                className="w-full h-full object-contain opacity-0 pointer-events-none"
                draggable={false}
              />
            )}
          </div>

          <div className="lobby-holo-ring -mt-4" aria-hidden="true" />
        </div>

        {/* Single Welcome Message Typewriter Box */}
        <div className="mt-5 sm:mt-6 w-full max-w-xl">
          <div className="rounded-2xl bg-[#041428]/90 backdrop-blur-xl border border-cyan-400/45 shadow-[0_0_32px_rgba(34,211,238,0.22)] px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                PLAYER LOBBY // ROBO GUIDE
              </span>
              <span className="text-[10px] font-mono text-amber-300/90">
                READY
              </span>
            </div>
            <div className="min-h-[3.25rem] sm:min-h-[2.25rem] flex items-center justify-center text-center">
              <p className="font-mono text-sm sm:text-base md:text-lg font-semibold tracking-wide text-cyan-100">
                {typedText}
                <span
                  className="inline-block w-2 h-4 sm:h-5 ml-1.5 align-middle bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] robo-cursor-blink"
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-cyan-500 text-slate-950 px-7 py-3.5 text-sm sm:text-base font-extrabold tracking-wide shadow-[0_0_28px_rgba(249,115,22,0.45)] hover:shadow-[0_0_36px_rgba(34,211,238,0.55)] hover:-translate-y-0.5 active:scale-[0.98] transition"
          >
            <MaterialIcon name="sports_esports" className="text-[20px]" />
            <span>ENTER YOUR WORLD</span>
          </button>
        </div>
      </main>
    </div>
  );
}
