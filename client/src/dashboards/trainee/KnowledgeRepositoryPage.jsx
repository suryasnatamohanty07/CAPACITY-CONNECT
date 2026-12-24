import React, { useEffect, useState } from 'react';
import { BookOpen, FileText, Search, Send, Upload, Sparkles } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader } from '../../components/UIPrimitives';

export default function KnowledgeRepositoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [docs, setDocs] = useState([]);
  const [activeDoc, setActiveDoc] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [search, setSearch] = useState('');
  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newDoc, setNewDoc] = useState({ title: '', subject: 'Artificial Intelligence', folder: 'General', fileType: 'txt', rawText: '' });

  const loadDocs = async () => {
    setLoading(true);
    try {
      const { data } = await supabase.from('knowledge_documents').select('*').order('created_at', { ascending: false });
      const list = data || [];
      setDocs(list);
      if (list.length > 0 && !activeDoc) selectDoc(list[0]);
    } finally {
      setLoading(false);
    }
  };

  const selectDoc = async (doc) => {
    setActiveDoc(doc);
    setQaHistory([]);
    setShowFlashcards(false);
    const { data } = await supabase
      .from('document_chunks')
      .select('*')
      .eq('document_id', doc.id)
      .order('chunk_index', { ascending: true });
    setChunks(data || []);
  };

  useEffect(() => {
    loadDocs();
  }, []);

  // Grounded RAG Retrieval directly against document_chunks (never hallucinates outside document!)
  const askDocument = (e) => {
    e.preventDefault();
    const clean = question.trim();
    if (!clean || !activeDoc) return;
    const keywords = clean.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2);
    const scored = chunks
      .map((ch) => {
        const lower = ch.content.toLowerCase();
        const hits = keywords.filter((k) => lower.includes(k)).length;
        return { ch, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits);

    if (scored.length === 0) {
      setQaHistory((prev) => [
        ...prev,
        {
          q: clean,
          a: `That answer was not found in "${activeDoc.title}". Please verify against the document sections or ask a related topic covered by the key concepts (${(activeDoc.key_concepts || []).join(', ')}).`,
          citations: [],
        },
      ]);
    } else {
      const top = scored.slice(0, 2);
      setQaHistory((prev) => [
        ...prev,
        {
          q: clean,
          a: top.map((t) => t.ch.content).join(' '),
          citations: top.map((t) => t.ch.section_ref),
        },
      ]);
    }
    setQuestion('');
  };

  const handleUploadText = async (file) => {
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.txt')) {
      const text = await file.text();
      setNewDoc((p) => ({ ...p, title: p.title || file.name.replace(/\.txt$/i, ''), fileType: 'txt', rawText: text.slice(0, 8000) }));
    } else {
      const ext = file.name.split('.').pop()?.toLowerCase();
      setNewDoc((p) => ({ ...p, title: p.title || file.name, fileType: ['pdf', 'docx', 'pptx'].includes(ext) ? ext : 'pdf' }));
    }
  };

  const saveDocument = async (e) => {
    e.preventDefault();
    const { data: created, error } = await supabase.from('knowledge_documents').insert({
      owner_id: user?._id || user?.id,
      title: newDoc.title,
      file_name: `${newDoc.title.toLowerCase().replace(/\s+/g, '-')}.${newDoc.fileType}`,
      file_type: newDoc.fileType,
      folder: newDoc.folder,
      subject: newDoc.subject,
      raw_text: newDoc.rawText,
      summary: newDoc.rawText.slice(0, 240) || 'Uploaded document ready for indexing.',
      key_concepts: newDoc.subject.split(',').map((s) => s.trim()),
      is_public: true,
    }).select().maybeSingle();

    if (error) {
      toast.error('Sign in with a verified Supabase Auth account to persist uploaded documents.');
      return;
    }
    if (created && newDoc.rawText) {
      const paragraphs = newDoc.rawText.split(/\n+/).filter((p) => p.trim().length > 15).slice(0, 12);
      if (paragraphs.length > 0) {
        await supabase.from('document_chunks').insert(
          paragraphs.map((content, idx) => ({
            document_id: created.id,
            chunk_index: idx + 1,
            section_ref: `Section ${idx + 1}`,
            content,
          }))
        );
      }
    }
    toast.success('Document indexed for RAG Q&A!');
    setUploadOpen(false);
    setNewDoc({ title: '', subject: 'Artificial Intelligence', folder: 'General', fileType: 'txt', rawText: '' });
    loadDocs();
  };

  const filteredDocs = docs.filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    (d.subject || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingState label="Opening AI Knowledge Repository..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Knowledge Repository (RAG)"
        description="Search documents, review summaries & flashcards, and ask document-grounded questions with section citations."
        actions={
          <button type="button" onClick={() => setUploadOpen(true)} className="btn-orange !py-2 !px-4 text-xs">
            <Upload className="h-3.5 w-3.5" /> Add Document
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Document list */}
        <div className="space-y-3 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search PDF, DOCX, PPTX, TXT..." className="dash-input pl-9" />
          </div>
          {filteredDocs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => selectDoc(d)}
              className={`dash-card w-full text-left transition ${activeDoc?.id === d.id ? 'border-2 border-indigo-600 bg-indigo-50/30' : 'hover:border-slate-300'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="sky" className="uppercase">{d.file_type}</Badge>
                <span className="text-[11px] font-semibold text-slate-400">v{d.version || 1}</span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{d.title}</h3>
              <p className="mt-0.5 text-xs text-slate-500">{d.folder} • {d.subject}</p>
            </button>
          ))}
        </div>

        {/* RAG Document Inspector & Q&A */}
        <div className="space-y-5 lg:col-span-8">
          {!activeDoc ? (
            <div className="dash-card py-14 text-center text-sm text-slate-500">Select a document to inspect and query.</div>
          ) : (
            <>
              <div className="dash-card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge tone="indigo">{activeDoc.subject}</Badge>
                    <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">{activeDoc.title}</h2>
                  </div>
                  <button type="button" onClick={() => setShowFlashcards((v) => !v)} className="btn-secondary !py-1.5 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> {showFlashcards ? 'Hide Flashcards' : `Flashcards (${(activeDoc.flashcards || []).length})`}
                  </button>
                </div>
                <p className="text-sm text-slate-600">{activeDoc.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(activeDoc.key_concepts || []).map((c) => <Badge key={c} tone="emerald">{c}</Badge>)}
                </div>

                {showFlashcards && (
                  <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                    {(activeDoc.flashcards || []).map((fc, i) => (
                      <div key={i} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                        <p className="font-bold text-amber-900">Q: {fc.q}</p>
                        <p className="mt-1.5 text-amber-800">A: {fc.a}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Grounded Q&A */}
              <div className="dash-card space-y-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-indigo-600" /> Document-Grounded Q&amp;A ({chunks.length} indexed chunks)
                </h3>
                <form onSubmit={askDocument} className="flex gap-2">
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={`Ask about "${activeDoc.title}" (e.g. overfitting, PCA, SQL injection)...`}
                    className="dash-input"
                  />
                  <button type="submit" className="btn-primary shrink-0"><Send className="h-4 w-4" /> Ask</button>
                </form>

                <div className="space-y-3">
                  {qaHistory.map((item, i) => (
                    <div key={i} className="rounded-2xl bg-slate-50 p-4 text-sm space-y-2">
                      <p className="font-bold text-indigo-700">Q: {item.q}</p>
                      <p className="text-slate-700">{item.a}</p>
                      {item.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.citations.map((c) => <Badge key={c} tone="slate"><FileText className="h-3 w-3" /> {c}</Badge>)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Add Learning Document for RAG">
        <form onSubmit={saveDocument} className="space-y-4">
          <div><label className="dash-label">Select File (.txt extracts text automatically)</label><input type="file" accept=".pdf,.docx,.pptx,.txt" onChange={(e) => handleUploadText(e.target.files?.[0])} className="dash-input" /></div>
          <div><label className="dash-label">Document Title</label><input required value={newDoc.title} onChange={(e) => setNewDoc((p) => ({ ...p, title: e.target.value }))} className="dash-input" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="dash-label">Subject</label><input value={newDoc.subject} onChange={(e) => setNewDoc((p) => ({ ...p, subject: e.target.value }))} className="dash-input" /></div>
            <div><label className="dash-label">Folder</label><input value={newDoc.folder} onChange={(e) => setNewDoc((p) => ({ ...p, folder: e.target.value }))} className="dash-input" /></div>
          </div>
          <div><label className="dash-label">Document Content / Notes (indexed into chunks)</label><textarea rows={5} value={newDoc.rawText} onChange={(e) => setNewDoc((p) => ({ ...p, rawText: e.target.value }))} placeholder="Paste document paragraphs here for instant RAG Q&A indexing..." className="dash-input" /></div>
          <button type="submit" className="btn-emerald w-full">Index &amp; Save Document</button>
        </form>
      </Modal>
    </div>
  );
}
