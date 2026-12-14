import { useEffect, useState } from 'react';
import { CreatorAuthView } from './components/CreatorAuthView';
import { CreatorStudio } from './components/CreatorStudio';
import { RecipientPlayView } from './components/RecipientPlayView';
import { api, type CreatorUser, type TopbarNotice } from './lib/api';

type RouteState =
  | { kind: 'creator' }
  | { kind: 'play'; slug: string };

function parseCurrentRoute(): RouteState {
  const path = window.location.pathname;
  const playMatch = path.match(/^\/jogar\/([A-Za-z0-9_-]{20,80})\/?$/);
  if (playMatch) {
    return { kind: 'play', slug: playMatch[1] };
  }
  return { kind: 'creator' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseCurrentRoute());

  // Session token held in React memory
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [creator, setCreator] = useState<CreatorUser | null>(null);
  const [emailMode, setEmailMode] = useState<string>('local-preview');
  const [topbarNotice, setTopbarNotice] = useState<TopbarNotice | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseCurrentRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateToPlay(slug: string) {
    window.history.pushState({}, '', `/jogar/${slug}`);
    setRoute({ kind: 'play', slug });
  }

  async function handleLogout() {
    if (sessionToken) {
      await api.logout(sessionToken).catch(() => {});
    }
    setSessionToken(null);
    setCreator(null);
    setTopbarNotice(null);
  }

  if (route.kind === 'play') {
    return <RecipientPlayView slug={route.slug} />;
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
