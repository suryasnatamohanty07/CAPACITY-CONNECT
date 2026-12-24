import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Send, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { supabase } from '../../services/supabaseClient';
import { Badge, PageHeader } from '../../components/UIPrimitives';

const SUGGESTED_COMMANDS = [
  'Show departments with the highest skill gaps',
  'Show training ROI and verified benefits',
  'Show trainers available next week',
  'Recommend training programs for Data Science',
  'Give me an organizational training snapshot',
];

export default function AdminCommandCentrePage() {
  const [command, setCommand] = useState('');
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState([]);

  const executeCommand = async (cmdText) => {
    const clean = (cmdText || command).trim();
    if (!clean || running) return;
    setRunning(true);
    setCommand('');
    try {
      const { data, error } = await supabase.functions.invoke('ai-command', {
        body: { command: clean },
      });
      if (error) throw error;
      setHistory((prev) => [{ command: clean, ...data, at: new Date().toLocaleTimeString() }, ...prev]);
    } catch (err) {
      setHistory((prev) => [
        { command: clean, success: false, title: 'Error', summary: err?.message || 'Unable to execute command.', tableRows: [], chartData: [], at: new Date().toLocaleTimeString() },
        ...prev,
      ]);
    } finally {
      setRunning(false);
    }
  };

  const downloadRows = (entry) => {
    if (!entry.tableRows?.length) return;
    const ws = XLSX.utils.json_to_sheet(entry.tableRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Insights');
    XLSX.writeFile(wb, `ai-command-${entry.intent || 'report'}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Command Centre"
        description="Ask natural-language questions powered by secure whitelisted Supabase Edge Function queries (no arbitrary SQL)."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="emerald"><ShieldCheck className="h-3 w-3" /> Safe Parameterized Queries</Badge>
            {history.length > 0 && (
              <button type="button" onClick={() => setHistory([])} className="btn-secondary !py-1.5 !px-3 text-xs">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        }
      />

      {/* Command input */}
      <div className="bg-chalk-grid rounded-3xl p-6 text-white shadow-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeCommand();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Ask anything: e.g., Show departments with the highest skill gaps..."
            className="flex-1 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-[#3aa17e] focus:outline-none"
          />
          <button type="submit" disabled={running} className="btn-orange shrink-0">
            <Send className="h-4 w-4" /> {running ? 'Running...' : 'Execute'}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTED_COMMANDS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => executeCommand(c)}
              className="rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#3aa17e] hover:bg-[#3aa17e]/20"
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Results stream */}
      {history.length === 0 ? (
        <div className="dash-card py-14 text-center text-sm text-slate-500">
          <Sparkles className="mx-auto mb-2 h-8 w-8 text-indigo-400" />
          Click any suggested command above or type your own query to retrieve live Supabase intelligence.
        </div>
      ) : (
        <div className="space-y-5">
          {history.map((entry, idx) => (
            <div key={idx} className="dash-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-600">Command: “{entry.command}” • {entry.at}</p>
                  <h3 className="text-lg font-extrabold text-slate-900">{entry.title}</h3>
                </div>
                {entry.tableRows?.length > 0 && (
                  <button type="button" onClick={() => downloadRows(entry)} className="btn-secondary !py-1.5 !px-3 text-xs">
                    <Download className="h-3.5 w-3.5" /> Export Excel
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700">{entry.summary}</p>
              {entry.recommendation && (
                <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                  Recommendation: {entry.recommendation}
                </div>
              )}

              {entry.chartData?.length > 0 && (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={entry.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {entry.tableRows?.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 uppercase text-slate-500">
                        {Object.keys(entry.tableRows[0]).map((col) => <th key={col} className="py-2 pr-4">{col}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entry.tableRows.map((row, ri) => (
                        <tr key={ri}>
                          {Object.values(row).map((val, ci) => <td key={ci} className="py-2.5 pr-4 font-medium text-slate-800">{String(val)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
