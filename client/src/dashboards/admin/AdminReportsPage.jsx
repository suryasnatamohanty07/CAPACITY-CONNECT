import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, FileText, Download } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/UIPrimitives';

export default function AdminReportsPage() {
  const toast = useToast();
  const [busy, setBusy] = useState('');

  const fetchDataset = async (type) => {
    if (type === 'courses') {
      const { data } = await supabase.from('courses').select('title, category, difficulty, duration, status');
      return data || [];
    }
    if (type === 'certificates') {
      const { data } = await supabase.from('certificates').select('certificate_id, trainee_name, course_title, trainer_name, score_percentage, grade, issue_date');
      return data || [];
    }
    const { data } = await supabase.from('profiles').select('full_name, email, role, approval_status, streak_days');
    return data || [];
  };

  const exportCSV = async (type) => {
    setBusy(`csv-${type}`);
    const rows = await fetchDataset(type);
    const ws = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `capacity-connect-${type}.csv`;
    link.click();
    setBusy('');
    toast.success(`Exported ${type} CSV report!`);
  };

  const exportExcel = async (type) => {
    setBusy(`xlsx-${type}`);
    const rows = await fetchDataset(type);
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type);
    XLSX.writeFile(wb, `capacity-connect-${type}.xlsx`);
    setBusy('');
    toast.success(`Exported ${type} Excel (.xlsx) report!`);
  };

  const exportPDF = async (type) => {
    setBusy(`pdf-${type}`);
    const rows = await fetchDataset(type);
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Capacity Connect — ${type.toUpperCase()} REPORT`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}  |  Records: ${rows.length}`, 14, 26);
    let y = 38;
    rows.slice(0, 28).forEach((row, idx) => {
      const line = `${idx + 1}. ` + Object.values(row).slice(0, 4).join('  |  ');
      doc.text(line.slice(0, 95), 14, y);
      y += 7;
    });
    doc.save(`capacity-connect-${type}.pdf`);
    setBusy('');
    toast.success(`Exported ${type} PDF report!`);
  };

  const reportCards = [
    { key: 'profiles', title: 'Trainee & Trainer Directory', desc: 'All registered profiles, roles, approval statuses, and streaks.' },
    { key: 'courses', title: 'Courses & Catalog Report', desc: 'Published courses, categories, difficulty levels, and durations.' },
    { key: 'certificates', title: 'Issued Certificates Audit', desc: 'Certificate IDs, recipients, scores, grades, and issue dates.' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Export Center"
        description="Generate live downloadable reports straight from Supabase PostgreSQL in PDF, Excel (.xlsx), or CSV."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {reportCards.map((rc) => (
          <div key={rc.key} className="dash-card flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">{rc.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{rc.desc}</p>
            </div>
            <div className="flex flex-col gap-2">
              <button type="button" disabled={Boolean(busy)} onClick={() => exportPDF(rc.key)} className="btn-primary !py-2 text-xs">
                <FileText className="h-3.5 w-3.5" /> Download PDF
              </button>
              <button type="button" disabled={Boolean(busy)} onClick={() => exportExcel(rc.key)} className="btn-emerald !py-2 text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Download Excel (.xlsx)
              </button>
              <button type="button" disabled={Boolean(busy)} onClick={() => exportCSV(rc.key)} className="btn-secondary !py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> Download CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
