import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MaterialIcon } from './SharedUI';

export default function AuthModule({ onBack }) {
  const {
    signInWithCredentials,
  } = useApp();

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (authBusy) return;
    setLoginError('');
    setAuthBusy(true);
    try {
      const result = await signInWithCredentials(loginIdentifier, loginPassword);
      if (!result.ok) {
        setLoginError(result.error);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full auth-3d-stage flex flex-col justify-between overflow-hidden relative pb-safe">
      {/* 3D Motion Thin Orange & Blue Background Lines */}
      <div className="auth-3d-grid" aria-hidden="true" />
      <div className="auth-3d-lines-layer" aria-hidden="true">
        <span className="auth-line auth-line-orange auth-line-1" />
        <span className="auth-line auth-line-blue auth-line-2" />
        <span className="auth-line auth-line-orange auth-line-3" />
        <span className="auth-line auth-line-blue auth-line-4" />
        <span className="auth-line auth-line-orange auth-line-5" />
      </div>

      {/* Top gradient sky-blue to bright-orange accent bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-300 via-orange-500 to-sky-400 relative z-10 shrink-0" />

      {/* Top-Left App Logo Button to Return to Landing Page */}
      {onBack && (
        <div className="relative z-20 px-3 pt-3 sm:px-6 sm:pt-4 flex items-center justify-start">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to welcome lobby"
            className="inline-flex items-center gap-2 rounded-xl bg-black/45 hover:bg-black/65 border border-white/20 backdrop-blur-md px-2.5 py-1.5 text-white shadow-lg transition group"
          >
            <span className="h-8 w-8 rounded-lg bg-white/10 overflow-hidden border border-white/15 shrink-0 flex items-center justify-center p-0.5">
              <img
                src="/icons/eagle-logo.png"
                alt="EagleX Assemble logo"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="text-xs font-semibold tracking-wide pr-1 inline-flex items-center gap-1 text-white/95 group-hover:text-white">
              <MaterialIcon name="arrow_back" className="text-[14px]" />
              <span>Lobby</span>
            </span>
          </button>
        </div>
      )}

      {/* Centered Sign In Container (Desktop & Mobile) */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 pt-12 sm:pt-14">
        <div className="relative w-full max-w-md space-y-3 sm:space-y-4 animate-surface-enter">
          <img
            src="/icons/eagle-logo.png"
            alt="EagleX Assemble mascot"
            className="pointer-events-none select-none absolute -top-12 -right-2 sm:-top-16 sm:-right-8 z-20 h-24 w-24 sm:h-32 sm:w-32 object-contain drop-shadow-[0_12px_20px_rgba(15,23,42,0.38)]"
          />
          <div className="rounded-xl sm:rounded-2xl bg-white/95 backdrop-blur-md border border-sky-200/80 shadow-[0_24px_60px_rgba(3,105,161,0.35)] p-4 sm:p-8 space-y-4 sm:space-y-5">
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-3 pr-16 sm:pr-20">
              <div className="flex items-center gap-2.5">
                <span className="h-10 w-10 rounded-xl bg-sky-50 overflow-hidden border border-sky-200 flex items-center justify-center shrink-0 shadow-sm p-0.5">
                  <img
                    src="/icons/eagle-logo.png"
                    alt="EagleX Assemble logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-sky-700 block leading-none">
                    EagleX Assemble
                  </span>
                  <span className="text-[11px] text-orange-600 font-semibold">
                    SkillTrack Learning Platform
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-sky-100 pt-3 sm:pt-4">
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-slate-900">
                Sign In
              </h1>
              <p className="text-xs text-slate-600 mt-0.5 sm:mt-1">
                Enter your Admin or Student credentials to open your workspace.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  D.No or Username
                </label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => {
                    setLoginIdentifier(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="e.g., 24UCS101 or admin"
                  className="w-full rounded-lg border border-sky-200 bg-sky-50/40 px-3 py-2 sm:py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setLoginError('');
                    }}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-sky-200 bg-sky-50/40 px-3 py-2 sm:py-2.5 pr-10 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-400/40 focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-sky-700"
                    aria-label="Toggle password visibility"
                  >
                    <MaterialIcon
                      name={showLoginPass ? 'visibility_off' : 'visibility'}
                      className="text-[18px]"
                    />
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-lg bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white py-2.5 px-4 text-sm font-semibold transition disabled:opacity-60 shadow-md shadow-orange-500/25"
              >
                {authBusy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
