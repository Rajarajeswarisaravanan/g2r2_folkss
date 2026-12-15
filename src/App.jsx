import React, { Component, Suspense, lazy, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AuthModule from './components/AuthModule';
import LandingPage from './components/LandingPage';
import { ToastBanner } from './components/SharedUI';

const StudentModule = lazy(() => import('./components/StudentModule'));
const LeadModule = lazy(() => import('./components/LeadModule'));
const AdminModule = lazy(() => import('./components/AdminModule'));

class WorkspaceErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  async handleResetCache() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore cache cleanup failures
    }
    window.location.reload();
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7FF] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-purple-200 p-6 shadow-lg space-y-3 text-center">
            <h2 className="font-headline text-lg font-bold text-slate-900">
              Something went wrong loading this view
            </h2>
            <p className="text-xs text-slate-600 break-words">
              {String(this.state.error?.message || this.state.error)}
            </p>
            <button
              type="button"
              onClick={() => this.handleResetCache()}
              className="px-4 py-2 rounded-lg bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800 transition"
            >
              Reload &amp; Clear Cache
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PortalFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-sm font-semibold text-stone-600">
      Loading workspace...
    </div>
  );
}

function AppRouter() {
  const { authRole, toast } = useApp();
  const [enteredLogin, setEnteredLogin] = useState(false);

  return (
    <WorkspaceErrorBoundary>
      <Suspense fallback={<PortalFallback />}>
        {!authRole && !enteredLogin && (
          <LandingPage onContinue={() => setEnteredLogin(true)} />
        )}
        {!authRole && enteredLogin && (
          <AuthModule onBack={() => setEnteredLogin(false)} />
        )}
        {authRole === 'student' && <StudentModule />}
        {authRole === 'lead' && <LeadModule />}
        {authRole === 'admin' && <AdminModule />}
        <ToastBanner toast={toast} />
      </Suspense>
    </WorkspaceErrorBoundary>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
