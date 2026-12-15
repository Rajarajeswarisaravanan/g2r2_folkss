import React, { useEffect, useRef, useState } from 'react';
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

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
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

  // Reuse existing robot asset with live transparent flood-fill alpha matting
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return undefined;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return undefined;

    let rafId = 0;
    let active = true;
    let visited = null;
    let queue = null;

    const renderFrame = () => {
      if (!active) return;
      if (!document.hidden && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.max(1, Math.round(video.videoWidth * scale));
        const h = Math.max(1, Math.round(video.videoHeight * scale));

        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          visited = new Uint8Array(w * h);
          queue = new Int32Array(w * h);
        }

        ctx.drawImage(video, 0, 0, w, h);
        try {
          const frame = ctx.getImageData(0, 0, w, h);
          const d = frame.data;
          const total = w * h;
          visited.fill(0);

          const bgR = Math.round((d[0] + d[(w - 1) * 4]) / 2);
          const bgG = Math.round((d[1] + d[(w - 1) * 4 + 1]) / 2);
          const bgB = Math.round((d[2] + d[(w - 1) * 4 + 2]) / 2);
          const threshold = 120;

          let head = 0;
          let tail = 0;

          const tryEnqueue = (idx) => {
            if (visited[idx]) return;
            const off = idx * 4;
            const r = d[off];
            const g = d[off + 1];
            const b = d[off + 2];
            const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (dist <= threshold && spread <= 36) {
              visited[idx] = 1;
              queue[tail++] = idx;
            }
          };

          for (let x = 0; x < w; x++) {
            tryEnqueue(x);
            tryEnqueue((h - 1) * w + x);
          }
          for (let y = 1; y < h - 1; y++) {
            tryEnqueue(y * w);
            tryEnqueue(y * w + (w - 1));
          }

          while (head < tail) {
            const cur = queue[head++];
            d[cur * 4 + 3] = 0;

            const x = cur % w;
            const y = (cur - x) / w;
            if (x > 0) tryEnqueue(cur - 1);
            if (x < w - 1) tryEnqueue(cur + 1);
            if (y > 0) tryEnqueue(cur - w);
            if (y < h - 1) tryEnqueue(cur + w);
          }

          for (let idx = 0; idx < total; idx++) {
            if (visited[idx]) continue;
            const x = idx % w;
            const y = (idx - x) / w;
            const nearBg =
              (x > 0 && visited[idx - 1]) ||
              (x < w - 1 && visited[idx + 1]) ||
              (y > 0 && visited[idx - w]) ||
              (y < h - 1 && visited[idx + w]);
            if (!nearBg) continue;

            const off = idx * 4;
            const r = d[off];
            const g = d[off + 1];
            const b = d[off + 2];
            const minC = Math.min(r, g, b);
            const spread = Math.max(r, g, b) - minC;
            const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);

            if (minC >= 185 && spread <= 38) {
              d[off + 3] = 0;
            } else if (dist < threshold + 75) {
              const alpha = Math.max(
                0,
                Math.min(1, (dist - threshold * 0.65) / (threshold * 0.35 + 75))
              );
              if (alpha > 0.05 && alpha < 0.98) {
                d[off] = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * bgR) / alpha)));
                d[off + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * bgG) / alpha)));
                d[off + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * bgB) / alpha)));
              }
              d[off + 3] = Math.round(alpha * 255);
            }
          }

          ctx.putImageData(frame, 0, 0);
        } catch {
          // ignore if frame read is unavailable
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    video.play().catch(() => {});
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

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
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B112B]/80 border border-cyan-400/25 backdrop-blur-md text-white mb-4 sm:mb-6 shadow-[0_0_18px_rgba(34,211,238,0.16)]">
          <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center text-white">
            <MaterialIcon name="track_changes" className="text-[15px]" />
          </span>
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide">
            g2r2 folks
          </span>
        </div>

        {/* Standing & Waving Robot at Center */}
        <div className="relative flex flex-col items-center justify-end">
          <div
            className="absolute -bottom-2 w-60 h-60 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/15 to-purple-500/25 blur-2xl pointer-events-none"
            aria-hidden="true"
          />
          <video
            ref={videoRef}
            src="/icons/landing%20video.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="absolute opacity-0 pointer-events-none w-px h-px"
          />
          <div className={`relative z-10 ${reducedMotion ? 'robo-walker--reduced' : 'robo-center-greet'}`}>
            <canvas
              ref={canvasRef}
              className="w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 object-contain"
              aria-label="Animated waving welcome robot"
            />
          </div>
          <div className="lobby-holo-ring -mt-5" aria-hidden="true" />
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

        {/* Single Enter World Action Button */}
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
