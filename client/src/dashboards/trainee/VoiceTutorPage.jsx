import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Pause, Play, Send, Square, Volume2, Info } from 'lucide-react';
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

const SPEECH_LANG = { en: 'en-US', hi: 'hi-IN', or: 'or-IN' };

export default function VoiceTutorPage() {
  const { language } = useLanguage();
  const [mode, setMode] = useState(MODES[0]);
  const [listening, setListening] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(true);
  const [typedInput, setTypedInput] = useState('');
  const [engineMode, setEngineMode] = useState('grounded_tutor');
  const [statusMsg, setStatusMsg] = useState('Ready to start voice session');
  const [transcript, setTranscript] = useState([
    {
      role: 'assistant',
      text: 'Welcome to the AI Voice Tutor! Pick a learning mode and click Start Voice (or type below). Audio is processed locally by your browser speech engine and never recorded or stored.',
    },
  ]);

  const recogRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setSupported(false);
    return () => {
      try { recogRef.current?.stop(); } catch (_) {}
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = SPEECH_LANG[language] || 'en-US';
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleTurn = async (userText) => {
    const clean = userText.trim();
    if (!clean) return;
    setTranscript((prev) => [...prev, { role: 'user', text: clean }]);
    setStatusMsg('Thinking...');
    const resp = await invokeAI(
      'chat',
      { message: `[Mode: ${mode}] ${clean}` },
      language
    );
    const reply = resp?.text
      ? resp.text
      : resp?.message || 'Unable to reach the AI Voice Tutor service right now.';
    setTranscript((prev) => [...prev, { role: 'assistant', text: reply }]);
    setEngineMode(resp?.configured ? 'live_llm' : 'grounded_tutor');
    setStatusMsg('Speaking response...');
    speak(reply);
    setTimeout(() => setStatusMsg(listening ? 'Listening...' : 'Ready'), 1200);
  };

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      setStatusMsg('Browser speech recognition unavailable — use the typing input below.');
      return;
    }
    try {
      const recognition = new SR();
      recognition.lang = SPEECH_LANG[language] || 'en-US';
      recognition.interimResults = false;
      recognition.continuous = true;
      recognition.onresult = (event) => {
        const res = event.results[event.results.length - 1];
        if (res?.isFinal) handleTurn(res[0].transcript);
      };
      recognition.onerror = (e) => {
        setStatusMsg(`Microphone notice: ${e.error}. You can type questions anytime.`);
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
      recogRef.current = recognition;
      recognition.start();
      setListening(true);
      setPaused(false);
      setStatusMsg('Listening... speak your question');
    } catch (err) {
      setStatusMsg('Could not access microphone — check browser permissions or type below.');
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
    setStatusMsg('Session stopped');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Voice Tutor"
        description="Learn through natural voice conversations (speech-to-text & text-to-speech) in English, Hindi, or Odia."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone={engineMode === 'live_llm' ? 'emerald' : 'sky'}>
              {engineMode === 'live_llm' ? 'Live LLM Active' : 'Grounded Study Engine'}
            </Badge>
            <Badge tone={listening ? 'emerald' : 'indigo'}>{statusMsg}</Badge>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <span>
          <strong>Privacy Guarantee:</strong> Capacity Connect never records or stores voice audio. Speech is transcribed live in your browser only while active.
        </span>
      </div>

      {/* Mode Selector + Voice Controls */}
      <div className="bg-chalk-grid rounded-3xl p-6 text-white shadow-card">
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
            <div className={`flex h-14 w-14 items-center justify-center rounded-full ${listening ? 'animate-pulse bg-[#3aa17e]' : speaking ? 'bg-[#f58a1f]' : 'bg-white/15'}`}>
              {speaking ? <Volume2 className="h-6 w-6" /> : listening ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
            </div>
            <div>
              <p className="text-sm font-extrabold">{mode}</p>
              <p className="text-xs text-slate-300">Language: {language.toUpperCase()} • {supported ? 'Speech Ready' : 'Typing Fallback Mode'}</p>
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
                {paused ? <><Play className="h-4 w-4" /> Resume</> : <><Pause className="h-4 w-4" /> Pause</>}
              </button>
            )}
            <button type="button" onClick={stopSession} className="btn-secondary !py-2 !px-4 text-xs !bg-white/10 !text-white !border-white/20">
              <Square className="h-3.5 w-3.5" /> Stop
            </button>
          </div>
        </div>
      </div>

      {/* Live Transcript + Typing Fallback */}
      <div className="dash-card flex h-[400px] flex-col overflow-hidden !p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {transcript.map((item, i) => (
            <div key={i} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${item.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                {item.text}
              </div>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTurn(typedInput);
            setTypedInput('');
          }}
          className="flex gap-2 border-t border-slate-200 bg-white p-4"
        >
          <input
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Or type your question here..."
            className="dash-input"
          />
          <button type="submit" className="btn-primary shrink-0"><Send className="h-4 w-4" /> Ask</button>
        </form>
      </div>
    </div>
  );
}
