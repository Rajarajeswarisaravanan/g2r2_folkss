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

      {/* Top gradient purple-to-pink accent bar */}
      <div className="h-1.5 w-full bg-purple-pink-gradient relative z-10 shrink-0" />

      {/* Top-Left App Logo Button to Return to Landing Page */}
      {onBack && (
        <div className="relative z-20 px-3 pt-3 sm:px-6 sm:pt-4 flex items-center justify-start">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to welcome lobby"
            className="inline-flex items-center gap-2 rounded-xl bg-black/45 hover:bg-black/65 border border-white/20 backdrop-blur-md px-2.5 py-1.5 text-white shadow-lg transition group"
          >
            <span className="h-8 w-8 rounded-lg bg-black overflow-hidden border border-white/15 shrink-0 flex items-center justify-center">
              <img
                src="/icons/logo.jpeg"
                alt="g2r2 folks logo"
                className="h-full w-full object-cover"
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
      <main className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-md space-y-3 sm:space-y-4 animate-surface-enter">
          <div className="rounded-xl sm:rounded-2xl bg-surface-bright/95 backdrop-blur-md border border-white/25 shadow-2xl p-4 sm:p-8 space-y-4 sm:space-y-5">
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-10 w-10 rounded-xl bg-black overflow-hidden border border-slate-800/30 flex items-center justify-center shrink-0 shadow-sm">
                  <img
                    src="/icons/logo.jpeg"
                    alt="g2r2 folks logo"
                    className="h-full w-full object-cover"
                  />
                </span>
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-primary block leading-none">
                    g2r2 folks
                  </span>
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    SkillTrack Learning Platform
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-outline-variant pt-3 sm:pt-4">
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
                Sign In
              </h1>
              <p className="text-xs text-on-surface-variant mt-0.5 sm:mt-1">
                Enter your Admin or Student credentials to open your workspace.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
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
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 sm:py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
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
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 sm:py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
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
                className="w-full rounded-lg bg-purple-pink-gradient text-white py-2.5 px-4 text-sm font-semibold hover:opacity-95 transition disabled:opacity-60 shadow-sm"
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
