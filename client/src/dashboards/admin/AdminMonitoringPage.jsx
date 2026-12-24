import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function AdminMonitoringPage({ section = 'courses' }) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const endpoint =
        section === 'courses'
          ? '/courses'
          : section === 'enrollments'
            ? '/admin/enrollments'
            : section === 'certificates'
              ? '/admin/certificates'
              : section === 'assessments'
                ? '/admin/assessments'
                : '/admin/content';
      const { data } = await api.get(endpoint);
      const list =
        data.courses || data.enrollments || data.certificates || data.assessments || data.resources || [];
      setItems(list);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [section]);

  const setCourseStatus = async (id, status) => {
    try {
      await api.put(`/courses/${id}`, { status });
      toast.success(`Course status updated to ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const titles = {
    courses: ['Course Moderation & Monitoring', 'Inspect courses, monitor enrollments, publish or archive content.'],
    enrollments: ['Enrollment Records', 'Real-time log of trainee course enrollments and completion progress.'],
    certificates: ['Certification Monitoring', 'Audit all issued completion certificates and verification codes.'],
    assessments: ['Assessment Monitoring', 'Track participation, average scores, and pass rates across tests.'],
    content: ['Content Library Management', 'Audit all uploaded video lectures, PDFs, PPTs, and documents.'],
  };

  const [title, description] = titles[section] || titles.courses;

  if (loading) return <LoadingState label={`Loading ${section}...`} />;

  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="dash-card overflow-x-auto">
        {section === 'courses' && (
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">Course</th>
                <th className="py-3">Trainer</th>
                <th className="py-3">Enrollments</th>
                <th className="py-3">Status</th>
                <th className="py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((c) => (
                <tr key={c._id}>
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500">{c.category} • {c.difficulty}</p>
                  </td>
                  <td className="py-3 text-slate-700">{c.trainer?.fullName}</td>
                  <td className="py-3 font-semibold">{c.enrollmentCount || 0}</td>
                  <td className="py-3"><Badge tone={c.status === 'published' ? 'emerald' : 'slate'} className="capitalize">{c.status}</Badge></td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      {c.status !== 'published' && (
                        <button type="button" onClick={() => setCourseStatus(c._id, 'published')} className="btn-emerald !py-1 !px-2.5 text-xs">
                          Publish
                        </button>
                      )}
                      {c.status !== 'archived' && (
                        <button type="button" onClick={() => setCourseStatus(c._id, 'archived')} className="btn-secondary !py-1 !px-2.5 text-xs">
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {section === 'enrollments' && (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">Trainee</th>
                <th className="py-3">Course</th>
                <th className="py-3">Progress</th>
                <th className="py-3">Enrolled</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((e) => (
                <tr key={e._id}>
                  <td className="py-3 font-bold text-slate-900">{e.trainee?.fullName}</td>
                  <td className="py-3 text-slate-700">{e.course?.title}</td>
                  <td className="py-3 font-semibold text-[#2f9e73]">{e.completionPercentage}%</td>
                  <td className="py-3 text-xs text-slate-500">{new Date(e.enrolledAt).toLocaleDateString()}</td>
                  <td className="py-3"><Badge tone={e.status === 'completed' ? 'emerald' : 'orange'} className="capitalize">{e.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {section === 'certificates' && (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">Certificate ID</th>
                <th className="py-3">Trainee</th>
                <th className="py-3">Course</th>
                <th className="py-3">Score / Grade</th>
                <th className="py-3">Issued</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 font-mono text-xs font-bold text-indigo-700">{c.certificateId}</td>
                  <td className="py-3 font-semibold text-slate-900">{c.traineeName}</td>
                  <td className="py-3 text-slate-700">{c.courseTitle}</td>
                  <td className="py-3"><Badge tone="emerald">{c.scorePercentage}% • {c.grade}</Badge></td>
                  <td className="py-3 text-xs text-slate-500">{new Date(c.issueDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {section === 'assessments' && (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">Title</th>
                <th className="py-3">Subject</th>
                <th className="py-3">Submissions</th>
                <th className="py-3">Avg Score</th>
                <th className="py-3">Pass Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((a) => (
                <tr key={a._id}>
                  <td className="py-3 font-bold text-slate-900">{a.title}</td>
                  <td className="py-3 text-slate-600">{a.subject}</td>
                  <td className="py-3">{a.submissionsCount}</td>
                  <td className="py-3 font-bold">{a.averageScore}%</td>
                  <td className="py-3"><Badge tone={a.passRate >= 60 ? 'emerald' : 'orange'}>{a.passRate}%</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {section === 'content' && (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3">Resource</th>
                <th className="py-3">Course</th>
                <th className="py-3">Type</th>
                <th className="py-3">Uploaded By</th>
                <th className="py-3">Engagement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 font-bold text-slate-900">{r.title}</td>
                  <td className="py-3 text-slate-600">{r.course?.title}</td>
                  <td className="py-3"><Badge tone="sky" className="uppercase">{r.contentType}</Badge></td>
                  <td className="py-3 text-slate-600">{r.uploadedBy?.fullName}</td>
                  <td className="py-3 text-xs text-slate-500">{r.viewsCount} views • {r.downloadsCount} dl</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
