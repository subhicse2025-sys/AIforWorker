import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  Camera,
  Sparkles,
  Trash2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileCheck2,
  Layers,
  Plus,
  Search,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react';
import {
  InspectionRecord,
  InspectionType,
  ProductCategory,
  UserProfile,
} from '../types';
import { SAMPLE_ASSETS, SampleAsset } from '../data/presets';
import { CameraModal } from './CameraModal';

export interface StagedImage {
  id: string;
  name: string;
  src: string;
  sampleKey?: string;
  angleLabel: string;
  isCustomUpload?: boolean;
}

interface DashboardViewProps {
  user: UserProfile;
  categories: ProductCategory[];
  records: InspectionRecord[];
  onStartInspection: (payload: {
    productId: string;
    batchNumber: string;
    categoryId: string;
    inspectionType: InspectionType;
    shift: string;
    images: StagedImage[];
  }) => void;
  onOpenRecord: (record: InspectionRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  categories,
  records,
  onStartInspection,
  onOpenRecord,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-mp400');
  const [productId, setProductId] = useState('MP400-2026-0842');
  const [batchNumber, setBatchNumber] = useState('BATCH-AL-2612A');
  const [inspectionType, setInspectionType] = useState<InspectionType>('Final Outgoing QA');
  const [shift, setShift] = useState(user.shift);
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // KPI calculations from live records
  const totalCount = records.length;
  const completedRecords = records.filter((r) => r.status === 'completed');
  const approvedCount = completedRecords.filter(
    (r) => (r.finalDisposition ?? r.recommendedDisposition) === 'approved'
  ).length;
  const passRate =
    completedRecords.length > 0
      ? Math.round((approvedCount / completedRecords.length) * 100)
      : 0;
  const flaggedCount = records.filter(
    (r) => r.status === 'worker_reviewed' || r.status === 'analyzed'
  ).length;
  const avgTimeSec =
    records.length > 0
      ? (records.reduce((acc, r) => acc + r.aiDurationMs, 0) / records.length / 1000).toFixed(1)
      : '1.6';

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result);
        setStagedImages((prev) => [
          ...prev,
          {
            id: `stg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            src,
            angleLabel: `Upload Angle #${prev.length + 1}`,
            isCustomUpload: true,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    setFormNotice(null);
  };

  const handleLoadSample = (sample: SampleAsset, replace = false) => {
    const newImg: StagedImage = {
      id: `stg-samp-${sample.key}-${Date.now()}`,
      name: `${sample.key}.jpg`,
      src: sample.src,
      sampleKey: sample.key,
      angleLabel: sample.angleLabel,
      isCustomUpload: false,
    };
    setStagedImages((prev) => (replace ? [newImg] : [...prev.filter((p) => p.sampleKey !== sample.key), newImg]));
    setCategoryId(sample.categoryId);
    setProductId(sample.productIdHint);
    setBatchNumber(sample.batchHint);
    setFormNotice(null);
  };

  const handleLoadBatchDemo = () => {
    const batchImgs: StagedImage[] = [
      {
        id: `stg-batch-1-${Date.now()}`,
        name: 'aluminum-plate-defects.jpg',
        src: '/samples/aluminum-plate-defects.jpg',
        sampleKey: 'aluminum-plate',
        angleLabel: 'Unit A — Overhead Face',
      },
      {
        id: `stg-batch-2-${Date.now()}`,
        name: 'brake-rotor-damage.jpg',
        src: '/samples/brake-rotor-damage.jpg',
        sampleKey: 'brake-rotor',
        angleLabel: 'Unit B — Braking Track',
      },
    ];
    setStagedImages(batchImgs);
    setCategoryId('cat-mp400');
    setProductId('BATCH-MIX-2612');
    setBatchNumber('BATCH-MULTI-04');
    setInspectionType('Random Audit');
    setFormNotice(null);
  };

  const handleLaunch = () => {
    if (stagedImages.length === 0) {
      setFormNotice(
        'Upload at least one product image or click a Sample Product below to start AI inspection.'
      );
      return;
    }
    onStartInspection({
      productId: productId.trim(),
      batchNumber: batchNumber.trim(),
      categoryId,
      inspectionType,
      shift,
      images: stagedImages,
    });
  };

  const filteredRecords = records.filter((r) => {
    const q = historyFilter.toLowerCase();
    return (
      r.productId.toLowerCase().includes(q) ||
      r.reportNumber.toLowerCase().includes(q) ||
      r.categoryName.toLowerCase().includes(q) ||
      r.inspectorName.toLowerCase().includes(q)
    );
  });

  const getStatusBadge = (r: InspectionRecord) => {
    if (r.status === 'completed') {
      const disp = r.finalDisposition ?? r.recommendedDisposition;
      if (disp === 'approved')
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      if (disp === 'rejected') return 'bg-red-50 text-red-700 border-red-200';
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    if (r.status === 'worker_reviewed')
      return 'bg-pink-50 text-pink-700 border-pink-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  const getStatusLabel = (r: InspectionRecord) => {
    if (r.status === 'completed')
      return (r.finalDisposition ?? r.recommendedDisposition).toUpperCase();
    if (r.status === 'worker_reviewed') return 'Awaiting Supervisor';
    if (r.status === 'analyzed') return 'Needs Review';
    return 'Draft';
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Inspections',
            value: String(totalCount),
            sub: `${completedRecords.length} finalized reports`,
            icon: FileCheck2,
            accent: 'text-blue-600 bg-blue-50',
          },
          {
            label: 'First-Pass Yield',
            value: `${passRate}%`,
            sub: `${approvedCount} of ${completedRecords.length || 1} approved`,
            icon: CheckCircle2,
            accent: 'text-emerald-600 bg-emerald-50',
          },
          {
            label: 'Open / Flagged',
            value: String(flaggedCount),
            sub: 'Require review or approval',
            icon: ShieldAlert,
            accent: 'text-amber-600 bg-amber-50',
          },
          {
            label: 'Avg. AI Scan Time',
            value: `${avgTimeSec}s`,
            sub: 'vs. ~8 min manual check',
            icon: Clock,
            accent: 'text-pink-600 bg-pink-50',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between shadow-2xs"
          >
            <div>
              <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tracking-tight">
                {kpi.value}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{kpi.sub}</div>
            </div>
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${kpi.accent}`}>
              <kpi.icon className="w-4.5 h-4.5" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Split: Task Launcher + Quick Sample Loader */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Inspection Task Launcher */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-slate-50 to-white">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                  Steps 2–3 • Screen 1
                </span>
                <span className="text-[11px] text-slate-500">Multi-Image Batch Supported</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                New Inspection Task Launcher
              </h2>
            </div>
            <button
              onClick={handleLoadBatchDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-semibold cursor-pointer transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Load Multi-Image Batch Demo
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* Metadata Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Product Category & Quality Standard
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    const cat = categories.find((c) => c.id === e.target.value);
                    if (cat) {
                      setProductId(`${cat.code}-2026-${Math.floor(1000 + Math.random() * 8999)}`);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.code} — {cat.name} ({cat.criteria.length} standards)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Inspection Type
                </label>
                <select
                  value={inspectionType}
                  onChange={(e) => setInspectionType(e.target.value as InspectionType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option>Incoming QA</option>
                  <option>In-Process Check</option>
                  <option>Final Outgoing QA</option>
                  <option>Random Audit</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Product ID / Serial No.
                  <span className="ml-1 text-[10px] font-normal text-slate-400">
                    (leave blank to test Missing Info Alert)
                  </span>
                </label>
                <input
                  type="text"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  placeholder="e.g. MP400-2026-0842"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Batch Number
                </label>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="e.g. BATCH-AL-2612A"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Shift
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option>Shift A (06:00 – 14:00)</option>
                  <option>Shift B (14:00 – 22:00)</option>
                  <option>Shift C (22:00 – 06:00)</option>
                </select>
              </div>
            </div>

            {/* Drag & Drop Multi-Image Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-6 transition-all text-center ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-slate-900">
                Drop single or multiple product images here
              </div>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                PNG, JPG, or WEBP • Custom uploads run real browser-side OpenCV quality checks & edge-anomaly scanning
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Browse Images
                </button>
                <button
                  type="button"
                  onClick={() => setShowCamera(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Use Live Camera
                </button>
              </div>
            </div>

            {/* Staged Image Preview Strip */}
            {stagedImages.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Staged for Simultaneous AI Processing ({stagedImages.length})
                  </span>
                  <button
                    onClick={() => setStagedImages([])}
                    className="text-[11px] font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {stagedImages.map((img) => (
                    <div
                      key={img.id}
                      className="group relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-[4/3]"
                    >
                      <img
                        src={img.src}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() =>
                          setStagedImages((prev) => prev.filter((p) => p.id !== img.id))
                        }
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-900/80 text-white hover:bg-red-600 cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 to-transparent px-2 py-1.5">
                        <div className="text-[10px] font-medium text-white truncate">
                          {img.name}
                        </div>
                        <div className="text-[9px] text-slate-300 truncate">
                          {img.sampleKey ? 'Sample Preset' : 'Custom Upload'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {formNotice && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {formNotice}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-500" />
                Runs OpenCV Quality Check → YOLO v8 Detection → Standards Validation
              </div>
              <button
                onClick={handleLaunch}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-colors cursor-pointer"
              >
                Run AI Inspection
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Quick Sample Product Gallery */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col">
          <div className="mb-3.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-pink-500" />
              Photorealistic Sample Units
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any sample to load it immediately with matching product standards.
            </p>
          </div>

          <div className="space-y-2.5 flex-1">
            {SAMPLE_ASSETS.map((sample) => {
              const selected = stagedImages.some((s) => s.sampleKey === sample.key);
              const isClean = sample.expectedOutcome === 'Pass — Clean';
              const isCritical = sample.expectedOutcome === 'Critical Fail';
              return (
                <button
                  key={sample.key}
                  type="button"
                  onClick={() => handleLoadSample(sample, true)}
                  className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                      : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={sample.src}
                    alt={sample.label}
                    className="w-20 h-15 rounded-lg object-cover shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {sample.label}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {sample.subtitle}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          isClean
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isCritical
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {sample.expectedOutcome}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl bg-slate-900 text-slate-200 p-3.5 text-[11px] leading-relaxed">
            <div className="font-semibold text-white mb-0.5">
              Demo Tip — Test Contradiction Detection
            </div>
            Try opening the pending{' '}
            <strong className="text-pink-300">BR305-2026-0309</strong> record below — its notes
            claim &ldquo;looks good&rdquo; despite 3 detected defects!
          </div>
        </div>
      </div>

      {/* Recent Inspections Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Inspection Records</h3>
            <p className="text-xs text-slate-500">
              Click any inspection to resume verification, review AI detections, or download its PDF report.
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value)}
              placeholder="Search ID, report, inspector..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:border-blue-500 focus:outline-none w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-5 font-semibold">Report / Product ID</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold">Inspector</th>
                <th className="py-2.5 px-4 font-semibold">Defects</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Updated</th>
                <th className="py-2.5 px-5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => {
                const activeDef = rec.images
                  .flatMap((i) => i.defects)
                  .filter((d) => d.verification !== 'false_positive').length;
                return (
                  <tr
                    key={rec.id}
                    onClick={() => onOpenRecord(rec)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-5">
                      <div className="font-mono font-semibold text-slate-900">
                        {rec.productId || 'MISSING-ID'}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {rec.reportNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{rec.categoryName}</td>
                    <td className="py-3 px-4 text-slate-600">{rec.inspectorName}</td>
                    <td className="py-3 px-4">
                      {activeDef === 0 ? (
                        <span className="text-emerald-600 font-semibold">0 Clean</span>
                      ) : (
                        <span className="text-red-600 font-semibold">{activeDef} Flagged</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(
                          rec
                        )}`}
                      >
                        {getStatusLabel(rec)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                      {new Date(rec.updatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <span className="text-blue-600 font-semibold hover:underline">
                        Open →
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCamera && (
        <CameraModal
          onClose={() => setShowCamera(false)}
          onCapture={(dataUrl, fileName) => {
            setStagedImages((prev) => [
              ...prev,
              {
                id: `stg-cam-${Date.now()}`,
                name: fileName,
                src: dataUrl,
                angleLabel: `Live Camera #${prev.length + 1}`,
                isCustomUpload: true,
              },
            ]);
            setFormNotice(null);
          }}
        />
      )}
    </div>
  );
};
