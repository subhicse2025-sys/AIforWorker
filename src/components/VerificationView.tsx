import React, { useRef, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  UserCheck,
  PenTool,
  RotateCcw,
  Sparkles,
  Lock,
} from 'lucide-react';
import {
  CheckResult,
  Disposition,
  InspectionRecord,
  IntegrityIssue,
  SignatureBlock,
  UserProfile,
} from '../types';

interface VerificationViewProps {
  user: UserProfile;
  record: InspectionRecord;
  issues: IntegrityIssue[];
  onUpdateChecklistStatus: (criterionId: string, status: CheckResult) => void;
  onUpdateObservations: (text: string) => void;
  onUpdateMetadata: (updates: Partial<Pick<InspectionRecord, 'productId' | 'batchNumber'>>) => void;
  onUpdateRecommendedDisposition: (d: Disposition) => void;
  onWorkerSignOff: (block: SignatureBlock) => void;
  onSupervisorApprove: (disposition: Disposition, block: SignatureBlock) => void;
  onSwitchToSupervisor: () => void;
  onBackToResults: () => void;
  onOpenReport: () => void;
}

const SignaturePad: React.FC<{
  signerName: string;
  onChange: (data: { signatureDataUrl?: string; typedSignature: string }) => void;
}> = ({ signerName, onChange }) => {
  const [mode, setMode] = useState<'type' | 'draw'>('type');
  const [typed, setTyped] = useState(signerName);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const url = canvasRef.current?.toDataURL('image/png');
    onChange({ signatureDataUrl: url, typedSignature: typed });
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    onChange({ signatureDataUrl: undefined, typedSignature: typed });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-600">Digital Signature</span>
        <div className="flex bg-slate-100 rounded-md p-0.5 border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('type')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
              mode === 'type' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            Type
          </button>
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            <PenTool className="w-2.5 h-2.5" />
            Draw
          </button>
        </div>
      </div>

      {mode === 'type' ? (
        <input
          type="text"
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value);
            onChange({ typedSignature: e.target.value, signatureDataUrl: undefined });
          }}
          placeholder="Type full name to sign"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg italic font-serif text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      ) : (
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={420}
            height={90}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onPointerLeave={handleUp}
            className="w-full h-[90px] rounded-lg border border-slate-300 bg-white touch-none cursor-crosshair"
          />
          <button
            type="button"
            onClick={clearCanvas}
            className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-600 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Clear
          </button>
        </div>
      )}
    </div>
  );
};

export const VerificationView: React.FC<VerificationViewProps> = ({
  user,
  record,
  issues,
  onUpdateChecklistStatus,
  onUpdateObservations,
  onUpdateMetadata,
  onUpdateRecommendedDisposition,
  onWorkerSignOff,
  onSupervisorApprove,
  onSwitchToSupervisor,
  onBackToResults,
  onOpenReport,
}) => {
  const [workerComment, setWorkerComment] = useState(
    record.workerSignOff?.comment || 'AI annotations reviewed against physical unit.'
  );
  const [workerSig, setWorkerSig] = useState<{
    signatureDataUrl?: string;
    typedSignature: string;
  }>({
    typedSignature: record.workerSignOff?.typedSignature || user.name,
  });

  const [supDisposition, setSupDisposition] = useState<Disposition>(
    record.finalDisposition ?? record.recommendedDisposition
  );
  const [supComment, setSupComment] = useState(
    record.supervisorSignOff?.comment ||
      'Verified photographic evidence, checklist compliance, and integrity audit.'
  );
  const [supSig, setSupSig] = useState<{
    signatureDataUrl?: string;
    typedSignature: string;
  }>({
    typedSignature: record.supervisorSignOff?.typedSignature || user.name,
  });

  const contradictions = issues.filter((i) => i.kind === 'contradiction');
  const missingInfos = issues.filter((i) => i.kind === 'missing_info');
  const qualityWarnings = issues.filter((i) => i.kind === 'quality_warning');
  const criticalCount = issues.filter((i) => i.severity === 'critical').length;

  const handleWorkerSubmit = () => {
    onWorkerSignOff({
      signerName: user.name,
      signerCode: user.employeeCode,
      role: 'worker',
      timestamp: new Date().toISOString(),
      typedSignature: workerSig.typedSignature || user.name,
      signatureDataUrl: workerSig.signatureDataUrl,
      comment: workerComment,
    });
  };

  const handleSupervisorSubmit = () => {
    onSupervisorApprove(supDisposition, {
      signerName: user.name,
      signerCode: user.employeeCode,
      role: 'supervisor',
      timestamp: new Date().toISOString(),
      typedSignature: supSig.typedSignature || user.name,
      signatureDataUrl: supSig.signatureDataUrl,
      comment: supComment,
    });
  };

  const statusPill = (st: CheckResult) => {
    if (st === 'pass') return 'bg-emerald-600 text-white border-emerald-600';
    if (st === 'fail') return 'bg-red-600 text-white border-red-600';
    return 'bg-amber-500 text-white border-amber-500';
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
            Steps 6–9 • Screen 3
          </span>
          <h2 className="text-sm font-bold text-slate-900">
            Quality Verification, Data Integrity & Human Sign-Off
          </h2>
          {criticalCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              {criticalCount} Critical Integrity Alert(s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Records Consistent
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onBackToResults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            AI Results
          </button>
          <button
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            Preview Final Report
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Checklist + Observations */}
        <div className="xl:col-span-7 space-y-5">
          {/* Quick Metadata Fix Bar (if missing) */}
          {(!record.productId.trim() || !record.batchNumber.trim()) && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <div className="text-xs font-bold text-amber-900 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Complete Missing Record Identifiers
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={record.productId}
                  onChange={(e) => onUpdateMetadata({ productId: e.target.value })}
                  placeholder="Enter Product / Serial ID (required)"
                  className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-mono"
                />
                <input
                  value={record.batchNumber}
                  onChange={(e) => onUpdateMetadata({ batchNumber: e.target.value })}
                  placeholder="Enter Batch Number"
                  className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* Step 6: Automated Quality Checklist */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Quality Standard Checklist ({record.categoryName})
                </h3>
                <p className="text-xs text-slate-500">
                  Auto-evaluated by AI against factory standards. Override any item to verify human control.
                </p>
              </div>
              <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                Step 6
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {record.checklist.map((item) => (
                <div
                  key={item.criterionId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">
                        {item.criterionName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {item.standardRef}
                      </span>
                      {item.overridden && (
                        <span className="text-[10px] font-semibold text-pink-700 bg-pink-50 border border-pink-200 px-1.5 py-0.5 rounded">
                          Human Override
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Standard: {item.threshold}
                    </div>
                    <div
                      className={`text-[11px] mt-1 font-medium ${
                        item.aiStatus === 'fail'
                          ? 'text-red-600'
                          : item.aiStatus === 'review'
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      AI: {item.aiStatus.toUpperCase()} — {item.aiReason}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {(['pass', 'review', 'fail'] as CheckResult[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateChecklistStatus(item.criterionId, st)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold uppercase border transition-colors cursor-pointer ${
                          item.humanStatus === st
                            ? statusPill(st)
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 8: Worker Observations & Review Sign-Off */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Worker Review & Observations (Step 8)
                </h3>
                <p className="text-xs text-slate-500">
                  Contradiction engine validates your notes live against AI & checklist evidence.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateObservations('Product looks good, no defect visible on surface.')
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-[11px] font-semibold cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Test Contradiction Alert
              </button>
            </div>

            <textarea
              rows={3}
              value={record.workerObservations}
              onChange={(e) => onUpdateObservations(e.target.value)}
              placeholder="Document physical inspection notes, measurements, or handling remarks..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Worker Recommended Disposition
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'approved', label: 'Approve / Pass', cls: 'emerald' },
                    { id: 'rework', label: 'Rework', cls: 'amber' },
                    { id: 'rejected', label: 'Reject / Scrap', cls: 'red' },
                    { id: 'hold', label: 'Hold for Review', cls: 'slate' },
                  ] as { id: Disposition; label: string; cls: string }[]
                ).map((opt) => {
                  const active = record.recommendedDisposition === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdateRecommendedDisposition(opt.id);
                        setSupDisposition(opt.id);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? opt.cls === 'emerald'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : opt.cls === 'amber'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : opt.cls === 'red'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {record.workerSignOff ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-emerald-900">
                      Worker Review Signed — {record.workerSignOff.signerName} (
                      {record.workerSignOff.signerCode})
                    </div>
                    <div className="text-[11px] text-emerald-700 font-mono">
                      {new Date(record.workerSignOff.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleWorkerSubmit}
                  className="text-[11px] font-semibold text-emerald-800 hover:underline cursor-pointer"
                >
                  Re-sign
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <input
                  value={workerComment}
                  onChange={(e) => setWorkerComment(e.target.value)}
                  placeholder="Sign-off comment (optional)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <SignaturePad signerName={user.name} onChange={setWorkerSig} />
                <button
                  onClick={handleWorkerSubmit}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
                >
                  Submit Worker Review & Notify Supervisor
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Data Integrity Engine + Supervisor Approval */}
        <div className="xl:col-span-5 space-y-5">
          {/* Step 7: Live Data Integrity Engine */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4.5 h-4.5 text-pink-400" />
                <div>
                  <h3 className="text-sm font-bold">Data Integrity Engine</h3>
                  <p className="text-[10px] text-slate-400">
                    Real-time Missing Info & Contradiction Flagging
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono bg-white/10 px-2 py-0.5 rounded">
                Step 7
              </span>
            </div>

            <div className="p-4 space-y-3">
              {/* Summary Badges */}
              <div className="grid grid-cols-3 gap-2">
                <div
                  className={`rounded-lg p-2.5 border text-center ${
                    contradictions.length > 0
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <div className="text-lg font-bold leading-none">
                    {contradictions.length}
                  </div>
                  <div className="text-[10px] font-semibold mt-1">Contradictions</div>
                </div>
                <div
                  className={`rounded-lg p-2.5 border text-center ${
                    missingInfos.length > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <div className="text-lg font-bold leading-none">{missingInfos.length}</div>
                  <div className="text-[10px] font-semibold mt-1">Missing Info</div>
                </div>
                <div
                  className={`rounded-lg p-2.5 border text-center ${
                    qualityWarnings.length > 0
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <div className="text-lg font-bold leading-none">
                    {qualityWarnings.length}
                  </div>
                  <div className="text-[10px] font-semibold mt-1">Image Alerts</div>
                </div>
              </div>

              {issues.length === 0 ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center">
                  <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <div className="text-xs font-bold text-emerald-900">
                    100% Data Integrity Verified
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    All required fields complete and observations align with AI image evidence.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
                  {issues.map((issue) => (
                    <div
                      key={issue.id}
                      className={`rounded-xl border p-3 text-xs ${
                        issue.kind === 'contradiction'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {issue.kind === 'contradiction' ? (
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold">{issue.title}</span>
                            <span
                              className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded font-bold ${
                                issue.kind === 'contradiction'
                                  ? 'bg-red-200/70 text-red-800'
                                  : 'bg-amber-200/70 text-amber-800'
                              }`}
                            >
                              {issue.kind.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] mt-1 opacity-90 leading-snug">
                            {issue.detail}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Step 9: Supervisor Final Approval */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
                  <UserCheck className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Supervisor Approval (Step 9)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    AI assists, humans decide — final closure gate
                  </p>
                </div>
              </div>
            </div>

            {record.supervisorSignOff ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                  Approved & Finalized —{' '}
                  {(record.finalDisposition ?? record.recommendedDisposition).toUpperCase()}
                </div>
                <div className="text-[11px] text-emerald-800">
                  Signed by <strong>{record.supervisorSignOff.signerName}</strong> (
                  {record.supervisorSignOff.signerCode}) •{' '}
                  {new Date(record.supervisorSignOff.timestamp).toLocaleString()}
                </div>
                <button
                  onClick={onOpenReport}
                  className="w-full mt-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Open Final Report & Download PDF →
                </button>
              </div>
            ) : user.role !== 'supervisor' ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center space-y-3">
                <Lock className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-xs font-semibold text-slate-800">
                  Supervisor Role Required for Final Approval
                </div>
                <p className="text-[11px] text-slate-500">
                  Switch to Supervisor mode (Supervisor 1 — SUP-012) to review evidence,
                  override dispositions, and digitally sign this report.
                </p>
                <button
                  onClick={onSwitchToSupervisor}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Switch to Supervisor Role
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Final Disposition Decision
                  </label>
                  <select
                    value={supDisposition}
                    onChange={(e) => setSupDisposition(e.target.value as Disposition)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="approved">APPROVED — Release to Dispatch</option>
                    <option value="rework">REWORK — Route Back to Line</option>
                    <option value="rejected">REJECTED — Quarantine Unit</option>
                    <option value="hold">HOLD — Engineering Escalation</option>
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={supComment}
                  onChange={(e) => setSupComment(e.target.value)}
                  placeholder="Supervisor approval note..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />

                <SignaturePad signerName={user.name} onChange={setSupSig} />

                <button
                  onClick={handleSupervisorSubmit}
                  className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold shadow-md shadow-pink-600/20 cursor-pointer"
                >
                  Approve, Archive & Generate Final Report
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
