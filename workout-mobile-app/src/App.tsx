import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Calendar, Home, MapPin, User } from 'lucide-react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AuthModal } from './auth/AuthModal';
import { CoachModal } from './components/CoachModal';
import { HomeAnatomyModule } from './modules/HomeAnatomyModule';
import { SplitModule } from './modules/SplitModule';
import { ProfileModule } from './modules/ProfileModule';

type Tab = 'home' | 'split' | 'profile';

function MainShell() {
  const [tab, setTab] = useState<Tab>('home');
  const [coachOpen, setCoachOpen] = useState(false);
  const { user, openAuthModal } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0c10]">
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#0b0c10]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <img
            src="/images/workout-black-logo.png"
            alt="WorkOut Black"
            className="h-7 w-auto object-contain"
          />

          <nav className="flex items-center gap-1 rounded-full border border-zinc-800 bg-[#14161c] p-1">
            <button
              onClick={() => setTab('home')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'home'
                  ? 'bg-yellow-400 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Inicio
            </button>
            <button
              onClick={() => setTab('split')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'split'
                  ? 'bg-yellow-400 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Split Semanal
            </button>
            <button
              onClick={() => setTab('profile')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'profile'
                  ? 'bg-yellow-400 text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Mi Perfil
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-zinc-800 bg-[#14161c] px-3 py-1.5 text-xs font-medium text-zinc-200 sm:inline-flex">
              <MapPin className="h-3.5 w-3.5 text-yellow-400" />
              Sede Principal
            </span>
            <button
              onClick={() => (user ? setTab('profile') : openAuthModal())}
              className="rounded-full border border-zinc-800 bg-[#14161c] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-yellow-400"
            >
              {user ? user.nombreUsuario ?? 'Mi cuenta' : 'Entrar'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === 'home' && <HomeAnatomyModule />}
            {tab === 'split' && <SplitModule />}
            {tab === 'profile' && <ProfileModule />}
          </motion.div>
        </AnimatePresence>
      </main>

      <button
        type="button"
        onClick={() => setCoachOpen(true)}
        className="fixed right-4 bottom-5 z-40 flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-xs font-black text-black shadow-lg shadow-yellow-400/20 transition hover:scale-105 hover:bg-yellow-300"
      >
        <Bot className="h-4 w-4" />
        Coach IA
      </button>

      <CoachModal isOpen={coachOpen} onClose={() => setCoachOpen(false)} />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}
