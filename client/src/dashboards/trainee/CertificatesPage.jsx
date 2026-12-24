import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { Award, Copy, Download, ExternalLink } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, EmptyState, LoadingState, PageHeader } from '../../components/UIPrimitives';

export default function CertificatesPage() {
  const toast = useToast();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/engagement/certificates/mine');
        setCertificates(data.certificates || []);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const downloadPdf = (cert) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setFillColor(255, 248, 231);
    doc.rect(0, 0, w, h, 'F');
    doc.setDrawColor(29, 30, 27);
    doc.setLineWidth(10);
    doc.rect(24, 24, w - 48, h - 48);
    doc.setDrawColor(58, 161, 126);
    doc.setLineWidth(2);
    doc.rect(40, 40, w - 80, h - 80);

    doc.setFontSize(13);
    doc.setTextColor(47, 158, 115);
    doc.text('CAPACITY CONNECT  •  VERIFIED DIGITAL CERTIFICATE', w / 2, 100, { align: 'center' });

    doc.setFontSize(34);
    doc.setTextColor(29, 30, 27);
    doc.text('CERTIFICATE OF COMPLETION', w / 2, 160, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(87, 83, 78);
    doc.text('THIS CERTIFIES THAT', w / 2, 210, { align: 'center' });

    doc.setFontSize(30);
    doc.setTextColor(35, 45, 94);
    doc.text(cert.traineeName.toUpperCase(), w / 2, 260, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(68, 64, 60);
    doc.text(`has successfully completed "${cert.courseTitle}"`, w / 2, 310, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(47, 158, 115);
    doc.text(`Score: ${cert.scorePercentage}%  |  Grade: ${cert.grade}`, w / 2, 355, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `Certificate ID: ${cert.certificateId}  •  Trainer: ${cert.trainerName}  •  Verify at: ${window.location.origin}/verify/${cert.certificateId}`,
      w / 2,
      h - 80,
      { align: 'center' }
    );
    doc.save(`Certificate-${cert.certificateId}.pdf`);
    toast.success(`Downloaded Certificate-${cert.certificateId}.pdf`);
  };

  if (loading) return <LoadingState label="Loading your certificates..." />;

  return (
    <div>
      <PageHeader
        title="Digital Certificates & QR Verification"
        description="Download PDF certificates, scan QR codes, or share public verification links."
      />
      {certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates earned yet"
          description="Complete courses and assessments to unlock verified certificates."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {certificates.map((cert) => {
            const verifyUrl = `${window.location.origin}/verify/${cert.certificateId}`;
            return (
              <div
                key={cert._id || cert.certificateId}
                className="relative overflow-hidden rounded-3xl border-2 border-[#1d1e1b] bg-[#fff8e7] p-6 shadow-card"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Badge tone="emerald">{cert.grade}</Badge>
                    <h3 className="font-display-bold mt-3 text-xl uppercase text-[#1d1e1b]">
                      {cert.courseTitle}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-stone-700">
                      Awarded to: {cert.traineeName}
                    </p>
                    <p className="mt-2 text-xs text-stone-600">
                      ID: <strong className="font-mono text-indigo-700">{cert.certificateId}</strong> • Score: {cert.scorePercentage}%
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl border border-stone-200 bg-white p-2">
                    <QRCodeSVG value={verifyUrl} size={76} />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#1d1e1b]/15 pt-4">
                  <button type="button" onClick={() => downloadPdf(cert)} className="btn-orange !py-2 !px-4 text-xs">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(verifyUrl);
                      toast.success('Verification link copied!');
                    }}
                    className="btn-secondary !py-2 !px-3 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Link
                  </button>
                  <Link to={`/verify/${cert.certificateId}`} className="btn-emerald !py-2 !px-3 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" /> Verify Page
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
