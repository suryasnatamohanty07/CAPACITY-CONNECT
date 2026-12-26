import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Info,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { invokeAI } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const MODES = [
  'Concept Explanation',
  'Interview Preparation',
  'Programming Tutor',
  'General Doubt Resolution',
  'Revision Mode',
];

const SUGGESTED = [
  'Explain precision vs recall in simple terms',
  'Summarize React hooks for an interview',
  'Give me 3 practice MCQs on SQL joins',
  'How does Kubernetes manage Pod failures?',
  'Recommend courses for me',
];

const SPEECH_LANG = { en: 'en-US', hi: 'hi-IN', or: 'or-IN' };

const WELCOME_MSG = {
  role: 'assistant',
  content:
    'Welcome to Capacity Connect AI Assistant & Voice Tutor! Pick a learning mode, speak with the microphone, or type a question below. Ask me to explain concepts, summarize lessons, generate live practice MCQs, recommend courses, or respond in Hindi / Odia.',
};

export default function AIAssistantPage() {
  const { language } = useLanguage();
  const [mode, setMode] = useState(MODES[0]);
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  // Voice & Speech state
  const [listening, setListening] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [supported, setSupported] = useState(true);
  const [engineMode, setEngineMode] = useState('grounded_tutor');
  const [statusMsg, setStatusMsg] = useState('Ready');

  const recogRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setSupported(false);
    return () => {
      try { recogRef.current?.stop(); } catch (_) {}
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const speak = (text, force = false) => {
    if ((!autoSpeak && !force) || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = SPEECH_LANG[language] || 'en-US';
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (text, viaVoice = false) => {
    const clean = (text ?? input).trim();
    if (!clean || typing) return;

    const nextHistory = [...messages, { role: 'user', content: clean }];
    setMessages(nextHistory);
    if (!text) setInput('');
    setTyping(true);
    setStatusMsg('Thinking...');

    const resp = await invokeAI(
      'chat',
      { message: `[Mode: ${mode}] ${clean}`, history: nextHistory },
      language
    );
    setTyping(false);

    const reply = resp?.text
      ? resp.text
      : `⚠ ${resp?.message || 'Unable to reach AI Assistant service right now.'}`;

    setEngineMode(resp?.configured ? 'live_llm' : 'grounded_tutor');
    setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);

    if (viaVoice || autoSpeak) {
      setStatusMsg('Speaking...');
      speak(reply, viaVoice);
    }
    setTimeout(() => setStatusMsg(listening ? 'Listening...' : 'Ready'), 1200);
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      setStatusMsg('Speech unavailable — type below');
      return;
    }
    try {
      const recognition = new SR();
      recognition.lang = SPEECH_LANG[language] || 'en-US';
      recognition.interimResults = false;
      recognition.continuous = true;
      recognition.onresult = (event) => {
        const res = event.results[event.results.length - 1];
        if (res?.isFinal) sendMessage(res[0].transcript, true);
      };
      recognition.onerror = (e) => {
        setStatusMsg(`Mic notice: ${e.error}`);
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
      recogRef.current = recognition;
      recognition.start();
      setListening(true);
      setPaused(false);
      setStatusMsg('Listening...');
    } catch (_) {
      setStatusMsg('Check microphone permissions');
    }
  };

  const togglePause = () => {
    if (paused) {
      startVoice();
    } else {
      try { recogRef.current?.stop(); } catch (_) {}
      window.speechSynthesis?.pause();
      setPaused(true);
      setListening(false);
      setStatusMsg('Paused');
    }
  };

  const stopSession = () => {
    try { recogRef.current?.stop(); } catch (_) {}
    window.speechSynthesis?.cancel();
    setListening(false);
    setPaused(false);
    setSpeaking(false);
    setStatusMsg('Stopped');
  };

  const clearChat = () => {
    stopSession();
    setMessages([WELCOME_MSG]);
    setStatusMsg('Ready');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Learning & Voice Assistant"
        description="Unified multilingual chat and live voice tutor powered by Capacity Connect's Supabase Edge Function."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={engineMode === 'live_llm' ? 'emerald' : 'sky'}>
              {engineMode === 'live_llm' ? 'Live LLM Active' : 'Grounded Study Engine'}
            </Badge>
            <Badge tone={listening ? 'emerald' : speaking ? 'orange' : 'indigo'}>
              {statusMsg}
            </Badge>
            <button
              type="button"
              onClick={() => {
                if (autoSpeak) window.speechSynthesis?.cancel();
                setAutoSpeak((s) => !s);
              }}
              className="btn-secondary !py-1.5 !px-3 text-xs"
              title={autoSpeak ? 'Mute automatic voice replies' : 'Read AI replies aloud'}
            >
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5 text-emerald-600" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
              {autoSpeak ? 'Voice On' : 'Muted'}
            </button>
            <button
              type="button"
              onClick={clearChat}
              className="btn-secondary !py-1.5 !px-3 text-xs"
              title="Clear conversation"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        }
      />

      {/* Compact privacy strip */}
      <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900">
        <Info className="h-4 w-4 shrink-0 text-sky-600" />
        <span>
          <strong>Privacy:</strong> Voice audio is processed locally by your browser speech engine and never recorded or stored.
        </span>
      </div>

      {/* Unified Mode Selector + Voice Controls */}
      <div className="bg-chalk-grid rounded-3xl p-5 text-white shadow-card">
        <div className="mb-4 flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                mode === m ? 'bg-[#f58a1f] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                listening ? 'animate-pulse bg-[#3aa17e]' : speaking ? 'bg-[#f58a1f]' : 'bg-white/15'
              }`}
            >
              {speaking ? (
                <Volume2 className="h-5 w-5" />
              ) : listening ? (
                <Mic className="h-5 w-5" />
              ) : (
                <MicOff className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-extrabold">{mode}</p>
              <p className="text-xs text-slate-300">
                Language: {language.toUpperCase()} • {supported ? 'Voice & Text Ready' : 'Text Mode (Browser speech unavailable)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!listening && (
              <button type="button" onClick={startVoice} className="btn-emerald !py-2 !px-4 text-xs">
                <Mic className="h-4 w-4" /> Start Voice
              </button>
            )}
            {(listening || paused) && (
              <button type="button" onClick={togglePause} className="btn-orange !py-2 !px-4 text-xs">
                {paused ? (
                  <>
                    <Play className="h-4 w-4" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" /> Pause
                  </>
                )}
              </button>
            )}
            {(listening || paused || speaking) && (
              <button
                type="button"
                onClick={stopSession}
                className="btn-secondary !border-white/20 !bg-white/10 !py-2 !px-4 text-xs !text-white"
              >
                <Square className="h-3.5 w-3.5" /> Stop
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified Chat + Transcript Box */}
      <div className="dash-card flex h-[470px] flex-col overflow-hidden !p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-[#1d1e1b] text-[#f9b932]'
                }`}
              >
                {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div
                className={`group max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {m.content}
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speak(m.content, true)}
                    className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-indigo-600 opacity-80 transition hover:opacity-100"
                    title="Listen to this response"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Listen
                  </button>
                )}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Sparkles className="h-4 w-4 animate-pulse text-indigo-600" /> Thinking...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested prompts */}
        <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
          {SUGGESTED.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sendMessage(s)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Input bar with quick mic button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2 border-t border-slate-200 bg-white p-4"
        >
          <button
            type="button"
            onClick={listening ? stopSession : startVoice}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              listening ? 'bg-[#3aa17e] text-white' : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            title={listening ? 'Stop listening' : 'Speak your question'}
            aria-label={listening ? 'Stop listening' : 'Speak your question'}
          >
            {listening ? <Mic className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speak or type a question about courses, concepts, MCQs..."
            className="dash-input"
          />
          <button type="submit" disabled={typing} className="btn-primary shrink-0">
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
