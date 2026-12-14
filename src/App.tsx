import { useEffect, useState } from 'react';
import { CreatorAuthView } from './components/CreatorAuthView';
import { CreatorStudio } from './components/CreatorStudio';
import { RecipientPlayView } from './components/RecipientPlayView';
import { ResetPasswordView } from './components/ResetPasswordView';
import { TableBackdrop } from './components/TableBackdrop';
import { api, type CreatorUser, type TopbarNotice } from './lib/api';
import { getSkin } from './skins/registry';

type RouteState =
  | { kind: 'creator' }
  | { kind: 'play'; slug: string }
  | { kind: 'reset'; token: string };

function parseCurrentRoute(): RouteState {
  const path = window.location.pathname;
  const playMatch = path.match(/^\/jogar\/([A-Za-z0-9_-]{20,80})\/?$/);
  if (playMatch) {
    return { kind: 'play', slug: playMatch[1] };
  }
  const resetMatch = path.match(/^\/redefinir-senha\/([A-Za-z0-9_-]{20,100})\/?$/);
  if (resetMatch) {
    return { kind: 'reset', token: resetMatch[1] };
  }
  return { kind: 'creator' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseCurrentRoute());

  // Persistent HttpOnly cookie session restored via /api/auth/me; optional bearer in memory
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [creator, setCreator] = useState<CreatorUser | null>(null);
  const [emailMode, setEmailMode] = useState<string>('local-preview');
  const [topbarNotice, setTopbarNotice] = useState<TopbarNotice | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(
    () => parseCurrentRoute().kind === 'creator'
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseCurrentRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route.kind !== 'creator' || creator) {
      setRestoringSession(false);
      return;
    }

    let active = true;
    setRestoringSession(true);
    api
      .getMe()
      .then((res) => {
        if (!active) return;
        setSessionToken('cookie-session');
        setCreator(res.creator);
        setEmailMode(res.emailMode);
        setTopbarNotice(res.topbarNotice);
      })
      .catch(() => {
        if (!active) return;
        setSessionToken(null);
        setCreator(null);
      })
      .finally(() => {
        if (active) setRestoringSession(false);
      });

    return () => {
      active = false;
    };
  }, [route.kind]);

  function navigateToPlay(slug: string) {
    window.history.pushState({}, '', `/jogar/${slug}`);
    setRoute({ kind: 'play', slug });
  }

  function navigateToCreator() {
    window.history.replaceState({}, '', '/');
    setRoute({ kind: 'creator' });
  }

  async function handleLogout() {
    await api.logout(sessionToken).catch(() => {});
    setSessionToken(null);
    setCreator(null);
    setTopbarNotice(null);
  }

  if (route.kind === 'play') {
    return <RecipientPlayView slug={route.slug} />;
  }

  if (route.kind === 'reset') {
    return (
      <ResetPasswordView
        token={route.token}
        onResetSuccess={(token, user, mode, notice) => {
          setSessionToken(token);
          setCreator(user);
          setEmailMode(mode);
          setTopbarNotice(notice);
          navigateToCreator();
        }}
        onBackToLogin={navigateToCreator}
      />
    );
  }

  if (restoringSession) {
    return (
      <TableBackdrop skin={getSkin('natal')}>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="rounded-2xl bg-[#120d0b]/85 border border-white/10 px-6 py-4 text-sm text-[#e5d9cc] backdrop-blur-md">
            Abrindo seus bastidores...
          </div>
        </div>
      </TableBackdrop>
    );
  }

  if (sessionToken && creator) {
    return (
      <CreatorStudio
        sessionToken={sessionToken}
        creator={creator}
        emailMode={emailMode}
        topbarNotice={topbarNotice}
        onDismissNotice={() => setTopbarNotice(null)}
        onLogout={handleLogout}
        onOpenPlayPath={navigateToPlay}
      />
    );
  }

  return (
    <CreatorAuthView
      onAuthenticated={(token, user, mode, notice) => {
        setSessionToken(token);
        setCreator(user);
        setEmailMode(mode);
        setTopbarNotice(notice);
      }}
    />
  );
}
