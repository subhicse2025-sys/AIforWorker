import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  Sun,
  Flame,
  PlusSquare,
  ArrowRight,
  ArrowLeft,
  Cpu,
  ScanLine,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  BoundingBox,
  DetectedDefect,
  DefectType,
  InspectionRecord,
  Severity,
} from '../types';
import { DEFECT_META, SEVERITY_META } from '../data/presets';
import { getZoneLabel } from '../utils/visionEngine';

interface InspectionResultsViewProps {
  record: InspectionRecord;
  isScanning: boolean;
  scanStage: number; // 0..4
  onUpdateDefect: (
    imageId: string,
    defectId: string,
    updates: Partial<DetectedDefect>
  ) => void;
  onAddManualDefect: (imageId: string, defect: DetectedDefect) => void;
  onDeleteDefect: (imageId: string, defectId: string) => void;
  onConfirmAllAi: () => void;
  onProceedToVerification: () => void;
  onBackToDashboard: () => void;
}

const SCAN_STAGES = [
  { label: 'OpenCV Image Quality & Enhancement', desc: 'Computing sharpness, exposure & contrast histograms' },
  { label: 'YOLO v8 Defect Object Detection', desc: 'Localizing scratches, cracks, dents, chips & pitting' },
  { label: 'Quality Standard Checklist Validation', desc: 'Comparing findings against ISO/QMS tolerances' },
  { label: 'Data Integrity & Contradiction Check', desc: 'Scanning for missing fields & record mismatches' },
];

export const InspectionResultsView: React.FC<InspectionResultsViewProps> = ({
  record,
  isScanning,
  scanStage,
  onUpdateDefect,
  onAddManualDefect,
  onDeleteDefect,
  onConfirmAllAi,
  onProceedToVerification,
  onBackToDashboard,
}) => {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [enhanceOpenCV, setEnhanceOpenCV] = useState(false);
  const [zoom, setZoom] = useState(1);

  // Manual Defect Box Drawing
  const [drawMode, setDrawMode] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawCurrent, setDrawCurrent] = useState<{ x: number; y: number } | null>(null);
  const [pendingBox, setPendingBox] = useState<BoundingBox | null>(null);
  const [newDefType, setNewDefType] = useState<DefectType>('scratch');
  const [newDefSeverity, setNewDefSeverity] = useState<Severity>('medium');
  const [newDefLabel, setNewDefLabel] = useState('Manual Surface Defect');

  const stageRef = useRef<HTMLDivElement>(null);

  const activeImage = record.images[selectedImageIdx] ?? record.images[0];

  useEffect(() => {
    if (selectedImageIdx >= record.images.length) {
      setSelectedImageIdx(0);
    }
  }, [record.images.length, selectedImageIdx]);

  if (!activeImage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-sm text-slate-600 mb-4">No images in this inspection record.</p>
        <button
          onClick={onBackToDashboard}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const getRelPoint = (e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!drawMode) return;
    e.preventDefault();
    const p = getRelPoint(e);
    setDrawStart(p);
    setDrawCurrent(p);
    setPendingBox(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!drawMode || !drawStart) return;
    setDrawCurrent(getRelPoint(e));
  };

  const handleMouseUp = () => {
    if (!drawMode || !drawStart || !drawCurrent) return;
    const x = Math.min(drawStart.x, drawCurrent.x);
    const y = Math.min(drawStart.y, drawCurrent.y);
    const w = Math.abs(drawCurrent.x - drawStart.x);
    const h = Math.abs(drawCurrent.y - drawStart.y);
    setDrawStart(null);
    setDrawCurrent(null);
    if (w > 3 && h > 3) {
      setPendingBox({
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        w: Number(w.toFixed(1)),
        h: Number(h.toFixed(1)),
      });
      setNewDefLabel(`Manual ${DEFECT_META[newDefType].label}`);
    }
  };

  const handleSaveManualDefect = () => {
    if (!pendingBox) return;
    const newDefect: DetectedDefect = {
      id: `MAN-${Date.now().toString(36).toUpperCase()}`,
      type: newDefType,
      label: newDefLabel.trim() || `Manual ${DEFECT_META[newDefType].label}`,
      severity: newDefSeverity,
      confidence: 100,
      bbox: pendingBox,
      source: 'manual',
      verification: 'confirmed',
      description: 'Manually annotated by human inspector during AI verification review.',
      locationZone: getZoneLabel(pendingBox),
    };
    onAddManualDefect(activeImage.id, newDefect);
    setSelectedDefectId(newDefect.id);
    setPendingBox(null);
    setDrawMode(false);
  };

  const allDefects = record.images.flatMap((i) => i.defects);
  const activeCount = allDefects.filter((d) => d.verification !== 'false_positive').length;
  const pendingCount = allDefects.filter((d) => d.verification === 'pending').length;

  const qualityBadgeColor =
    activeImage.quality.status === 'Good'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : activeImage.quality.status === 'Acceptable'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';

  const draftRect =
    drawStart && drawCurrent
      ? {
          x: Math.min(drawStart.x, drawCurrent.x),
          y: Math.min(drawStart.y, drawCurrent.y),
          w: Math.abs(drawCurrent.x - drawStart.x),
          h: Math.abs(drawCurrent.y - drawStart.y),
        }
      : pendingBox;

  return (
    <div className="space-y-5 relative">
      {/* Real-Time AI Pipeline Overlay */}
      {isScanning && (
        <div className="bg-slate-900 text-white rounded-2xl border border-slate-700 p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/25 border border-blue-400/40 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-blue-300 animate-pulse" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight flex items-center gap-2">
                  Running Real-Time AI Inspection Pipeline
                  <span className="text-[10px] font-mono bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded-full">
                    Steps 4–5
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  Processing {record.images.length} image(s) simultaneously • {record.categoryName}
                </div>
              </div>
            </div>
            <ScanLine className="w-5 h-5 text-blue-400 animate-pulse" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SCAN_STAGES.map((st, idx) => {
              const done = scanStage > idx;
              const active = scanStage === idx;
              return (
                <div
                  key={st.label}
                  className={`rounded-xl p-3 border transition-all ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : active
                      ? 'bg-blue-500/15 border-blue-400/50'
                      : 'bg-slate-800/60 border-slate-700 opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : active ? (
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-blue-400 border-t-transparent animate-spin shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-500 shrink-0" />
                    )}
                    <span className="truncate">{st.label}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1.5 leading-snug">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Action Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-700">
            Steps 4–5 • Screen 2
          </span>
          <div className="text-sm font-bold text-slate-900">{record.categoryName}</div>
          <span className="text-xs font-mono text-slate-500">
            {record.productId || 'Missing Product ID'} • {record.batchNumber || 'No Batch'}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              activeCount === 0
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {activeCount === 0 ? '0 Defects — Clean' : `${activeCount} Active Defect(s)`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Task Setup
          </button>
          <button
            onClick={onProceedToVerification}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Quality Verification
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Annotated Image Viewer + Defect List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Interactive Annotated Viewer */}
        <div className="xl:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Viewer Toolbar */}
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setShowBoxes((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    showBoxes
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  Boxes
                </button>
                <button
                  onClick={() => setShowLabels((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    showLabels
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Labels
                </button>
                <button
                  onClick={() => setShowHeatmap((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    showHeatmap
                      ? 'bg-pink-600 text-white border-pink-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  Heatmap
                </button>
                <button
                  onClick={() => setEnhanceOpenCV((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    enhanceOpenCV
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                  title="Simulates OpenCV CLAHE contrast/brightness enhancement"
                >
                  <Sun className="w-3.5 h-3.5" />
                  OpenCV Boost
                </button>
                <button
                  onClick={() => {
                    setDrawMode((d) => !d);
                    setPendingBox(null);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    drawMode
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-500'
                  }`}
                >
                  <PlusSquare className="w-3.5 h-3.5" />
                  {drawMode ? 'Drawing Box… (Drag)' : 'Add Manual Box'}
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-600 w-11 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Canvas Stage */}
            <div className="bg-slate-950 p-4 overflow-auto flex items-center justify-center min-h-[380px] relative">
              <div
                ref={stageRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className={`relative inline-block max-w-full transition-transform duration-150 select-none ${
                  drawMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
              >
                <img
                  src={activeImage.src}
                  alt={activeImage.name}
                  draggable={false}
                  style={{
                    filter: enhanceOpenCV
                      ? 'contrast(1.28) brightness(1.08) saturate(1.12)'
                      : 'none',
                  }}
                  className="block max-h-[500px] w-auto rounded-lg"
                />

                {/* Scanning laser line while running */}
                {isScanning && (
                  <div className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_4px_rgba(34,211,238,0.65)] animate-scanline" />
                )}

                {/* Bounding Boxes */}
                {!isScanning &&
                  showBoxes &&
                  activeImage.defects.map((defect) => {
                    const meta = DEFECT_META[defect.type];
                    const isSelected = selectedDefectId === defect.id;
                    const isFalsePos = defect.verification === 'false_positive';
                    return (
                      <button
                        key={defect.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDefectId(defect.id);
                        }}
                        style={{
                          left: `${defect.bbox.x}%`,
                          top: `${defect.bbox.y}%`,
                          width: `${defect.bbox.w}%`,
                          height: `${defect.bbox.h}%`,
                          borderColor: meta.color,
                          backgroundColor: showHeatmap
                            ? undefined
                            : isSelected
                            ? `${meta.color}33`
                            : `${meta.color}18`,
                        }}
                        className={`absolute border-2 rounded-xs transition-all cursor-pointer ${
                          isFalsePos ? 'border-dashed opacity-45' : ''
                        } ${isSelected ? 'ring-2 ring-white shadow-lg z-20' : 'z-10'}`}
                      >
                        {showHeatmap && !isFalsePos && (
                          <div
                            className="absolute inset-0 rounded-full blur-md opacity-70 pointer-events-none"
                            style={{
                              background: `radial-gradient(circle, ${meta.color} 0%, transparent 72%)`,
                            }}
                          />
                        )}
                        {showLabels && (
                          <span
                            style={{ backgroundColor: meta.color }}
                            className="absolute -top-6 left-0 whitespace-nowrap px-1.5 py-0.5 rounded-xs text-[10px] font-bold text-white shadow-sm"
                          >
                            {defect.label}{' '}
                            {defect.source === 'ai'
                              ? `${defect.confidence.toFixed(0)}%`
                              : 'MAN'}
                            {isFalsePos ? ' (FP)' : ''}
                          </span>
                        )}
                      </button>
                    );
                  })}

                {/* Drawing Preview Rectangle */}
                {draftRect && (
                  <div
                    style={{
                      left: `${draftRect.x}%`,
                      top: `${draftRect.y}%`,
                      width: `${draftRect.w}%`,
                      height: `${draftRect.h}%`,
                    }}
                    className="absolute border-2 border-dashed border-emerald-400 bg-emerald-400/20 pointer-events-none z-30"
                  />
                )}
              </div>

              {/* Clean PASS overlay badge */}
              {!isScanning && activeImage.defects.length === 0 && (
                <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600/95 text-white px-3.5 py-2 text-xs font-semibold shadow-lg">
                  <ShieldCheck className="w-4 h-4" />
                  Zero visible defects detected — surface meets standard
                </div>
              )}

              {/* Method badge */}
              <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-slate-900/80 border border-slate-700 px-2.5 py-1 text-[10px] font-mono text-slate-200 backdrop-blur-xs">
                <Sparkles className="w-3 h-3 text-pink-400" />
                {activeImage.analysisMethod === 'canvas-edge-scan'
                  ? 'Live Canvas Edge-Anomaly Scan'
                  : 'YOLO v8 Prototype Engine'}
              </div>
            </div>

            {/* Inline Manual Defect Creation Modal Strip */}
            {pendingBox && (
              <div className="p-4 bg-emerald-50 border-t border-emerald-200 flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-[10px] font-bold uppercase text-emerald-800 mb-1">
                    Manual Defect Label
                  </label>
                  <input
                    value={newDefLabel}
                    onChange={(e) => setNewDefLabel(e.target.value)}
                    className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-emerald-800 mb-1">
                    Type
                  </label>
                  <select
                    value={newDefType}
                    onChange={(e) => setNewDefType(e.target.value as DefectType)}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {Object.entries(DEFECT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-emerald-800 mb-1">
                    Severity
                  </label>
                  <select
                    value={newDefSeverity}
                    onChange={(e) => setNewDefSeverity(e.target.value as Severity)}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPendingBox(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveManualDefect}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Save Defect
                  </button>
                </div>
              </div>
            )}

            {/* Multi-Image Gallery Strip */}
            {record.images.length > 1 && (
              <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2.5 overflow-x-auto">
                {record.images.map((img, idx) => {
                  const count = img.defects.filter(
                    (d) => d.verification !== 'false_positive'
                  ).length;
                  return (
                    <button
                      key={img.id}
                      onClick={() => {
                        setSelectedImageIdx(idx);
                        setSelectedDefectId(null);
                      }}
                      className={`shrink-0 flex items-center gap-2.5 p-1.5 pr-3 rounded-xl border transition-all cursor-pointer ${
                        idx === selectedImageIdx
                          ? 'bg-white border-blue-600 ring-2 ring-blue-600/15'
                          : 'bg-white/70 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={img.src}
                        alt={img.name}
                        className="w-14 h-11 rounded-lg object-cover"
                      />
                      <div className="text-left">
                        <div className="text-[11px] font-semibold text-slate-900 max-w-[130px] truncate">
                          {img.angleLabel}
                        </div>
                        <div
                          className={`text-[10px] font-medium ${
                            count === 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {count === 0 ? 'Clean' : `${count} defect(s)`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* OpenCV Image Quality Validation Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  OpenCV Image Quality Validation
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${qualityBadgeColor}`}
                >
                  {activeImage.quality.status}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {activeImage.quality.width} × {activeImage.quality.height} px •{' '}
                {(record.aiDurationMs / 1000).toFixed(2)}s scan
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-2">
              {[
                { label: 'Sharpness (Focus)', value: activeImage.quality.sharpness },
                { label: 'Brightness', value: activeImage.quality.brightness },
                { label: 'Contrast', value: activeImage.quality.contrast },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-500">{m.label}</span>
                    <span className="font-mono font-semibold text-slate-900">{m.value}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        m.value < 32
                          ? 'bg-amber-500'
                          : m.value > 85 && m.label === 'Brightness'
                          ? 'bg-amber-500'
                          : 'bg-blue-600'
                      }`}
                      style={{ width: `${m.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">{activeImage.quality.notes}</p>
          </div>
        </div>

        {/* Right: Defect Findings & Human Verification List */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Detected Defects ({activeImage.defects.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Human-in-the-loop: confirm or reject AI findings
                </p>
              </div>
              {pendingCount > 0 && (
                <button
                  onClick={onConfirmAllAi}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold cursor-pointer"
                >
                  Confirm All
                </button>
              )}
            </div>

            <div className="p-3 space-y-2.5 max-h-[560px] overflow-y-auto">
              {activeImage.defects.length === 0 ? (
                <div className="py-10 px-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    No Defects Found
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    AI scan verified a uniform surface. Spotted something manually? Click{' '}
                    <strong>Add Manual Box</strong> above the image to annotate it.
                  </p>
                </div>
              ) : (
                activeImage.defects.map((d) => {
                  const meta = DEFECT_META[d.type];
                  const isSelected = selectedDefectId === d.id;
                  return (
                    <div
                      key={d.id}
                      onClick={() => setSelectedDefectId(d.id)}
                      className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                          : d.verification === 'false_positive'
                          ? 'border-slate-200 bg-slate-50 opacity-70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span
                              className={`text-xs font-bold text-slate-900 ${
                                d.verification === 'false_positive' ? 'line-through' : ''
                              }`}
                            >
                              {d.label}
                            </span>
                            {d.source === 'manual' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-mono">
                                MANUAL
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {d.locationZone} •{' '}
                            {d.source === 'ai'
                              ? `Conf. ${d.confidence.toFixed(1)}%`
                              : 'Inspector Added'}
                          </div>
                        </div>

                        <select
                          value={d.severity}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            onUpdateDefect(activeImage.id, d.id, {
                              severity: e.target.value as Severity,
                            })
                          }
                          className={`text-[10px] font-semibold uppercase rounded-md border px-1.5 py-0.5 cursor-pointer ${
                            SEVERITY_META[d.severity].badge
                          }`}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>

                      <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                        {d.description}
                      </p>

                      <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateDefect(activeImage.id, d.id, {
                                verification: 'confirmed',
                              });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                              d.verification === 'confirmed'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Confirm
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateDefect(activeImage.id, d.id, {
                                verification: 'false_positive',
                              });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                              d.verification === 'false_positive'
                                ? 'bg-slate-700 text-white border-slate-700'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            False Pos.
                          </button>
                        </div>

                        {d.source === 'manual' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteDefect(activeImage.id, d.id);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Delete manual box"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3.5 bg-slate-50 border-t border-slate-200">
              {pendingCount > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700 mb-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{pendingCount} AI finding(s) still awaiting your confirmation.</span>
                </div>
              )}
              <button
                onClick={onProceedToVerification}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                Continue to Quality Verification & Integrity Check
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
