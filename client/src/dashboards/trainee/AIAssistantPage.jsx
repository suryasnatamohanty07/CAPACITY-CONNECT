import React, { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { invokeAI } from '../../services/aiService';
import { useLanguage } from '../../context/LanguageContext';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const SUGGESTED = [
  'Explain precision vs recall in simple terms',
  'Summarize React hooks for an interview',
  'Give me 3 practice MCQs on SQL joins',
  'How does Kubernetes manage Pod failures?',
];

export default function AIAssistantPage() {
  const { language } = useLanguage();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am Capacity Connect AI Assistant (connected to the secure server-side Supabase Edge Function `ai-assistant`). Ask me to explain concepts, summarize lessons, generate practice questions, or translate explanations into Hindi / Odia.',
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const sendMessage = async (text) => {
    const clean = (text || input).trim();
    if (!clean || typing) return;
    const nextHistory = [...messages, { role: 'user', content: clean }];
    setMessages(nextHistory);
    setInput('');
    setTyping(true);

    const resp = await invokeAI('chat', { message: clean, history: nextHistory }, language);
    setTyping(false);

    if (resp.configured && resp.text) {
      setMessages((prev) => [...prev, { role: 'assistant', content: resp.text }]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠ ${resp.message || 'AI API key is not configured yet. Add GEMINI_API_KEY or OPENAI_API_KEY in Supabase Edge Function Secrets to enable live LLM responses.'}`,
        },
      ]);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Learning Assistant"
        description="Interactive multilingual study coach powered by a secure server-side Supabase Edge Function."
        actions={<Badge tone="indigo">Language: {language.toUpperCase()}</Badge>}
      />

      <div className="dash-card flex h-[540px] flex-col overflow-hidden !p-0">
        {/* Chat messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-[#1d1e1b] text-[#f9b932]'}`}>
                {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                {m.content}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Sparkles className="h-4 w-4 animate-pulse text-indigo-600" /> Thinking via Edge Function...
            </div>
          )}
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

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2 border-t border-slate-200 bg-white p-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your course, concepts, or exams..."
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
