import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Search,
  Trash2,
  UserCheck,
  Eye,
} from 'lucide-react';
import { InspectionRecord, ProductCategory } from '../types';
import { runDataIntegrityEngine } from '../utils/integrityEngine';
import { generateInspectionPDF } from '../utils/pdfReport';

interface SupervisorQueueViewProps {
  records: InspectionRecord[];
  categories: ProductCategory[];
  onReviewRecord: (record: InspectionRecord) => void;
}

export const SupervisorQueueView: React.FC<SupervisorQueueViewProps> = ({
  records,
  categories,
  onReviewRecord,
}) => {
  const pending = records.filter((r) => r.status !== 'completed');

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Supervisor Verification Queue ({pending.length})
            </h2>
            <p className="text-xs text-slate-500">
              Human-in-the-loop gate: prioritize items with contradictions or critical defects.
            </p>
          </div>
        </div>
      </div>

      {pending.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <div className="text-sm font-bold text-slate-900">Queue Clear!</div>
          <p className="text-xs text-slate-500 mt-1">
            Every inspection has been reviewed and approved.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pending.map((rec) => {
            const cat = categories.find((c) => c.id === rec.categoryId);
            const issues = runDataIntegrityEngine(rec, cat);
            const contradictions = issues.filter((i) => i.kind === 'contradiction').length;
            const activeDef = rec.images
              .flatMap((i) => i.defects)
              .filter((d) => d.verification !== 'false_positive').length;
            const hasCritical = rec.images
              .flatMap((i) => i.defects)
              .some(
                (d) => d.verification !== 'false_positive' && d.severity === 'critical'
              );
            const thumb = rec.images[0]?.src;

            return (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:border-blue-400 transition-colors flex flex-col gap-3"
              >
                <div className="flex gap-3.5">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={rec.productId}
                      className="w-24 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 truncate">
                        {rec.productId || 'MISSING-ID'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                          rec.status === 'worker_reviewed'
                            ? 'bg-pink-50 text-pink-700 border-pink-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {rec.status === 'worker_reviewed'
                          ? 'Worker Signed'
                          : 'Awaiting Review'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 mt-0.5 truncate">
                      {rec.categoryName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Inspector: <strong>{rec.inspectorName}</strong> • {rec.reportNumber}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {hasCritical && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                          <AlertCircle className="w-3 h-3" />
                          Critical Defect
                        </span>
                      )}
                      {contradictions > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {contradictions} Contradiction(s)
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {activeDef} Active Defect(s)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 line-clamp-1 pr-3">
                    {rec.workerObservations || 'No worker observations yet.'}
                  </span>
                  <button
                    onClick={() => onReviewRecord(rec)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Review & Approve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ArchiveViewProps {
  records: InspectionRecord[];
  categories: ProductCategory[];
  onOpenReport: (record: InspectionRecord) => void;
  onDeleteRecord: (recordId: string) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  records,
  categories,
  onOpenReport,
  onDeleteRecord,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'approved' | 'rejected' | 'rework' | 'pending'>(
    'all'
  );

  const filtered = records.filter((r) => {
    const q = search.toLowerCase();
    const matchesSearch =
      r.productId.toLowerCase().includes(q) ||
      r.reportNumber.toLowerCase().includes(q) ||
      r.categoryName.toLowerCase().includes(q) ||
      r.batchNumber.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filter === 'all') return true;
    if (filter === 'pending') return r.status !== 'completed';
    return (r.finalDisposition ?? r.recommendedDisposition) === filter;
  });

  const handleQuickPDF = async (rec: InspectionRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    const cat = categories.find((c) => c.id === rec.categoryId);
    const issues = runDataIntegrityEngine(rec, cat);
    await generateInspectionPDF(rec, issues);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Inspection Reports Archive ({records.length})
            </h2>
            <p className="text-xs text-slate-500">
              Full batch traceability across shifts — persisted locally in your browser.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search report, ID, batch..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:border-blue-500 focus:outline-none w-52"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="rework">Rework</option>
            <option value="pending">Pending Review</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-5">Report No.</th>
                <th className="py-3 px-4">Product / Batch</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Inspector</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No matching inspection reports found.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => {
                  const outcome = (rec.finalDisposition ?? rec.recommendedDisposition).toUpperCase();
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-mono font-semibold text-slate-900">
                        {rec.reportNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-slate-800">
                          {rec.productId || 'MISSING'}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {rec.batchNumber || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{rec.categoryName}</td>
                      <td className="py-3 px-4 text-slate-600">{rec.inspectorName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            rec.status !== 'completed'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : outcome === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : outcome === 'REJECTED'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {rec.status !== 'completed' ? 'PENDING' : outcome}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {new Date(rec.updatedAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onOpenReport(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> Open
                          </button>
                          <button
                            onClick={(e) => handleQuickPDF(rec, e)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> PDF
                          </button>
                          <button
                            onClick={() => onDeleteRecord(rec.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
