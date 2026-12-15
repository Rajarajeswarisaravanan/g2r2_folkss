import React, { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from './SharedUI';

const WELCOME_MESSAGES = [
  'Hey buddy! Ready to level up your skills?',
  'Welcome back, Champion! Your next achievement awaits!',
  "Every expert was once a beginner. Let's grow together!",
  "New day, new skills, new possibilities. Let's go!",
  'Your journey to greatness starts right here. Ready?',
];

const QUEST_TRACKS = [
  {
    id: 'fullstack',
    title: 'Full Stack Forge',
    level: 'Tier II',
    xp: '+350 XP',
    quests: 12,
    icon: 'code',
    accent: 'from-cyan-400 to-blue-500',
    borderGlow: 'hover:border-cyan-400/70 hover:shadow-[0_0_28px_rgba(34,211,238,0.22)]',
    skills: ['React UI', 'REST APIs', 'PostgreSQL', 'Auth Flows'],
    summary: 'Ship end-to-end web apps with guided cohort sprints and real project reviews.',
  },
  {
    id: 'aiml',
    title: 'AI & ML Nexus',
    level: 'Tier III',
    xp: '+450 XP',
    quests: 9,
    icon: 'psychology',
    accent: 'from-purple-400 to-pink-500',
    borderGlow: 'hover:border-purple-400/70 hover:shadow-[0_0_28px_rgba(168,85,247,0.24)]',
    skills: ['Python ML', 'Prompt Design', 'Model Eval', 'RAG Pipelines'],
    summary: 'Build intelligent tools, benchmark outputs, and share reproducible AI demos.',
  },
  {
    id: 'cyber',
    title: 'Cyber Defense Grid',
    level: 'Tier III',
    xp: '+400 XP',
    quests: 10,
    icon: 'security',
    accent: 'from-blue-400 to-indigo-500',
    borderGlow: 'hover:border-blue-400/70 hover:shadow-[0_0_28px_rgba(59,130,246,0.24)]',
    skills: ['AppSec', 'Network Audit', 'OWASP', 'Threat Modeling'],
    summary: 'Master defensive engineering and complete hands-on security hardening drills.',
  },
  {
    id: 'cloud',
    title: 'Cloud Core',
    level: 'Tier II',
    xp: '+380 XP',
    quests: 8,
    icon: 'cloud',
    accent: 'from-emerald-400 to-cyan-500',
    borderGlow: 'hover:border-emerald-400/70 hover:shadow-[0_0_28px_rgba(52,211,153,0.22)]',
    skills: ['Deployments', 'Edge Routing', 'Storage', 'Monitoring'],
    summary: 'Architect resilient cloud pipelines and deploy scalable production systems.',
  },
];

const LEVEL_MILESTONES = [
  { label: 'Apprentice', xp: '0 XP', pct: 100, done: true },
  { label: 'Specialist', xp: '1,200 XP', pct: 100, done: true },
  { label: 'Architect', xp: '2,500 XP', pct: 82, done: false },
  { label: 'Champion', xp: '4,000 XP', pct: 38, done: false },
];

const ACHIEVEMENTS = [
  {
    id: 'first-quest',
    title: 'First Quest Cleared',
    desc: 'Submit verified evidence on your first assigned cohort task.',
    rarity: 'Common',
    xp: '+100 XP',
    icon: 'flag',
    badgeClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10',
  },
  {
    id: 'build-shipped',
    title: 'Build Showcased',
    desc: 'Publish an independent live demo or repository for teammates.',
    rarity: 'Rare',
    xp: '+250 XP',
    icon: 'rocket_launch',
    badgeClass: 'text-blue-300 border-blue-400/40 bg-blue-500/10',
  },
  {
    id: 'wiki-scribe',
    title: 'Wiki Pathfinder',
    desc: 'Share technical notes or study guides in the Community Wiki.',
    rarity: 'Epic',
    xp: '+400 XP',
    icon: 'auto_stories',
    badgeClass: 'text-purple-300 border-purple-400/40 bg-purple-500/10',
  },
  {
    id: 'talk-champ',
    title: 'Talkup Spotlight',
    desc: 'Propose or deliver a peer-voted knowledge session in your hub.',
    rarity: 'Legendary',
    xp: '+600 XP',
    icon: 'workspace_premium',
    badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
  },
];

const COMMUNITY_PILLARS = [
  {
    title: 'Team Published Projects',
    desc: 'Inspect peer builds, project links, and submitted task artifacts across your squad.',
    icon: 'layers',
    tag: 'LIVE FEED',
    color: 'text-cyan-300',
  },
  {
    title: 'Talkups & Peer Voting',
    desc: 'Pitch new tech talks, upvote classmate topics, and join scheduled live sessions.',
    icon: 'campaign',
    tag: 'VOTING OPEN',
    color: 'text-purple-300',
  },
  {
    title: 'Interactive Meetup Hub',
    desc: 'Track team meetups on the calendar with automatic 15-minute pre-start join unlocks.',
    icon: 'calendar_month',
    tag: 'SYNCED',
    color: 'text-blue-300',
  },
  {
    title: 'Community Wiki',
    desc: 'Publish tutorials, attach study resources, react, and discuss directly with peers.',
    icon: 'forum',
    tag: 'KNOWLEDGE',
    color: 'text-emerald-300',
  },
];

const AMBIENT_PARTICLES = [
  { top: '12%', left: '8%', size: 4, color: 'rgba(34,211,238,0.7)', delay: '0s' },
  { top: '22%', left: '86%', size: 5, color: 'rgba(168,85,247,0.75)', delay: '-1.5s' },
  { top: '38%', left: '14%', size: 3, color: 'rgba(96,165,250,0.7)', delay: '-2.8s' },
  { top: '48%', left: '91%', size: 4, color: 'rgba(34,211,238,0.65)', delay: '-0.8s' },
  { top: '64%', left: '6%', size: 5, color: 'rgba(168,85,247,0.65)', delay: '-3.4s' },
  { top: '72%', left: '82%', size: 3, color: 'rgba(52,211,153,0.7)', delay: '-2.1s' },
];

export default function LandingPage({ onContinue }) {
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const [arrived, setArrived] = useState(() =>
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
  const [typingPhase, setTypingPhase] = useState('idle'); // 'idle' | 'typing' | 'pausing' | 'erasing'
  const [selectedQuestId, setSelectedQuestId] = useState(QUEST_TRACKS[0].id);
  const [activeBadgeId, setActiveBadgeId] = useState(ACHIEVEMENTS[0].id);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Synchronize robot arrival with typewriter start
  useEffect(() => {
    if (reducedMotion) {
      setArrived(true);
      return undefined;
    }
    const arriveTimer = window.setTimeout(() => {
      setArrived(true);
    }, 2400);
    return () => window.clearTimeout(arriveTimer);
  }, [reducedMotion]);

  // Kick off typewriter when robot finishes walking to center
  useEffect(() => {
    if (!arrived) return;
    if (reducedMotion) {
      setTypedText(WELCOME_MESSAGES[messageIndex]);
      setTypingPhase('pausing');
      return;
    }
    setTypingPhase((prev) => (prev === 'idle' ? 'typing' : prev));
  }, [arrived, reducedMotion, messageIndex]);

  // Dynamic character-by-character typewriter + pause + erase + random cycle
  useEffect(() => {
    if (!arrived || reducedMotion) return undefined;
    const currentMsg = WELCOME_MESSAGES[messageIndex];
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
        }, 320);
      }
    }

    return () => window.clearTimeout(timerId);
  }, [arrived, reducedMotion, typingPhase, typedText, messageIndex]);

  // Reuse existing robot video asset with live transparent flood-fill alpha matting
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
        const maxDim = 360;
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

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const selectedQuest = QUEST_TRACKS.find((q) => q.id === selectedQuestId) || QUEST_TRACKS[0];

  return (
    <div className="min-h-[100dvh] w-full lobby-stage relative overflow-x-clip pb-safe">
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

      {/* Top HUD Lobby Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#050816]/80 border-b border-cyan-400/15">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 p-[1px] shrink-0 shadow-[0_0_18px_rgba(34,211,238,0.35)]">
              <span className="h-full w-full rounded-[11px] bg-[#070B1F] flex items-center justify-center text-cyan-300">
                <MaterialIcon name="track_changes" className="text-[19px]" />
              </span>
            </span>
            <div className="min-w-0">
              <span className="font-display text-sm sm:text-base font-bold tracking-tight text-white block leading-none truncate">
                g2r2 folks
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-wider uppercase text-cyan-300/90 mt-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Skill World Lobby
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('quests')}
              className="hover:text-cyan-300 transition"
            >
              Quests
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('level-up')}
              className="hover:text-cyan-300 transition"
            >
              Level Up
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('achievements')}
              className="hover:text-cyan-300 transition"
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('community-hub')}
              className="hover:text-cyan-300 transition"
            >
              Community Hub
            </button>
          </nav>

          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white text-xs font-bold shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:brightness-110 active:scale-[0.98] transition shrink-0"
          >
            <span>Enter World</span>
            <MaterialIcon name="login" className="text-[15px]" />
          </button>
        </div>
      </header>

      {/* Main Hero Lobby Stage */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 pt-5 sm:pt-8 pb-16 sm:pb-24 space-y-16 sm:space-y-24">
        <section className="relative flex flex-col items-center">
          {/* Immersive Robot Stage + Subtle Flanking Game HUD Widgets (Desktop/Tablet) */}
          <div className="relative w-full min-h-[210px] sm:min-h-[270px] flex flex-col items-center justify-end">
            {/* Left Floating HUD (Subtle, Tablet/Desktop only so it never covers text or robot) */}
            <div className="hidden md:flex flex-col gap-2.5 absolute left-0 lg:left-4 top-4 w-52 lobby-hud-float pointer-events-none select-none opacity-90">
              <div className="rounded-xl bg-[#0B112B]/80 backdrop-blur-md border border-cyan-400/25 p-3 shadow-[0_0_24px_rgba(34,211,238,0.12)]">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  <span>LVL 12 · PATHFINDER</span>
                  <span>82%</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_10px_rgba(34,211,238,0.7)]" />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>2,480 XP</span>
                  <span>Next: 3,000</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0B112B]/75 backdrop-blur-md border border-purple-400/25 px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-medium">Full Stack Track</span>
                <span className="font-mono font-bold text-purple-300">84%</span>
              </div>
            </div>

            {/* Right Floating HUD (Subtle, Tablet/Desktop only) */}
            <div className="hidden md:flex flex-col gap-2.5 absolute right-0 lg:right-4 top-4 w-52 lobby-hud-float lobby-hud-float--delayed pointer-events-none select-none opacity-90">
              <div className="rounded-xl bg-[#0B112B]/80 backdrop-blur-md border border-purple-400/25 p-3 shadow-[0_0_24px_rgba(168,85,247,0.12)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300">
                    XP GAINED TODAY
                  </span>
                  <MaterialIcon name="bolt" className="text-[15px] text-amber-300" />
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold text-white">+420 XP</span>
                  <span className="text-[10px] font-mono text-emerald-300">7d Streak</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#0B112B]/75 backdrop-blur-md border border-blue-400/25 px-3 py-2 flex items-center gap-2 text-[11px]">
                <MaterialIcon name="military_tech" className="text-[16px] text-cyan-300 shrink-0" />
                <span className="text-slate-200 font-medium truncate">
                  Badge: Quest Master
                </span>
              </div>
            </div>

            {/* Existing Robot Character Walking from Left Edge to Center Spotlight */}
            <div className="relative flex flex-col items-center justify-end">
              <div
                className="absolute -bottom-2 w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-gradient-to-tr from-cyan-500/15 via-blue-500/10 to-purple-500/20 blur-2xl pointer-events-none"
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
              <div
                className={`relative z-10 ${
                  reducedMotion
                    ? 'robo-walker--reduced'
                    : arrived
                      ? 'robo-walker--arrived'
                      : 'robo-walker'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  className="w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 object-contain"
                  aria-label="Animated welcome robot"
                />
              </div>
              <div
                className={`lobby-holo-ring -mt-4 ${
                  arrived ? 'opacity-100 scale-100' : 'opacity-40 scale-90'
                }`}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Typewriter Welcome Dialog Synchronized with Robot Arrival */}
          <div className="mt-4 sm:mt-5 w-full max-w-2xl">
            <div className="rounded-2xl bg-[#0B112B]/85 backdrop-blur-xl border border-cyan-400/40 shadow-[0_0_32px_rgba(34,211,238,0.18)] px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300">
                  <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                  ROBO GUIDE // WELCOME SIGNAL
                </span>
                <span className="text-[10px] font-mono text-purple-300/90">
                  {arrived ? 'LINK ACTIVE' : 'INCOMING...'}
                </span>
              </div>
              <div className="min-h-[3.2rem] sm:min-h-[2rem] flex items-center justify-center text-center">
                <p className="font-mono text-sm sm:text-base md:text-lg font-semibold tracking-wide text-cyan-100">
                  {arrived ? typedText : 'Initializing welcome sequence...'}
                  <span
                    className="inline-block w-2 h-4 sm:h-5 ml-1.5 align-middle bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)] robo-cursor-blink"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Compact HUD Strip (Visible below Robot/Dialog on small screens only) */}
          <div className="mt-3 flex md:hidden flex-wrap items-center justify-center gap-2 w-full">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B112B]/85 border border-cyan-400/30 text-[11px] font-mono text-cyan-200">
              <MaterialIcon name="military_tech" className="text-[14px] text-cyan-300" />
              LVL 12 · 2,480 XP
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B112B]/85 border border-purple-400/30 text-[11px] font-mono text-purple-200">
              <MaterialIcon name="bolt" className="text-[14px] text-amber-300" />
              +420 XP Today
            </span>
          </div>

          {/* Hero Copy & CTAs */}
          <div className="mt-6 sm:mt-8 max-w-3xl mx-auto text-center space-y-4">
            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.14]">
              YOUR SKILLS. YOUR JOURNEY.{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                YOUR LEVEL UP.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
              Track your progress, unlock achievements, share your milestones and grow together.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2 max-w-md sm:max-w-none mx-auto">
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 text-white px-6 py-3.5 text-sm sm:text-base font-bold tracking-wide shadow-[0_0_28px_rgba(59,130,246,0.45)] hover:shadow-[0_0_36px_rgba(34,211,238,0.55)] hover:-translate-y-0.5 active:scale-[0.98] transition"
              >
                <MaterialIcon name="sports_esports" className="text-[20px]" />
                <span>ENTER YOUR WORLD</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('quests')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B112B]/80 backdrop-blur-md border border-cyan-400/40 text-cyan-200 px-6 py-3.5 text-sm sm:text-base font-bold tracking-wide hover:bg-cyan-500/15 hover:border-cyan-300 hover:-translate-y-0.5 transition"
              >
                <span>EXPLORE SKILLS</span>
                <MaterialIcon name="explore" className="text-[19px]" />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 1: YOUR QUESTS */}
        <section id="quests" className="scroll-mt-20 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300">
                <MaterialIcon name="sports_esports" className="text-[14px]" />
                01 // Skill Worlds
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
                YOUR QUESTS
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Discover available learning groups and skill-development activities.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-[11px] font-mono text-cyan-200">
              {QUEST_TRACKS.length} Active Arenas
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUEST_TRACKS.map((quest) => {
              const isSelected = selectedQuestId === quest.id;
              return (
                <button
                  key={quest.id}
                  type="button"
                  onClick={() => setSelectedQuestId(quest.id)}
                  className={`text-left rounded-2xl bg-[#0B112B]/85 backdrop-blur-md border p-4 sm:p-5 transition duration-200 hover:-translate-y-1 flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-cyan-400 shadow-[0_0_28px_rgba(34,211,238,0.24)]'
                      : `border-white/10 ${quest.borderGlow}`
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`h-10 w-10 rounded-xl bg-gradient-to-br ${quest.accent} text-white flex items-center justify-center shadow-lg`}
                      >
                        <MaterialIcon name={quest.icon} className="text-[21px]" />
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/10 text-cyan-200">
                        {quest.xp}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300">
                        {quest.level} · {quest.quests} Quests
                      </span>
                      <h3 className="font-display text-base font-bold text-white mt-0.5">
                        {quest.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        {quest.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {quest.skills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-slate-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#0B112B]/80 border border-cyan-400/25 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                Selected Arena Briefing
              </span>
              <p className="text-sm font-semibold text-white">
                {selectedQuest.title} — {selectedQuest.quests} structured missions waiting ({selectedQuest.xp})
              </p>
            </div>
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold hover:bg-cyan-500/30 transition shrink-0"
            >
              Join Quest Cohort
              <MaterialIcon name="arrow_forward" className="text-[15px]" />
            </button>
          </div>
        </section>

        {/* SECTION 2: LEVEL UP */}
        <section id="level-up" className="scroll-mt-20 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-purple-300">
              <MaterialIcon name="trending_up" className="text-[14px]" />
              02 // Progression Engine
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              LEVEL UP
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Track your learning progress, completed tasks and milestones.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-[#0B112B]/85 backdrop-blur-md border border-purple-400/25 p-5 sm:p-6 space-y-5 shadow-[0_0_30px_rgba(168,85,247,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Rank &amp; XP Trajectory
                  </h3>
                  <p className="text-xs text-slate-300">
                    Every verified task &amp; showcase build pushes your mastery tier forward
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/40 text-xs font-mono font-bold text-purple-200">
                  2,480 / 4,000 XP
                </span>
              </div>

              <div className="space-y-3.5">
                {LEVEL_MILESTONES.map((step) => (
                  <div key={step.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white inline-flex items-center gap-1.5">
                        <MaterialIcon
                          name={step.done ? 'check_circle' : 'radio_button_unchecked'}
                          className={`text-[15px] ${
                            step.done ? 'text-emerald-400' : 'text-cyan-300'
                          }`}
                        />
                        {step.label}
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {step.xp} · {step.pct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          step.done
                            ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                            : 'bg-gradient-to-r from-blue-500 to-purple-500'
                        }`}
                        style={{ width: `${step.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#0B112B]/85 backdrop-blur-md border border-blue-400/25 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-white">
                  Daily Mission Loop
                </h3>
                {[
                  {
                    step: '01',
                    title: 'Accept Cohort Tasks',
                    detail: 'Receive skill-linked challenges & tests from your Team Lead.',
                  },
                  {
                    step: '02',
                    title: 'Submit Project Evidence',
                    detail: 'Attach live repo links, demos, or files to clear the milestone.',
                  },
                  {
                    step: '03',
                    title: 'Showcase Independent Builds',
                    detail: 'Publish personal creations directly to your cohort spotlight.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start gap-3"
                  >
                    <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/40 font-mono text-[11px] font-bold text-cyan-300 shrink-0">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-white">{item.title}</h4>
                      <p className="text-[11px] text-slate-300 mt-0.5">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: ACHIEVEMENTS UNLOCKED */}
        <section id="achievements" className="scroll-mt-20 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300">
              <MaterialIcon name="emoji_events" className="text-[14px]" />
              03 // Trophy Vault
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              ACHIEVEMENTS UNLOCKED
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Showcase accomplishments, badges and personal achievements.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ACHIEVEMENTS.map((badge) => {
              const active = activeBadgeId === badge.id;
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => setActiveBadgeId(badge.id)}
                  className={`text-left rounded-2xl bg-[#0B112B]/85 backdrop-blur-md border p-4 sm:p-5 transition duration-200 hover:-translate-y-1 space-y-3 ${
                    active
                      ? 'border-amber-300/70 shadow-[0_0_28px_rgba(251,191,36,0.2)]'
                      : 'border-white/10 hover:border-purple-400/60 hover:shadow-[0_0_24px_rgba(168,85,247,0.18)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center ${badge.badgeClass}`}
                    >
                      <MaterialIcon name={badge.icon} className="text-[20px]" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono font-bold text-amber-200">
                      {badge.rarity}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-white">
                      {badge.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{badge.desc}</p>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">{badge.xp}</span>
                    <span className="text-slate-400">{active ? 'Equipped' : 'Inspect'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: COMMUNITY HUB */}
        <section id="community-hub" className="scroll-mt-20 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.2em] text-emerald-300">
              <MaterialIcon name="hub" className="text-[14px]" />
              04 // Multiplayer Arena
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              COMMUNITY HUB
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Connect with teammates, share projects, publish updates and interact with others.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {COMMUNITY_PILLARS.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl bg-[#0B112B]/85 backdrop-blur-md border border-white/10 hover:border-cyan-400/50 hover:shadow-[0_0_26px_rgba(34,211,238,0.16)] hover:-translate-y-1 transition duration-200 p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <MaterialIcon name={card.icon} className={`text-[24px] ${card.color}`} />
                    <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-mono uppercase tracking-wider text-slate-300">
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{card.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Final Game Lobby Launch Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#0F172A]/95 via-[#1E1B4B]/95 to-[#311042]/95 border border-purple-400/35 p-6 sm:p-10 text-center space-y-4 shadow-[0_0_40px_rgba(168,85,247,0.22)]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-mono uppercase tracking-widest text-cyan-200">
              Ready to Spawn In
            </span>
            <h3 className="font-display text-xl sm:text-3xl font-extrabold text-white">
              Your cohort is live. Step inside and claim your next milestone.
            </h3>
            <div className="pt-1">
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 text-white px-7 py-3.5 text-sm sm:text-base font-bold shadow-[0_0_28px_rgba(34,211,238,0.4)] hover:brightness-110 active:scale-[0.98] transition"
              >
                <span>ENTER YOUR WORLD</span>
                <MaterialIcon name="arrow_forward" className="text-[19px]" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 text-center py-5 px-4 text-xs text-slate-400">
        g2r2 folks · SkillTrack Virtual Learning World
      </footer>
    </div>
  );
}
