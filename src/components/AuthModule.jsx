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
    <div className="h-[100dvh] w-full bg-[#0b0f0c] flex flex-col justify-center overflow-hidden relative pb-safe">
      {/* Animated Eagle Hero Backdrop */}
      <iframe
        src="/landing.html"
        title="The EagleX Hero Scene"
        aria-hidden="true"
        tabIndex={-1}
        className="fixed inset-0 w-full h-full border-0 pointer-events-none select-none z-0"
      />

      {/* Eagle Standing Directly on Top of the Sign In Card (Fixed Viewport, No Scroll) */}
      <main className="relative z-10 h-full flex items-center justify-center px-3 py-2 sm:px-6 sm:py-4 overflow-hidden">
        <div className="relative w-full max-w-md animate-surface-enter flex flex-col items-center">
          {/* Spread-wing Eagle perched directly on the top edge of the Sign In box */}
          <div className="relative z-20 w-[220px] sm:w-[300px] -mb-[12px] sm:-mb-[16px] pointer-events-none select-none">
            <img
              src="/icons/eagle-hero.webp"
              alt="Bald eagle perched on Sign In card"
              className="w-full h-auto block drop-shadow-[0_10px_14px_rgba(10,22,10,0.45)]"
            />
          </div>

          <div className="relative z-10 w-full rounded-xl sm:rounded-2xl bg-white/95 backdrop-blur-md border border-amber-200 shadow-[0_24px_60px_rgba(8,18,10,0.5)] p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
            {/* Realistic talon contact shadow on the top edge of the Sign In box */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 h-2.5 w-32 sm:w-40 rounded-full bg-slate-950/35 blur-[4px]"
            />
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-9 w-9 rounded-xl bg-amber-50 overflow-hidden border border-amber-200 flex items-center justify-center shrink-0 shadow-sm p-0.5">
                  <img
                    src="/icons/eagle-logo.png"
                    alt="The EagleX logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 block leading-none">
                    The EagleX
                  </span>
                  <span className="text-[11px] text-amber-700 font-semibold">
                    SkillTrack Learning Platform
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-2 sm:pt-2.5">
              <h1 className="font-headline text-lg sm:text-xl font-bold text-slate-900">
                Sign In
              </h1>
              <p className="text-xs text-slate-700 mt-0.5">
                Enter your Admin or Student credentials to open your workspace.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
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
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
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
                className="w-full rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white py-2.5 px-4 text-sm font-semibold transition disabled:opacity-60 shadow-md shadow-amber-900/20"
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
