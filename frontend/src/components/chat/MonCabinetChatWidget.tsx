import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, RotateCcw, SendHorizontal, X } from 'lucide-react';
import SignalOrb from '../ui/SignalOrb';
import LatticeLoader from '../ui/LatticeLoader';
import { ChatMarkdown } from './ChatMarkdown';
import { useAuthStore } from '../../stores/authStore';

interface ChatAction {
  label: string;
  type: 'NAVIGATE';
  route: string;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: string;
  actions?: ChatAction[];
  suggestions?: string[];
}

interface ChatApiResponse {
  conversationId: string;
  message: string;
  actions?: ChatAction[];
  suggestions?: string[];
}

const STORAGE_KEY = 'moncabinet-assistant-session-v1';
const API_BASE = import.meta.env.VITE_API_URL || '';

const INITIAL_WELCOME =
  'Bonjour ! Bienvenue sur MonCabinet. Je suis votre assistant virtuel. Je peux vous aider à découvrir nos services, trouver les bonnes fonctionnalités ou vous accompagner dans votre inscription.\n\nComment puis-je vous aider aujourd’hui ?';

const INITIAL_SUGGESTIONS = [
  'Je suis un patient.',
  'Je souhaite inscrire mon cabinet.',
  'Je suis praticien.',
  'Découvrir les fonctionnalités.',
  'Comprendre les tarifs.',
];

function nowTimeLabel(): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return '';
  }
}

function createWelcomeMessage(): ChatMessageItem {
  return {
    id: 'welcome',
    role: 'assistant',
    content: INITIAL_WELCOME,
    timestamp: nowTimeLabel(),
    suggestions: INITIAL_SUGGESTIONS,
  };
}

function loadSession(): { conversationId: string | null; messages: ChatMessageItem[] } {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { conversationId: null, messages: [createWelcomeMessage()] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
      return { conversationId: null, messages: [createWelcomeMessage()] };
    }
    return {
      conversationId: typeof parsed.conversationId === 'string' ? parsed.conversationId : null,
      messages: parsed.messages.slice(-30),
    };
  } catch {
    return { conversationId: null, messages: [createWelcomeMessage()] };
  }
}

function isSafeInternalRoute(route: string): boolean {
  return typeof route === 'string' && route.startsWith('/') && !route.startsWith('//');
}

export const MonCabinetChatWidget: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(() => loadSession().conversationId);
  const [messages, setMessages] = useState<ChatMessageItem[]>(() => loadSession().messages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [orbSpeaking, setOrbSpeaking] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const speakingTimerRef = useRef<number | null>(null);

  const isHiddenRoute = pathname.startsWith('/super-admin');

  const userType = useMemo(() => {
    if (!user || !user.roles?.length) return 'VISITOR';
    return user.roles[0];
  }, [user]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ conversationId, messages: messages.slice(-30) })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [conversationId, messages]);

  useEffect(() => {
    if (isOpen) {
      if (typeof endRef.current?.scrollIntoView === 'function') {
        endRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages, loading, reduceMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);
    };
  }, []);

  if (isHiddenRoute) return null;

  const orbState = loading ? 'thinking' : orbSpeaking ? 'speaking' : hovered && !isOpen ? 'listening' : 'idle';

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: nowTimeLabel(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (accessToken && !accessToken.startsWith('moncabinet-demo-')) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch(`${API_BASE}/api/chat/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          conversationId,
          message: text,
          context: {
            currentPage: pathname,
            userType,
          },
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        const errorMessage =
          (payload && typeof payload.message === 'string' && payload.message) ||
          'L’assistant est momentanément indisponible. Veuillez réessayer dans quelques instants.';
        throw new Error(errorMessage);
      }

      const data = payload as ChatApiResponse;
      if (data.conversationId) {
        setConversationId(data.conversationId);
      }

      const safeActions = (data.actions || []).filter(
        (a) => a && a.label && isSafeInternalRoute(a.route)
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.message,
          timestamp: nowTimeLabel(),
          actions: safeActions,
          suggestions: data.suggestions,
        },
      ]);

      setOrbSpeaking(true);
      if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = window.setTimeout(() => setOrbSpeaking(false), 1800);
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Impossible de contacter l’assistant. Vérifiez votre connexion.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          content: errText,
          timestamp: nowTimeLabel(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    const prevId = conversationId;
    setConversationId(null);
    setMessages([createWelcomeMessage()]);
    setInput('');
    if (prevId) {
      fetch(`${API_BASE}/api/chat/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: prevId }),
      }).catch(() => {});
    }
    inputRef.current?.focus();
  };

  const handleActionClick = (route: string) => {
    if (!isSafeInternalRoute(route)) return;
    navigate(route);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6 no-print">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Assistant MonCabinet"
            initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-[min(580px,calc(100dvh-6.5rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-white/95 shadow-[0_24px_64px_-20px_rgba(15,23,42,0.28)] backdrop-blur-xl dark:border-white/[0.1] dark:bg-[#111416]/95 dark:shadow-[0_28px_72px_-18px_rgba(0,0,0,0.72)]"
          >
            {/* Header */}
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.06] bg-white/80 px-4 py-3 dark:border-white/[0.08] dark:bg-[#15181b]/80">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                  <SignalOrb
                    state={orbState}
                    size={36}
                    color="#1B787B"
                    highlight="#76dcb4"
                    intensity={0.9}
                    followPointer={false}
                    paused={Boolean(reduceMotion)}
                    ariaLabel="Indicateur Assistant MonCabinet"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#15181b]"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Assistant MonCabinet
                  </h2>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <span>En ligne</span>
                    <span className="text-zinc-300 dark:text-zinc-600">•</span>
                    <span className="text-zinc-500 dark:text-zinc-400">Conseiller IA</span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Nouvelle conversation"
                  aria-label="Nouvelle conversation"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Fermer l’assistant"
                  aria-label="Fermer l’assistant"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="dashboard-scroll flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'rounded-br-md bg-[#1B787B] text-white shadow-sm dark:bg-[#237f82]'
                        : msg.role === 'error'
                          ? 'rounded-bl-md border border-rose-500/25 bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200'
                          : 'rounded-bl-md border border-black/[0.05] bg-zinc-100/80 text-zinc-800 dark:border-white/[0.07] dark:bg-white/[0.05] dark:text-zinc-100'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <ChatMarkdown
                        content={msg.content}
                        onNavigate={() => {
                          if (window.innerWidth < 640) setIsOpen(false);
                        }}
                      />
                    ) : (
                      <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed">{msg.content}</p>
                    )}
                  </div>

                  {/* Clickable navigation actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                      {msg.actions.map((action, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          onClick={() => handleActionClick(action.route)}
                          className="group inline-flex items-center gap-1.5 rounded-full border border-[#1B787B]/30 bg-[#1B787B]/10 px-3 py-1.5 text-xs font-semibold text-[#156265] transition-colors hover:bg-[#1B787B] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] dark:border-[#76dcb4]/30 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4] dark:hover:bg-[#76dcb4] dark:hover:text-[#07110d]"
                        >
                          <span>{action.label}</span>
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick suggestion chips */}
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[94%]">
                      {msg.suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          disabled={loading}
                          onClick={() => void sendMessage(suggestion)}
                          className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-left text-[12px] font-medium text-zinc-700 transition-colors hover:border-[#1B787B]/50 hover:text-[#1B787B] disabled:opacity-50 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-[#76dcb4]/50 dark:hover:text-[#76dcb4]"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.timestamp && (
                    <span className="mt-1 px-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              ))}

              {/* React Bits LatticeLoader Thinking Banner */}
              {loading && (
                <div className="flex items-start" role="status" aria-live="polite">
                  <div className="rounded-2xl rounded-bl-md border border-[#1B787B]/15 bg-[#1B787B]/[0.06] px-3.5 py-2.5 text-zinc-700 dark:border-[#76dcb4]/20 dark:bg-[#76dcb4]/[0.08] dark:text-zinc-200">
                    <LatticeLoader
                      label="Réflexion en cours…"
                      status="working"
                      pattern="ripple"
                      grid={3}
                      shape="round"
                      color="#1B787B"
                      cellSize={4}
                      gap={2}
                      fontSize={12}
                      showTimer
                    />
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-black/[0.06] bg-white/90 p-3 dark:border-white/[0.08] dark:bg-[#15181b]/90"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50/80 pl-3.5 pr-1.5 py-1.5 transition-colors focus-within:border-[#1B787B] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1B787B]/15 dark:border-white/[0.1] dark:bg-[#0e1012] dark:focus-within:border-[#76dcb4] dark:focus-within:ring-[#76dcb4]/15">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  maxLength={1000}
                  disabled={loading}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Posez votre question…"
                  aria-label="Message pour l’assistant MonCabinet"
                  className="min-w-0 flex-1 bg-transparent text-[13.5px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Envoyer le message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B787B] text-white transition-all hover:bg-[#156265] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-1 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
                >
                  <SendHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1.5 text-center text-[10px] text-zinc-400 dark:text-zinc-500">
                Assistant informatif MonCabinet · Ne remplace pas un avis médical.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Minimalist floating bubble with hover tooltip */}
      <div className="relative flex items-center">
        <AnimatePresence>
          {hovered && !isOpen && (
            <motion.div
              role="tooltip"
              initial={reduceMotion ? false : { opacity: 0, x: 8, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none mr-3 whitespace-nowrap rounded-full border border-black/[0.07] bg-white/95 px-3.5 py-2 text-xs font-medium text-zinc-900 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.22)] backdrop-blur-md dark:border-white/[0.12] dark:bg-[#161a1d]/95 dark:text-zinc-100"
            >
              Besoin d’aide ?
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Fermer l’assistant MonCabinet' : 'Ouvrir l’assistant MonCabinet'}
          whileHover={reduceMotion ? undefined : { scale: 1.06 }}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-white/70 bg-white/85 shadow-[0_14px_38px_-10px_rgba(27,120,123,0.45)] backdrop-blur-md transition-shadow hover:shadow-[0_18px_46px_-10px_rgba(27,120,123,0.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:border-white/[0.12] dark:bg-[#13171a]/90 dark:shadow-[0_16px_42px_-12px_rgba(118,220,180,0.35)]"
        >
          {isOpen ? (
            <X className="h-5 w-5 text-zinc-700 dark:text-zinc-200" aria-hidden="true" />
          ) : (
            <SignalOrb
              state={orbState}
              size={44}
              color="#1B787B"
              highlight="#76dcb4"
              intensity={0.95}
              followPointer
              paused={Boolean(reduceMotion)}
            />
          )}

          {/* Subtle online status dot */}
          {!isOpen && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 shadow-sm dark:border-[#13171a]"
            />
          )}
        </motion.button>
      </div>
    </div>
  );
};
