import React, { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StudioProvider } from './context/StudioContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { MobileRemotePage } from './pages/MobileRemotePage';
import { DownloadsPage } from './pages/DownloadsPage';
import { OverlayPage } from './pages/OverlayPage';
import { PublicRequestPage } from './pages/PublicRequestPage';
import type { OverlayWidgetType } from './types/studio';

const VALID_OVERLAYS: OverlayWidgetType[] = ['alerts', 'chat', 'donations', 'music', 'goal', 'events'];

function RouterView() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (path: string) => {
    if (path === pathname) return;
    window.history.pushState({}, '', path);
    setPathname(path);
    window.scrollTo(0, 0);
  };

  if (pathname.startsWith('/overlay/')) {
    const widget = pathname.replace('/overlay/', '').split('/')[0] as OverlayWidgetType;
    if (VALID_OVERLAYS.includes(widget)) {
      return <OverlayPage widgetType={widget} />;
    }
  }

  if (pathname.startsWith('/public/')) {
    const channelId = pathname.replace('/public/', '').split('/')[0] || 'default';
    return <PublicRequestPage channelId={channelId} onNavigate={navigate} />;
  }

  if (pathname === '/auth') {
    return <AuthPage onNavigate={navigate} />;
  }

  if (pathname === '/dashboard') {
    return <DashboardPage onNavigate={navigate} />;
  }

  if (pathname === '/mobile') {
    return <MobileRemotePage onNavigate={navigate} />;
  }

  if (pathname === '/downloads') {
    return <DownloadsPage onNavigate={navigate} />;
  }

  return <LandingPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioProvider>
        <RouterView />
      </StudioProvider>
    </ErrorBoundary>
  );
}
