import React, { useEffect, useState } from 'react';
import {
  Download,
  Printer,
  FileJson,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ScanEye,
  Loader2,
} from 'lucide-react';
import { InspectionRecord, IntegrityIssue } from '../types';
import { renderAnnotatedImageDataUrl } from '../utils/visionEngine';
import { generateInspectionPDF } from '../utils/pdfReport';

interface FinalReportViewProps {
  record: InspectionRecord;
  issues: IntegrityIssue[];
  onBackToVerification: () => void;
  onStartNewInspection: () => void;
}

export const FinalReportView: React.FC<FinalReportViewProps> = ({
  record,
  issues,
  onBackToVerification,
  onStartNewInspection,
}) => {
  const [annotatedMap, setAnnotatedMap] = useState<Record<string, string>>({});
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const next: Record<string, string> = {};
      for (const img of record.images) {
        next[img.id] = await renderAnnotatedImageDataUrl(img, { maxWidth: 1000 });
      }
      if (active) setAnnotatedMap(next);
    })();
    return () => {
      active = false;
    };
  }, [record.images]);

  const handleDownloadPDF = async () => {
    setExportingPdf(true);
    try {
      await generateInspectionPDF(record, issues);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify({ record, integrityIssues: issues }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.reportNumber}_${record.productId || 'report'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const disposition = (record.finalDisposition ?? record.recommendedDisposition).toUpperCase();
  const stampStyle =
    disposition === 'APPROVED'
      ? 'text-emerald-700 border-emerald-600 bg-emerald-50'
      : disposition === 'REJECTED'
      ? 'text-red-700 border-red-600 bg-red-50'
      : 'text-amber-700 border-amber-600 bg-amber-50';

  const allDefects = record.images.flatMap((i) =>
    i.defects.map((d) => ({ ...d, imageName: i.name, angleLabel: i.angleLabel }))
  );

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
            Step 10 • Screen 4
          </span>
          <span className="text-sm font-bold text-slate-900">
            Structured Quality Report & PDF Export
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onBackToVerification}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Verification
          </button>
          <button
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            onClick={handleDownloadPDF}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            {exportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Printable Certificate Paper */}
      <article className="print-card max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
        {/* Report Header Banner */}
        <div className="bg-slate-900 text-white px-7 py-6 flex flex-wrap items-start justify-between gap-4 border-b-4 border-blue-600">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
              <ScanEye className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Quality Inspection Certificate
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Factory Quality Inspector • Team NexaTech
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono text-sm font-bold text-white">
              {record.reportNumber}
            </div>
            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
              {new Date(record.updatedAt).toLocaleString()}
            </div>
            <span
              className={`inline-block mt-2 px-3 py-0.5 rounded border-2 font-mono text-xs font-extrabold tracking-widest ${stampStyle}`}
            >
              {disposition}
            </span>
          </div>
        </div>

        <div className="p-7 space-y-6">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
            {[
              ['Product ID / Serial', record.productId || 'MISSING'],
              ['Batch Number', record.batchNumber || 'MISSING'],
              ['Product Category', record.categoryName],
              ['Inspection Type', record.inspectionType],
              ['Shift', record.shift],
              ['Inspector', `${record.inspectorName} (${record.inspectorCode})`],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {label}
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5 font-mono">
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Annotated Inspection Imagery */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 mb-3">
              1. Annotated Inspection Imagery ({record.images.length})
            </h3>
            <div
              className={`grid gap-4 ${
                record.images.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {record.images.map((img) => {
                const count = img.defects.filter(
                  (d) => d.verification !== 'false_positive'
                ).length;
                return (
                  <figure
                    key={img.id}
                    className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={annotatedMap[img.id] || img.src}
                      alt={img.name}
                      className="w-full max-h-[340px] object-contain bg-slate-950"
                    />
                    <figcaption className="px-3 py-2 flex items-center justify-between text-[11px] text-slate-600">
                      <span className="font-medium truncate">{img.angleLabel}</span>
                      <span className="font-mono shrink-0 ml-2">
                        Q: {img.quality.status} • {count} defect(s)
                      </span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>

          {/* Defect Findings Table */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 mb-3">
              2. Defect Detection Summary ({allDefects.length})
            </h3>
            {allDefects.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                No defects detected across captured inspection images.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Defect</th>
                      <th className="py-2 px-3">Location Zone</th>
                      <th className="py-2 px-3">Severity</th>
                      <th className="py-2 px-3">Confidence</th>
                      <th className="py-2 px-3">Human Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allDefects.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 px-3 font-semibold text-slate-900">{d.label}</td>
                        <td className="py-2 px-3 text-slate-600">{d.locationZone}</td>
                        <td className="py-2 px-3 uppercase font-mono text-[10px]">
                          {d.severity}
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {d.source === 'ai' ? `${d.confidence.toFixed(1)}%` : 'Manual'}
                        </td>
                        <td className="py-2 px-3 uppercase font-semibold text-[10px]">
                          {d.verification.replace('_', ' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Checklist Table */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 mb-3">
              3. Quality Standard Checklist Evaluation
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Criterion</th>
                    <th className="py-2 px-3">Reference</th>
                    <th className="py-2 px-3">AI Check</th>
                    <th className="py-2 px-3">Final Human</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {record.checklist.map((c) => (
                    <tr key={c.criterionId}>
                      <td className="py-2 px-3 font-semibold text-slate-900">
                        {c.criterionName}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-500">
                        {c.standardRef}
                      </td>
                      <td
                        className={`py-2 px-3 uppercase font-bold text-[10px] ${
                          c.aiStatus === 'fail' ? 'text-red-600' : 'text-emerald-600'
                        }`}
                      >
                        {c.aiStatus}
                      </td>
                      <td
                        className={`py-2 px-3 uppercase font-bold text-[10px] ${
                          c.humanStatus === 'fail' ? 'text-red-600' : 'text-emerald-600'
                        }`}
                      >
                        {c.humanStatus}
                        {c.overridden ? ' (Override)' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Data Integrity Audit */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 mb-3">
              4. Data Integrity & Contradiction Audit
            </h3>
            {issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Passed — zero missing fields and zero observation-to-image contradictions.
              </div>
            ) : (
              <div className="space-y-2">
                {issues.map((i) => (
                  <div
                    key={i.id}
                    className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                      i.kind === 'contradiction'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div>
                      <strong>{i.title}:</strong> {i.detail}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Observations */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-2 mb-3">
              5. Inspector Observations & Signatures
            </h3>
            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed mb-4">
              {record.workerObservations || 'No observations recorded.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Worker Review Sign-Off (Step 8)', block: record.workerSignOff },
                {
                  label: 'Supervisor Final Approval (Step 9)',
                  block: record.supervisorSignOff,
                },
              ].map(({ label, block }) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200 p-4 bg-white"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                    {label}
                  </div>
                  {block ? (
                    <>
                      <div className="h-12 flex items-end border-b border-slate-300 pb-1">
                        {block.signatureDataUrl ? (
                          <img
                            src={block.signatureDataUrl}
                            alt="Signature"
                            className="h-11 object-contain"
                          />
                        ) : (
                          <span className="font-serif italic text-xl text-slate-900">
                            {block.typedSignature || block.signerName}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-slate-900">
                        {block.signerName}{' '}
                        <span className="font-mono text-slate-500 font-normal">
                          ({block.signerCode})
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {new Date(block.timestamp).toLocaleString()}
                      </div>
                    </>
                  ) : (
                    <div className="h-16 flex items-center text-xs italic text-slate-400">
                      Pending digital signature…
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span>
              Interactive Prototype Output — Factory Quality Inspector by Team NexaTech
            </span>
            <span className="no-print">
              <button
                onClick={onStartNewInspection}
                className="text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                + Start New Inspection
              </button>
            </span>
          </div>
        </div>
      </article>
    </div>
  );
};
