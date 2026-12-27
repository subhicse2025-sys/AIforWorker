export type UserRole = 'worker' | 'supervisor';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  employeeCode: string;
  shift: string;
  avatarInitials: string;
}

export type DefectType =
  | 'scratch'
  | 'crack'
  | 'dent'
  | 'corrosion'
  | 'edge_chip'
  | 'surface_damage';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type VerificationStatus = 'pending' | 'confirmed' | 'false_positive';

export type CheckResult = 'pass' | 'fail' | 'review';

export type Disposition = 'approved' | 'rework' | 'rejected' | 'hold';

export type InspectionStatus =
  | 'draft'
  | 'analyzed'
  | 'worker_reviewed'
  | 'completed';

export type InspectionType =
  | 'Incoming QA'
  | 'In-Process Check'
  | 'Final Outgoing QA'
  | 'Random Audit';

export type AppView =
  | 'dashboard'
  | 'inspection_results'
  | 'verification'
  | 'final_report'
  | 'supervisor_queue'
  | 'archive'
  | 'standards'
  | 'architecture';

export interface BoundingBox {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // percentage 0-100
  h: number; // percentage 0-100
}

export interface DetectedDefect {
  id: string;
  type: DefectType;
  label: string;
  severity: Severity;
  confidence: number; // 0-100
  bbox: BoundingBox;
  source: 'ai' | 'manual';
  verification: VerificationStatus;
  description: string;
  locationZone: string;
}

export interface ImageQualityMetrics {
  width: number;
  height: number;
  brightness: number; // 0-100
  contrast: number; // 0-100
  sharpness: number; // 0-100
  status: 'Good' | 'Acceptable' | 'Low Light' | 'Blurry' | 'Overexposed';
  notes: string;
}

export interface InspectedImage {
  id: string;
  name: string;
  src: string; // data URL or /samples/... path
  sampleKey?: string;
  angleLabel: string;
  quality: ImageQualityMetrics;
  defects: DetectedDefect[];
  analyzedAt?: string;
  isCustomUpload?: boolean;
  analysisMethod?: 'preset-yolo-sim' | 'canvas-edge-scan';
}

export interface ChecklistCriterion {
  id: string;
  name: string;
  standardRef: string;
  threshold: string;
  mappedDefectTypes: DefectType[];
  maxAllowedSeverity: 'none' | 'low' | 'medium';
  description: string;
}

export interface ProductCategory {
  id: string;
  code: string;
  name: string;
  material: string;
  department: string;
  defaultSampleKey?: string;
  criteria: ChecklistCriterion[];
}

export interface ChecklistEvaluation {
  criterionId: string;
  criterionName: string;
  standardRef: string;
  threshold: string;
  aiStatus: CheckResult;
  aiReason: string;
  humanStatus: CheckResult;
  overridden: boolean;
  note?: string;
}

export interface IntegrityIssue {
  id: string;
  kind: 'missing_info' | 'contradiction' | 'quality_warning';
  severity: 'warning' | 'critical';
  title: string;
  detail: string;
  fieldTarget?: string;
  resolved?: boolean;
}

export interface SignatureBlock {
  signerName: string;
  signerCode: string;
  role: UserRole;
  timestamp: string;
  signatureDataUrl?: string; // drawn signature PNG
  typedSignature?: string;
  comment: string;
}

export interface InspectionRecord {
  id: string;
  reportNumber: string;
  createdAt: string;
  updatedAt: string;
  productId: string;
  batchNumber: string;
  categoryId: string;
  categoryName: string;
  inspectionType: InspectionType;
  shift: string;
  inspectorName: string;
  inspectorCode: string;
  status: InspectionStatus;
  images: InspectedImage[];
  checklist: ChecklistEvaluation[];
  workerObservations: string;
  recommendedDisposition: Disposition;
  finalDisposition?: Disposition;
  workerSignOff?: SignatureBlock;
  supervisorSignOff?: SignatureBlock;
  aiDurationMs: number;
  currentStep: number; // 1-10
  dataIntegrityDismissed?: boolean;
}

export interface SmartAlert {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  recordId?: string;
  actionView?: AppView;
  unread: boolean;
}
