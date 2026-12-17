import React, { Component } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import AuthModule from './components/AuthModule';
import StudentModule from './components/StudentModule';
import LeadModule from './components/LeadModule';
import AdminModule from './components/AdminModule';
import { ToastBanner } from './components/SharedUI';

class WorkspaceErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    const msg = String(error?.message || error || '');
    if (
      /reading 'default'|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
        msg
      ) &&
      !sessionStorage.getItem('eaglex_chunk_recovered')
    ) {
      sessionStorage.setItem('eaglex_chunk_recovered', '1');
      this.handleResetCache();
    }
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

function AppRouter() {
  const { authRole, toast } = useApp();

  return (
    <>
      {!authRole && <AuthModule />}
      {authRole === 'student' && <StudentModule />}
      {authRole === 'lead' && <LeadModule />}
      {authRole === 'admin' && <AdminModule />}
      <ToastBanner toast={toast} />
    </>
  );
}

export default function App() {
  return (
    <WorkspaceErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </WorkspaceErrorBoundary>
  );
}
