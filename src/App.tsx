import React, { useEffect, useMemo, useState } from 'react';
import {
  AppView,
  CheckResult,
  DetectedDefect,
  Disposition,
  InspectedImage,
  InspectionRecord,
  InspectionType,
  ProductCategory,
  SignatureBlock,
  SmartAlert,
  UserProfile,
  UserRole,
} from './types';
import {
  buildSampleDefects,
  DEMO_USERS,
  formatReportNumber,
  generateId,
  INITIAL_PRODUCT_CATEGORIES,
  SEEDED_HISTORY,
} from './data/presets';
import {
  analyzeImageQuality,
  scanCustomImageForAnomalies,
} from './utils/visionEngine';
import { evaluateChecklist, runDataIntegrityEngine } from './utils/integrityEngine';
import { bootstrapDatabase, saveCategories, saveRecords } from './utils/databaseApi';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/AppShell';
import { DashboardView, StagedImage } from './components/DashboardView';
import { InspectionResultsView } from './components/InspectionResultsView';
import { VerificationView } from './components/VerificationView';
import { FinalReportView } from './components/FinalReportView';
import { ArchiveView, SupervisorQueueView } from './components/QueueAndArchiveViews';
import {
  ArchitectureView,
  StandardsConfigView,
} from './components/StandardsAndArchViews';

const RECORDS_STORAGE_KEY = 'fqi_records_v1';
const CATEGORIES_STORAGE_KEY = 'fqi_categories_v1';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<AppView>('dashboard');

  const [categories, setCategories] = useState<ProductCategory[]>(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_PRODUCT_CATEGORIES;
  });

  const [records, setRecords] = useState<InspectionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(RECORDS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return SEEDED_HISTORY;
  });
  const [databaseStatus, setDatabaseStatus] = useState<'connecting' | 'connected' | 'offline'>(
    'connecting'
  );
  const [databaseReady, setDatabaseReady] = useState(false);

  const [activeRecordId, setActiveRecordId] = useState<string | null>(
    SEEDED_HISTORY[1]?.id ?? null
  );
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'success' | 'warn' } | null>(
    null
  );

  const [alerts, setAlerts] = useState<SmartAlert[]>([
    {
      id: 'alert-seed-1',
      type: 'critical',
      title: 'Critical Crack Awaiting Supervisor',
      message: 'HF220-2026-1193 flagged with radial bolt-hole crack — needs sign-off.',
      timestamp: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
      recordId: 'rec-seed-002',
      actionView: 'verification',
      unread: true,
    },
    {
      id: 'alert-seed-2',
      type: 'warning',
      title: 'Contradiction Detected',
      message:
        'BR305-2026-0309 notes claim "looks good" despite 3 active AI defects.',
      timestamp: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
      recordId: 'rec-seed-003',
      actionView: 'verification',
      unread: true,
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
    } catch {
      // localStorage quota exceeded for large custom uploads
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    let cancelled = false;
    bootstrapDatabase(records, categories)
      .then((data) => {
        if (cancelled) return;
        setRecords(data.records);
        setCategories(data.categories);
        setDatabaseStatus('connected');
        setDatabaseReady(true);
      })
      .catch((error: unknown) => {
        console.error('MongoDB API unavailable; using browser storage.', error);
        if (!cancelled) setDatabaseStatus('offline');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!databaseReady) return;
    saveRecords(records)
      .then(() => setDatabaseStatus('connected'))
      .catch((error: unknown) => {
        console.error('Could not save inspection records to MongoDB.', error);
        setDatabaseStatus('offline');
      });
  }, [records, databaseReady]);

  useEffect(() => {
    if (!databaseReady) return;
    saveCategories(categories)
      .then(() => setDatabaseStatus('connected'))
      .catch((error: unknown) => {
        console.error('Could not save product categories to MongoDB.', error);
        setDatabaseStatus('offline');
      });
  }, [categories, databaseReady]);

  const showToast = (msg: string, type: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3800);
  };

  const pushAlert = (alert: Omit<SmartAlert, 'id' | 'timestamp' | 'unread'>) => {
    setAlerts((prev) => [
      {
        ...alert,
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        unread: true,
      },
      ...prev.slice(0, 14),
    ]);
  };

  const activeRecord = useMemo(
    () => records.find((r) => r.id === activeRecordId) ?? null,
    [records, activeRecordId]
  );

  const activeCategory = useMemo(
    () =>
      activeRecord
        ? categories.find((c) => c.id === activeRecord.categoryId) ?? categories[0]
        : undefined,
    [activeRecord, categories]
  );

  const activeIssues = useMemo(
    () => (activeRecord ? runDataIntegrityEngine(activeRecord, activeCategory) : []),
    [activeRecord, activeCategory]
  );

  const pendingSupervisorCount = useMemo(
    () => records.filter((r) => r.status !== 'completed').length,
    [records]
  );

  const updateActiveRecord = (updater: (rec: InspectionRecord) => InspectionRecord) => {
    if (!activeRecordId) return;
    setRecords((prev) =>
      prev.map((r) => (r.id === activeRecordId ? updater(r) : r))
    );
  };

  const handleSwitchRole = (role: UserRole) => {
    const preset = DEMO_USERS[role];
    setUser(preset);
    showToast(`Switched to ${preset.role.toUpperCase()}: ${preset.name}`, 'info');
  };

  const handleStartInspection = async (payload: {
    productId: string;
    batchNumber: string;
    categoryId: string;
    inspectionType: InspectionType;
    shift: string;
    images: StagedImage[];
  }) => {
    if (!user) return;
    const category = categories.find((c) => c.id === payload.categoryId) ?? categories[0];
    const startTs = performance.now();
    const newId = generateId('rec');

    // Placeholder record immediately shown during animated scanning
    const initialImages: InspectedImage[] = payload.images.map((img) => ({
      id: generateId('img'),
      name: img.name,
      src: img.src,
      sampleKey: img.sampleKey,
      angleLabel: img.angleLabel,
      isCustomUpload: img.isCustomUpload,
      quality: {
        width: 1200,
        height: 900,
        brightness: 56,
        contrast: 68,
        sharpness: 84,
        status: 'Good',
        notes: 'Evaluating...',
      },
      defects: [],
    }));

    const placeholder: InspectionRecord = {
      id: newId,
      reportNumber: formatReportNumber(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      productId: payload.productId,
      batchNumber: payload.batchNumber,
      categoryId: category.id,
      categoryName: category.name,
      inspectionType: payload.inspectionType,
      shift: payload.shift,
      inspectorName: user.name,
      inspectorCode: user.employeeCode,
      status: 'draft',
      images: initialImages,
      checklist: evaluateChecklist(category, []),
      workerObservations: '',
      recommendedDisposition: 'hold',
      aiDurationMs: 0,
      currentStep: 4,
    };

    setRecords((prev) => [placeholder, ...prev]);
    setActiveRecordId(newId);
    setActiveView('inspection_results');
    setIsScanning(true);
    setScanStage(0);

    // Stage 1: Real browser pixel quality checks
    const qualityResults = await Promise.all(
      initialImages.map((img) => analyzeImageQuality(img.src))
    );
    await new Promise((r) => setTimeout(r, 420));
    setScanStage(1);

    // Stage 2: Defect localization (preset accurate boxes OR real edge-anomaly scan for custom uploads!)
    const scannedImages: InspectedImage[] = await Promise.all(
      initialImages.map(async (img, idx) => {
        const defects = img.sampleKey
          ? buildSampleDefects(img.sampleKey)
          : await scanCustomImageForAnomalies(img.src, `IMG${idx + 1}`);
        return {
          ...img,
          quality: qualityResults[idx],
          defects,
          analyzedAt: new Date().toISOString(),
          analysisMethod: img.sampleKey ? 'preset-yolo-sim' : 'canvas-edge-scan',
        };
      })
    );
    await new Promise((r) => setTimeout(r, 520));
    setScanStage(2);

    // Stage 3: Evaluate Checklist
    const allDefects = scannedImages.flatMap((i) => i.defects);
    const checklist = evaluateChecklist(category, allDefects);
    const hasCriticalOrFail = checklist.some((c) => c.aiStatus === 'fail');
    const recommendedDisposition: Disposition = hasCriticalOrFail ? 'rejected' : 'approved';
    await new Promise((r) => setTimeout(r, 380));
    setScanStage(3);

    await new Promise((r) => setTimeout(r, 340));
    const elapsed = Math.max(950, Math.round(performance.now() - startTs));

    setRecords((prev) =>
      prev.map((r) =>
        r.id === newId
          ? {
              ...r,
              images: scannedImages,
              checklist,
              recommendedDisposition,
              status: 'analyzed',
              aiDurationMs: elapsed,
              currentStep: 5,
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );

    setScanStage(4);
    setIsScanning(false);

    if (allDefects.length > 0) {
      pushAlert({
        type: allDefects.some((d) => d.severity === 'critical') ? 'critical' : 'warning',
        title: `${allDefects.length} Defect(s) Detected`,
        message: `${payload.productId || category.code}: confirm AI findings before sign-off.`,
        recordId: newId,
        actionView: 'inspection_results',
      });
      showToast(
        `AI Scan Complete: ${allDefects.length} defect(s) flagged for review.`,
        'warn'
      );
    } else {
      showToast('AI Scan Complete: 0 defects detected — unit meets standards.', 'success');
    }
  };

  const recalcChecklistPreservingOverrides = (
    rec: InspectionRecord,
    images: InspectedImage[]
  ) => {
    const cat = categories.find((c) => c.id === rec.categoryId);
    if (!cat) return rec.checklist;
    const fresh = evaluateChecklist(cat, images.flatMap((i) => i.defects));
    return fresh.map((f) => {
      const old = rec.checklist.find((o) => o.criterionId === f.criterionId);
      if (old?.overridden) {
        return { ...f, humanStatus: old.humanStatus, overridden: true };
      }
      return f;
    });
  };

  const handleUpdateDefect = (
    imageId: string,
    defectId: string,
    updates: Partial<DetectedDefect>
  ) => {
    updateActiveRecord((rec) => {
      const images = rec.images.map((img) =>
        img.id === imageId
          ? {
              ...img,
              defects: img.defects.map((d) =>
                d.id === defectId ? { ...d, ...updates } : d
              ),
            }
          : img
      );
      return {
        ...rec,
        images,
        checklist: recalcChecklistPreservingOverrides(rec, images),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleAddManualDefect = (imageId: string, defect: DetectedDefect) => {
    updateActiveRecord((rec) => {
      const images = rec.images.map((img) =>
        img.id === imageId ? { ...img, defects: [...img.defects, defect] } : img
      );
      return {
        ...rec,
        images,
        checklist: recalcChecklistPreservingOverrides(rec, images),
        updatedAt: new Date().toISOString(),
      };
    });
    showToast(`Added manual defect: ${defect.label}`, 'info');
  };

  const handleDeleteDefect = (imageId: string, defectId: string) => {
    updateActiveRecord((rec) => {
      const images = rec.images.map((img) =>
        img.id === imageId
          ? { ...img, defects: img.defects.filter((d) => d.id !== defectId) }
          : img
      );
      return {
        ...rec,
        images,
        checklist: recalcChecklistPreservingOverrides(rec, images),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleConfirmAllAi = () => {
    updateActiveRecord((rec) => ({
      ...rec,
      images: rec.images.map((img) => ({
        ...img,
        defects: img.defects.map((d) =>
          d.verification === 'pending' ? { ...d, verification: 'confirmed' } : d
        ),
      })),
      updatedAt: new Date().toISOString(),
    }));
    showToast('All AI findings confirmed by inspector.', 'success');
  };

  const handleOpenRecord = (rec: InspectionRecord, preferredView?: AppView) => {
    setActiveRecordId(rec.id);
    if (preferredView) {
      setActiveView(preferredView);
    } else if (rec.status === 'completed') {
      setActiveView('final_report');
    } else if (rec.status === 'worker_reviewed') {
      setActiveView('verification');
    } else {
      setActiveView('inspection_results');
    }
  };

  if (!user) {
    return <LoginScreen onLogin={(u) => setUser(u)} />;
  }

  return (
    <AppShell
      user={user}
      activeView={activeView}
      activeRecord={activeRecord}
      pendingSupervisorCount={pendingSupervisorCount}
      alerts={alerts}
      databaseStatus={databaseStatus}
      onNavigate={setActiveView}
      onSwitchRole={handleSwitchRole}
      onLogout={() => setUser(null)}
      onAlertClick={(alert) => {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alert.id ? { ...a, unread: false } : a))
        );
        const rec = records.find((r) => r.id === alert.recordId);
        if (rec) handleOpenRecord(rec, alert.actionView);
      }}
      onMarkAllAlertsRead={() =>
        setAlerts((prev) => prev.map((a) => ({ ...a, unread: false })))
      }
    >
      {activeView === 'dashboard' && (
        <DashboardView
          user={user}
          categories={categories}
          records={records}
          onStartInspection={handleStartInspection}
          onOpenRecord={(rec) => handleOpenRecord(rec)}
        />
      )}

      {activeView === 'inspection_results' && activeRecord && (
        <InspectionResultsView
          record={activeRecord}
          isScanning={isScanning}
          scanStage={scanStage}
          onUpdateDefect={handleUpdateDefect}
          onAddManualDefect={handleAddManualDefect}
          onDeleteDefect={handleDeleteDefect}
          onConfirmAllAi={handleConfirmAllAi}
          onBackToDashboard={() => setActiveView('dashboard')}
          onProceedToVerification={() => {
            updateActiveRecord((r) => ({
              ...r,
              currentStep: Math.max(r.currentStep, 7),
            }));
            setActiveView('verification');
          }}
        />
      )}

      {activeView === 'verification' && activeRecord && (
        <VerificationView
          user={user}
          record={activeRecord}
          issues={activeIssues}
          onUpdateChecklistStatus={(criterionId: string, status: CheckResult) =>
            updateActiveRecord((r) => ({
              ...r,
              checklist: r.checklist.map((c) =>
                c.criterionId === criterionId
                  ? {
                      ...c,
                      humanStatus: status,
                      overridden: status !== c.aiStatus,
                    }
                  : c
              ),
              updatedAt: new Date().toISOString(),
            }))
          }
          onUpdateObservations={(text) =>
            updateActiveRecord((r) => ({
              ...r,
              workerObservations: text,
              updatedAt: new Date().toISOString(),
            }))
          }
          onUpdateMetadata={(updates) =>
            updateActiveRecord((r) => ({
              ...r,
              ...updates,
              updatedAt: new Date().toISOString(),
            }))
          }
          onUpdateRecommendedDisposition={(d) =>
            updateActiveRecord((r) => ({
              ...r,
              recommendedDisposition: d,
              updatedAt: new Date().toISOString(),
            }))
          }
          onWorkerSignOff={(block: SignatureBlock) => {
            updateActiveRecord((r) => ({
              ...r,
              workerSignOff: block,
              status: r.status === 'completed' ? 'completed' : 'worker_reviewed',
              currentStep: Math.max(r.currentStep, 9),
              updatedAt: new Date().toISOString(),
            }));
            pushAlert({
              type: 'info',
              title: 'Ready for Supervisor Approval',
              message: `${activeRecord.productId || activeRecord.reportNumber} signed by ${block.signerName}.`,
              recordId: activeRecord.id,
              actionView: 'verification',
            });
            showToast('Worker review signed! Supervisor notified.', 'success');
          }}
          onSupervisorApprove={(disposition: Disposition, block: SignatureBlock) => {
            updateActiveRecord((r) => ({
              ...r,
              finalDisposition: disposition,
              supervisorSignOff: block,
              status: 'completed',
              currentStep: 10,
              updatedAt: new Date().toISOString(),
            }));
            pushAlert({
              type: 'success',
              title: `Report Finalized (${disposition.toUpperCase()})`,
              message: `${activeRecord.reportNumber} approved by ${block.signerName}.`,
              recordId: activeRecord.id,
              actionView: 'final_report',
            });
            showToast('Inspection approved and archived! Generating final report.', 'success');
            setActiveView('final_report');
          }}
          onSwitchToSupervisor={() => handleSwitchRole('supervisor')}
          onBackToResults={() => setActiveView('inspection_results')}
          onOpenReport={() => setActiveView('final_report')}
        />
      )}

      {activeView === 'final_report' && activeRecord && (
        <FinalReportView
          record={activeRecord}
          issues={activeIssues}
          onBackToVerification={() => setActiveView('verification')}
          onStartNewInspection={() => setActiveView('dashboard')}
        />
      )}

      {activeView === 'supervisor_queue' && (
        <SupervisorQueueView
          records={records}
          categories={categories}
          onReviewRecord={(rec) => handleOpenRecord(rec, 'verification')}
        />
      )}

      {activeView === 'archive' && (
        <ArchiveView
          records={records}
          categories={categories}
          onOpenReport={(rec) => handleOpenRecord(rec, 'final_report')}
          onDeleteRecord={(id) => {
            setRecords((prev) => prev.filter((r) => r.id !== id));
            if (activeRecordId === id) setActiveRecordId(null);
            showToast('Inspection record deleted.', 'info');
          }}
        />
      )}

      {activeView === 'standards' && (
        <StandardsConfigView
          categories={categories}
          onUpdateCategories={(next) => {
            setCategories(next);
            showToast('Quality standards updated.', 'success');
          }}
          onResetDefaults={() => {
            setCategories(INITIAL_PRODUCT_CATEGORIES);
            showToast('Reset to default factory quality standards.', 'info');
          }}
        />
      )}

      {activeView === 'architecture' && <ArchitectureView />}

      {/* Subtle Floating Toast */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-2">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold text-white border ${
              toast.type === 'success'
                ? 'bg-emerald-700 border-emerald-600'
                : toast.type === 'warn'
                ? 'bg-amber-600 border-amber-500'
                : 'bg-slate-900 border-slate-700'
            }`}
          >
            {toast.msg}
          </div>
        </div>
      )}
    </AppShell>
  );
}
