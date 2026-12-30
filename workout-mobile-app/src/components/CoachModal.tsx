import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkPlus, Bot, Check, Dumbbell, Send, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../auth/AuthContext';

interface SuggestedExercise {
  ejercicioId: string;
  nombre: string;
  series: string;
  repeticiones: string;
  tiempoDescanso: string;
}

interface SuggestedRoutine {
  nombre: string;
  descripcion: string;
  dias: string[];
  ejercicios: SuggestedExercise[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedRoutine?: SuggestedRoutine | null;
  saved?: boolean;
}

interface CoachModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Ármame una rutina de espalda y bíceps',
  'Rutina de pierna y glúteo',
  '¿Cuánto descanso entre series?',
  'Analiza mi progreso',
];

export function CoachModal({ isOpen, onClose }: CoachModalProps) {
  const { user, openAuthModal } = useAuth();
  const [mode, setMode] = useState<'unconfigured' | 'gemini' | 'groq' | 'local-backup'>('gemini');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '¡Hola! Soy tu Coach IA de WorkOut Black. Pídeme que te arme una rutina con los ejercicios del gym o pregúntame sobre descansos, series y progreso.',
    },
  ]);

  useEffect(() => {
    if (!isOpen) return;
    apiRequest<{ mode: 'unconfigured' | 'gemini' | 'groq' | 'local-backup' }>('/coach/status')
      .then((data) => setMode(data.mode ?? 'unconfigured'))
      .catch(() => setMode('unconfigured'));
  }, [isOpen]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiRequest<{
        mode: 'unconfigured' | 'gemini' | 'groq' | 'local-backup';
        reply: string;
        suggestedRoutine?: SuggestedRoutine | null;
      }>('/coach/chat', {
        method: 'POST',
        body: JSON.stringify({ message: clean }),
      });

      setMode(data.mode ?? 'gemini');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          suggestedRoutine: data.suggestedRoutine ?? null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? `No pude responder ahorita: ${err.message}`
              : 'Ocurrió un error al consultar el Coach IA.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const saveRoutineFromCoach = async (msgId: string, routine: SuggestedRoutine) => {
    const persist = async () => {
      setSavingId(msgId);
      try {
        await apiRequest('/routines/mine', {
          method: 'POST',
          body: JSON.stringify(routine),
        });
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, saved: true } : m)),
        );
      } catch {
        // handled silently or keep button active
      } finally {
        setSavingId(null);
      }
    };

    if (!user) {
      openAuthModal(() => {
        void persist();
      });
      return;
    }

    await persist();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            className="flex h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-[#111216] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-400/15 text-yellow-400">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-black text-white">Coach IA</h2>
                    <span className="rounded-full border border-yellow-400/40 bg-yellow-400/10 px-2 py-0.5 text-[10px] font-bold uppercase text-yellow-300">
                      {mode === 'unconfigured'
                        ? 'Sin API Key'
                        : mode === 'local-backup'
                          ? 'Respaldo Rápido'
                          : mode}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Entrenador personal conectado a tu gimnasio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-800/70 px-4 py-2.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="shrink-0 rounded-full border border-zinc-800 bg-[#171920] px-3 py-1 text-[11px] font-medium text-zinc-300 hover:border-yellow-400/60 hover:text-yellow-300"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-yellow-400 font-semibold text-black'
                        : 'border border-zinc-800 bg-[#161820] text-zinc-200'
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.suggestedRoutine && (
                    <div className="mt-2 w-full max-w-[92%] space-y-2.5 rounded-2xl border border-yellow-400/35 bg-[#15171e] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Dumbbell className="h-4 w-4 text-yellow-400" />
                          <span className="text-xs font-extrabold text-white">
                            {m.suggestedRoutine.nombre}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400">
                          {m.suggestedRoutine.dias.join(', ')}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {m.suggestedRoutine.ejercicios.map((ex) => (
                          <div
                            key={ex.ejercicioId}
                            className="flex items-center justify-between rounded-lg bg-[#0d0e12] px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="truncate font-semibold text-zinc-200">
                              {ex.nombre}
                            </span>
                            <span className="shrink-0 pl-2 text-yellow-400">
                              {ex.series} · {ex.repeticiones}
                            </span>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={m.saved || savingId === m.id}
                        onClick={() => void saveRoutineFromCoach(m.id, m.suggestedRoutine!)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                          m.saved
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'bg-yellow-400 text-black hover:bg-yellow-300'
                        }`}
                      >
                        {m.saved ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Guardada en Tus Rutinas
                          </>
                        ) : savingId === m.id ? (
                          'Guardando...'
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            Guardar en Tus Rutinas
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-yellow-400" />
                  Pensando tu respuesta...
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-zinc-800 bg-[#0d0e12] p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pide una rutina o pregunta al Coach..."
                className="flex-1 rounded-xl border border-zinc-800 bg-[#14161c] px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-yellow-400"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400 text-black hover:bg-yellow-300 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
