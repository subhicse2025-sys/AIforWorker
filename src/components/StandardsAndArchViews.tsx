import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  RotateCcw,
  Layers,
  Cpu,
  Database,
  Monitor,
  Server,
  Rocket,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { ChecklistCriterion, DefectType, ProductCategory } from '../types';
import { DEFECT_META, TEAM_MEMBERS } from '../data/presets';

interface StandardsConfigViewProps {
  categories: ProductCategory[];
  onUpdateCategories: (next: ProductCategory[]) => void;
  onResetDefaults: () => void;
}

export const StandardsConfigView: React.FC<StandardsConfigViewProps> = ({
  categories,
  onUpdateCategories,
  onResetDefaults,
}) => {
  const [activeCatId, setActiveCatId] = useState(categories[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newRef, setNewRef] = useState('QMS-900');
  const [newThreshold, setNewThreshold] = useState('');
  const [newDefect, setNewDefect] = useState<DefectType>('scratch');
  const [newMaxSev, setNewMaxSev] = useState<'none' | 'low' | 'medium'>('none');

  const activeCat = categories.find((c) => c.id === activeCatId) ?? categories[0];

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCat || !newName.trim()) return;
    const item: ChecklistCriterion = {
      id: `crit-${Date.now()}`,
      name: newName.trim(),
      standardRef: newRef.trim() || 'QMS-CUSTOM',
      threshold: newThreshold.trim() || 'Must satisfy visual standard',
      mappedDefectTypes: [newDefect],
      maxAllowedSeverity: newMaxSev,
      description: 'Custom configurable factory quality rule.',
    };
    onUpdateCategories(
      categories.map((c) =>
        c.id === activeCat.id ? { ...c, criteria: [...c.criteria, item] } : c
      )
    );
    setNewName('');
    setNewThreshold('');
  };

  const handleDeleteCriterion = (critId: string) => {
    if (!activeCat) return;
    onUpdateCategories(
      categories.map((c) =>
        c.id === activeCat.id
          ? { ...c, criteria: c.criteria.filter((cr) => cr.id !== critId) }
          : c
      )
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Adaptable Quality Standards Configurator
            </h2>
            <p className="text-xs text-slate-500">
              Configure product-specific checklist rules & tolerances. New inspections use these live rules immediately.
            </p>
          </div>
        </div>

        <button
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Selector */}
        <div className="lg:col-span-4 space-y-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCatId(cat.id)}
              className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                activeCat?.id === cat.id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold opacity-80">{cat.code}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    activeCat?.id === cat.id
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cat.criteria.length} rules
                </span>
              </div>
              <div className="text-sm font-bold mt-1">{cat.name}</div>
              <div
                className={`text-[11px] mt-0.5 ${
                  activeCat?.id === cat.id ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {cat.material} • {cat.department}
              </div>
            </button>
          ))}
        </div>

        {/* Criteria Editor */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {activeCat && (
            <>
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                <div className="text-sm font-bold text-slate-900">
                  {activeCat.name} — Inspection Criteria
                </div>
                <div className="text-xs text-slate-500">
                  Department: {activeCat.department} • Material: {activeCat.material}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {activeCat.criteria.map((cr) => (
                  <div key={cr.id} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{cr.name}</span>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          {cr.standardRef}
                        </span>
                        <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded">
                          Max Allowed: {cr.maxAllowedSeverity.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{cr.threshold}</div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        {cr.mappedDefectTypes.map((dt) => (
                          <span
                            key={dt}
                            className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${DEFECT_META[dt].bg} ${DEFECT_META[dt].text} ${DEFECT_META[dt].border}`}
                          >
                            {DEFECT_META[dt].label}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteCriterion(cr.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Rule Form */}
              <form
                onSubmit={handleAddCriterion}
                className="p-5 bg-slate-50 border-t border-slate-200 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-blue-600" />
                  Add Custom Quality Criterion
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Criterion Name (e.g. Coating Gloss Check)"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    value={newRef}
                    onChange={(e) => setNewRef(e.target.value)}
                    placeholder="Standard Ref (e.g. ISO-2813)"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  />
                  <input
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(e.target.value)}
                    placeholder="Pass threshold description..."
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={newDefect}
                    onChange={(e) => setNewDefect(e.target.value as DefectType)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    {Object.entries(DEFECT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        Trigger on: {v.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newMaxSev}
                    onChange={(e) =>
                      setNewMaxSev(e.target.value as 'none' | 'low' | 'medium')
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="none">Zero defects allowed</option>
                    <option value="low">Allow Low severity only</option>
                    <option value="medium">Allow up to Medium severity</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Rule to {activeCat.code}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const ArchitectureView: React.FC = () => {
  const layers = [
    {
      num: 'Layer 1',
      title: 'Frontend (React.js + Tailwind CSS)',
      status: 'Active in Prototype',
      icon: Monitor,
      color: 'border-pink-400 bg-pink-50/70 text-pink-700',
      desc: 'Worker dashboard, multi-image uploader, interactive bounding-box canvas, live contradiction alerts, digital signatures & PDF certificate export.',
    },
    {
      num: 'Layer 2',
      title: 'Backend (Node.js + Express)',
      status: 'MongoDB API',
      icon: Server,
      color: 'border-blue-400 bg-blue-50/70 text-blue-700',
      desc: 'JWT worker/supervisor authentication, inspection REST APIs, business logic orchestration, role-based approval workflows.',
    },
    {
      num: 'Layer 3',
      title: 'AI Processing (YOLO v8 + OpenCV + PyTorch)',
      status: 'Browser Sim Active',
      icon: Cpu,
      color: 'border-cyan-400 bg-cyan-50/70 text-cyan-700',
      desc: 'Real-time defect object detection, image quality validation (sharpness/exposure), and the Data Integrity & Contradiction Engine.',
    },
    {
      num: 'Layer 4',
      title: 'Database (MongoDB)',
      status: 'API Persistence',
      icon: Database,
      color: 'border-amber-400 bg-amber-50/70 text-amber-700',
      desc: 'Inspection records and product standards are stored in MongoDB through the Express API.',
    },
  ];

  const roadmap = [
    {
      phase: 'Phase 1 — Expansion',
      items: [
        'Additional industrial defect categories (weld porosity, burrs, coatings)',
        'Mobile-native tablet/phone companion app for shop-floor inspectors',
        'Offline inspection mode with background sync',
      ],
    },
    {
      phase: 'Phase 2 — Integration',
      items: [
        'Real-time production-line RTSP camera feeds',
        'ERP & MES bi-directional system connectivity (SAP / Oracle)',
        'Automated reject-gate PLC signaling',
      ],
    },
    {
      phase: 'Phase 3 — Intelligence',
      items: [
        'Predictive defect trend analytics across shifts & machines',
        'Voice-based multilingual worker guidance on the shop floor',
        'Continuous active-learning loop from human corrections',
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-[11px] font-medium text-blue-200 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-pink-300" />
            AI for Every Worker
          </span>
          <h2 className="text-2xl font-bold tracking-tight">
            System Architecture & Production Roadmap
          </h2>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            Built by <strong>Team NexaTech</strong> ({TEAM_MEMBERS.join(', ')}). This interactive
            prototype runs the complete 10-step frontend experience natively in the browser, with
            real pixel-level image quality checks, anomaly scanning, contradiction detection, and
            structured PDF generation.
          </p>
        </div>
      </div>

      {/* 4-Layer Architecture */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          4-Layer Target Architecture
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {layers.map((layer) => (
            <div
              key={layer.num}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex gap-4"
            >
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${layer.color}`}
              >
                <layer.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono uppercase text-slate-500 font-bold">
                    {layer.num}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {layer.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">{layer.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{layer.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Roadmap */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Rocket className="w-4 h-4 text-pink-500" />
          Future Roadmap
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roadmap.map((p) => (
            <div
              key={p.phase}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs"
            >
              <div className="text-sm font-bold text-slate-900 mb-3">{p.phase}</div>
              <ul className="space-y-2">
                {p.items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
