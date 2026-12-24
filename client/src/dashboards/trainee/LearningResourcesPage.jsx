import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, FolderOpen, Layers, Search, Video } from 'lucide-react';
import api, { getErrorMessage, resolveMediaUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function LearningResourcesPage() {
  const toast = useToast();
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [contentType, setContentType] = useState('All');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/resources', { params: { search, subject, contentType } });
      setResources(data.resources || []);
      setSubjects(data.subjects || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [subject, contentType]);

  const handleOpen = async (res, action) => {
    const url = res.externalUrl || resolveMediaUrl(res.fileUrl);
    if (!url) {
      toast.info('No file link attached to this resource yet.');
      return;
    }
    try {
      await api.post(`/resources/${res._id}/track/${action}`);
    } catch (_) {}
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      <PageHeader
        title="Learning Resources Library"
        description="Watch recorded video lectures, view presentations, and download PDF notes."
      />

      <div className="dash-card mb-6 grid gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search lectures, PDFs, or slides..."
            className="dash-input pl-9"
          />
        </div>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="dash-input">
          <option value="All">All Subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select value={contentType} onChange={(e) => setContentType(e.target.value)} className="dash-input">
            <option value="All">All Types</option>
            <option value="video">Video</option>
            <option value="pdf">PDF</option>
            <option value="ppt">PPT</option>
            <option value="doc">Word Doc</option>
            <option value="study_material">Study Material</option>
          </select>
          <button type="button" onClick={load} className="btn-primary shrink-0">
            Find
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading learning library..." />
      ) : resources.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No resources found"
          description="Adjust your filters to see more training materials."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => (
            <div key={res._id} className="dash-card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    {res.contentType === 'video' ? (
                      <Video className="h-5 w-5" />
                    ) : res.contentType === 'ppt' ? (
                      <Layers className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <Badge tone="sky" className="uppercase">
                    {res.contentType.replace('_', ' ')}
                  </Badge>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{res.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{res.description}</p>
                <p className="mt-2 text-xs font-semibold text-[#2f9e73]">
                  {res.course?.title || res.subject}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">
                  {res.viewsCount || 0} views • {res.downloadsCount || 0} downloads
                </span>
                <button
                  type="button"
                  onClick={() => handleOpen(res, res.contentType === 'video' ? 'view' : 'download')}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                >
                  {res.contentType === 'video' ? (
                    <>
                      Watch <ExternalLink className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Open <Download className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
