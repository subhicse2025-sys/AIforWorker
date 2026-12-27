import {
  DetectedDefect,
  DefectType,
  InspectionRecord,
  ProductCategory,
  Severity,
  UserProfile,
} from '../types';

export const TEAM_MEMBERS = [
  'Worker 1',
  'Worker 2',
  'Worker 3',
  'Worker 4',
  'Worker 5',
];

export const DEMO_USERS: Record<'worker' | 'supervisor', UserProfile> = {
  worker: {
    id: 'usr-w-104',
    name: 'Worker 1',
    role: 'worker',
    title: 'Line Quality Inspector',
    employeeCode: 'INS-104',
    shift: 'Shift A (06:00 – 14:00)',
    avatarInitials: 'W1',
  },
  supervisor: {
    id: 'usr-s-012',
    name: 'Supervisor 1',
    role: 'supervisor',
    title: 'QA Shift Supervisor',
    employeeCode: 'SUP-012',
    shift: 'Shift A (06:00 – 14:00)',
    avatarInitials: 'S1',
  },
};

export const DEFECT_META: Record<
  DefectType,
  { label: string; color: string; bg: string; text: string; border: string }
> = {
  scratch: {
    label: 'Scratch',
    color: '#f59e0b',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-300',
  },
  crack: {
    label: 'Crack',
    color: '#ef4444',
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-300',
  },
  dent: {
    label: 'Dent',
    color: '#f97316',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-300',
  },
  corrosion: {
    label: 'Corrosion / Pitting',
    color: '#a855f7',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-300',
  },
  edge_chip: {
    label: 'Edge Chip',
    color: '#ec4899',
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-300',
  },
  surface_damage: {
    label: 'Surface Anomaly',
    color: '#06b6d4',
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-300',
  },
};

export const SEVERITY_META: Record<
  Severity,
  { label: string; rank: number; badge: string }
> = {
  low: {
    label: 'Low',
    rank: 1,
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  medium: {
    label: 'Medium',
    rank: 2,
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  high: {
    label: 'High',
    rank: 3,
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  critical: {
    label: 'Critical',
    rank: 4,
    badge: 'bg-red-50 text-red-700 border-red-200',
  },
};

export const INITIAL_PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: 'cat-mp400',
    code: 'MP-400',
    name: 'Machined Aluminum Plate',
    material: '6061-T6 Brushed Aluminum',
    department: 'CNC Machining Line 2',
    defaultSampleKey: 'aluminum-plate',
    criteria: [
      {
        id: 'c-surf-scratch',
        name: 'Surface Scratch Tolerance',
        standardRef: 'ISO-8785 / QMS-101',
        threshold: 'No scratches > 10 mm or medium+ severity',
        mappedDefectTypes: ['scratch'],
        maxAllowedSeverity: 'low',
        description: 'Inspect primary load-bearing and mating faces for linear tool or handling scratches.',
      },
      {
        id: 'c-struct-crack',
        name: 'Structural Integrity (No Cracks)',
        standardRef: 'ASTM-E1417 / QMS-102',
        threshold: 'Zero cracks permitted',
        mappedDefectTypes: ['crack'],
        maxAllowedSeverity: 'none',
        description: 'Verify zero hairline, fatigue, or machining stress cracks anywhere on component.',
      },
      {
        id: 'c-edge-dent',
        name: 'Edge & Rim Impact Check',
        standardRef: 'QMS-104',
        threshold: 'Zero edge chips or dents impacting flatness',
        mappedDefectTypes: ['dent', 'edge_chip'],
        maxAllowedSeverity: 'low',
        description: 'Edges and chamfers around mounting holes must be free from deformation or dings.',
      },
      {
        id: 'c-corrosion',
        name: 'Oxidation & Surface Finish',
        standardRef: 'QMS-108',
        threshold: 'Uniform brushed finish, no pitting',
        mappedDefectTypes: ['corrosion', 'surface_damage'],
        maxAllowedSeverity: 'low',
        description: 'Confirm uniform sheen without oxidation spots, stains, or foreign residue.',
      },
    ],
  },
  {
    id: 'cat-hf220',
    code: 'HF-220',
    name: 'Cast Steel Housing Flange',
    material: 'AISI 4140 Alloy Steel',
    department: 'Heavy Casting & Bore Line',
    defaultSampleKey: 'steel-flange',
    criteria: [
      {
        id: 'c-flange-crack',
        name: 'Bolt-Hole Crack Inspection',
        standardRef: 'ASME-B16.5 / QMS-201',
        threshold: 'Zero radial or perimeter cracks',
        mappedDefectTypes: ['crack'],
        maxAllowedSeverity: 'none',
        description: 'Critical pressure-bearing flange must show zero cracks radiating from bolt holes.',
      },
      {
        id: 'c-flange-corr',
        name: 'Corrosion & Pitting Limit',
        standardRef: 'ISO-9227 / QMS-204',
        threshold: 'No active rust or pitting on sealing face',
        mappedDefectTypes: ['corrosion', 'surface_damage'],
        maxAllowedSeverity: 'low',
        description: 'Check sealing ring groove and outer flange face for corrosion deposits.',
      },
      {
        id: 'c-flange-dent',
        name: 'Machined Face Deformation',
        standardRef: 'QMS-206',
        threshold: 'Zero dents or gouges > 0.2 mm',
        mappedDefectTypes: ['dent', 'edge_chip'],
        maxAllowedSeverity: 'low',
        description: 'Confirm flat gasket seat with no impact dents or chipped rims.',
      },
      {
        id: 'c-flange-scratch',
        name: 'Finish & Scratch Check',
        standardRef: 'QMS-209',
        threshold: 'No deep radial scratches across seal path',
        mappedDefectTypes: ['scratch'],
        maxAllowedSeverity: 'medium',
        description: 'Radial scratches across sealing path risk pressure leakage.',
      },
    ],
  },
  {
    id: 'cat-ce110',
    code: 'CE-110',
    name: 'Anodized Control Enclosure Lid',
    material: 'Anodized 5052 Aluminum',
    department: 'Assembly & Finishing Bay 4',
    defaultSampleKey: 'enclosure-clean',
    criteria: [
      {
        id: 'c-enc-finish',
        name: 'Cosmetic Anodized Uniformity',
        standardRef: 'MIL-A-8625 / QMS-301',
        threshold: 'Defect-free matte finish across entire face',
        mappedDefectTypes: ['scratch', 'surface_damage', 'corrosion'],
        maxAllowedSeverity: 'none',
        description: 'Customer-facing enclosure must be free of scuffs, scratches, or discoloration.',
      },
      {
        id: 'c-enc-crack',
        name: 'Corner & Countersink Integrity',
        standardRef: 'QMS-302',
        threshold: 'Zero cracks around screw holes',
        mappedDefectTypes: ['crack'],
        maxAllowedSeverity: 'none',
        description: 'Verify countersunk mounting holes have crisp bevels with no fractures.',
      },
      {
        id: 'c-enc-dent',
        name: 'Chamfer & Edge Flatness',
        standardRef: 'QMS-305',
        threshold: 'Zero dents or edge chips',
        mappedDefectTypes: ['dent', 'edge_chip'],
        maxAllowedSeverity: 'none',
        description: 'All four chamfered edges must seat flush against gasket housing.',
      },
    ],
  },
  {
    id: 'cat-br305',
    code: 'BR-305',
    name: 'Automotive Brake Rotor Disc',
    material: 'High-Carbon Grey Iron G3000',
    department: 'Precision Rotor Cell 1',
    defaultSampleKey: 'brake-rotor',
    criteria: [
      {
        id: 'c-br-crack',
        name: 'Thermal / Stress Crack Check',
        standardRef: 'SAE-J431 / QMS-401',
        threshold: 'Zero cracks near drilled holes or slots',
        mappedDefectTypes: ['crack'],
        maxAllowedSeverity: 'none',
        description: 'Safety-critical rotor must have zero cracking around cross-drilled cooling ports.',
      },
      {
        id: 'c-br-chip',
        name: 'Outer Rim & Vane Integrity',
        standardRef: 'QMS-403',
        threshold: 'Zero rim chips or casting voids',
        mappedDefectTypes: ['edge_chip', 'dent'],
        maxAllowedSeverity: 'none',
        description: 'Edge chips cause rotor imbalance and vibration under braking load.',
      },
      {
        id: 'c-br-scratch',
        name: 'Braking Track Surface Finish',
        standardRef: 'QMS-405',
        threshold: 'No deep radial gouges or cross-scuffs',
        mappedDefectTypes: ['scratch', 'surface_damage'],
        maxAllowedSeverity: 'low',
        description: 'Friction surface must exhibit consistent concentric machining marks.',
      },
      {
        id: 'c-br-corr',
        name: 'Anti-Corrosion Coating Check',
        standardRef: 'QMS-407',
        threshold: 'Zero heavy rust or pitting',
        mappedDefectTypes: ['corrosion'],
        maxAllowedSeverity: 'low',
        description: 'Ensure hub hat and non-friction surfaces are corrosion free.',
      },
    ],
  },
];

export interface SampleAsset {
  key: string;
  label: string;
  subtitle: string;
  src: string;
  categoryId: string;
  angleLabel: string;
  expectedOutcome: 'Fail — 2 Defects' | 'Critical Fail' | 'Pass — Clean' | 'Fail — 3 Defects';
  productIdHint: string;
  batchHint: string;
  defects: Omit<DetectedDefect, 'id' | 'verification'>[];
}

export const SAMPLE_ASSETS: SampleAsset[] = [
  {
    key: 'aluminum-plate',
    label: 'Machined Aluminum Plate',
    subtitle: 'Deep diagonal scratch + lower-left edge dent',
    src: '/samples/aluminum-plate-defects.jpg',
    categoryId: 'cat-mp400',
    angleLabel: 'Top Face — Overhead Cam',
    expectedOutcome: 'Fail — 2 Defects',
    productIdHint: 'MP400-2026-0842',
    batchHint: 'BATCH-AL-2612A',
    defects: [
      {
        type: 'scratch',
        label: 'Deep Diagonal Scratch',
        severity: 'high',
        confidence: 96.4,
        bbox: { x: 59.5, y: 26.2, w: 19.0, h: 25.8 },
        source: 'ai',
        description:
          'Deep linear tool/handling scratch (~42 mm) cutting diagonally across upper-right brushed face.',
        locationZone: 'Upper-Right Quadrant',
      },
      {
        type: 'dent',
        label: 'Edge Impact Dent',
        severity: 'high',
        confidence: 92.8,
        bbox: { x: 26.5, y: 70.0, w: 10.5, h: 11.2 },
        source: 'ai',
        description:
          'Localized impact indentation distorting the lower-left beveled chamfer edge.',
        locationZone: 'Lower-Left Edge',
      },
    ],
  },
  {
    key: 'steel-flange',
    label: 'Cast Steel Housing Flange',
    subtitle: 'Critical bolt-hole hairline crack + surface pitting',
    src: '/samples/steel-flange-crack.jpg',
    categoryId: 'cat-hf220',
    angleLabel: 'Sealing Face — Top View',
    expectedOutcome: 'Critical Fail',
    productIdHint: 'HF220-2026-1193',
    batchHint: 'BATCH-ST-2612C',
    defects: [
      {
        type: 'crack',
        label: 'Radial Hairline Crack',
        severity: 'critical',
        confidence: 98.1,
        bbox: { x: 24.5, y: 18.0, w: 13.5, h: 18.5 },
        source: 'ai',
        description:
          'Through-wall radial crack initiating at outer rim, traversing upper-left bolt hole toward central bore.',
        locationZone: 'Upper-Left Bolt Hole (10:30)',
      },
      {
        type: 'corrosion',
        label: 'Surface Corrosion / Pitting',
        severity: 'medium',
        confidence: 88.6,
        bbox: { x: 61.5, y: 61.5, w: 18.5, h: 26.5 },
        source: 'ai',
        description:
          'Clustered oxidation and light rust pitting adjacent to lower-right bolt circle.',
        locationZone: 'Lower-Right Quadrant (4:30)',
      },
    ],
  },
  {
    key: 'enclosure-clean',
    label: 'Anodized Control Enclosure Lid',
    subtitle: 'Flawless unit — demonstrates clean Pass workflow',
    src: '/samples/enclosure-clean.jpg',
    categoryId: 'cat-ce110',
    angleLabel: 'Front Cosmetic Face',
    expectedOutcome: 'Pass — Clean',
    productIdHint: 'CE110-2026-0518',
    batchHint: 'BATCH-AN-2612B',
    defects: [],
  },
  {
    key: 'brake-rotor',
    label: 'Automotive Brake Rotor Disc',
    subtitle: 'Rim chip + two radial braking-track gouges',
    src: '/samples/brake-rotor-damage.jpg',
    categoryId: 'cat-br305',
    angleLabel: 'Braking Track — Face A',
    expectedOutcome: 'Fail — 3 Defects',
    productIdHint: 'BR305-2026-0309',
    batchHint: 'BATCH-BR-2612D',
    defects: [
      {
        type: 'edge_chip',
        label: 'Outer Rim Chip',
        severity: 'critical',
        confidence: 95.2,
        bbox: { x: 57.2, y: 6.5, w: 7.0, h: 6.8 },
        source: 'ai',
        description:
          'Material chip missing along outer perimeter edge near 12:30 position; imbalance hazard.',
        locationZone: 'Top Outer Rim (12:30)',
      },
      {
        type: 'scratch',
        label: 'Upper Track Radial Scuff',
        severity: 'medium',
        confidence: 90.4,
        bbox: { x: 69.5, y: 34.8, w: 11.2, h: 10.6 },
        source: 'ai',
        description:
          'Diagonal surface scuff crossing right cooling slot and adjacent drilled hole.',
        locationZone: 'Right Braking Track (2:00)',
      },
      {
        type: 'scratch',
        label: 'Deep Braking-Face Gouge',
        severity: 'high',
        confidence: 94.7,
        bbox: { x: 57.0, y: 46.2, w: 26.2, h: 11.0 },
        source: 'ai',
        description:
          'Prominent linear gouge extending from central hub edge outward to perimeter rim.',
        locationZone: 'Right Hub to Rim (3:00)',
      },
    ],
  },
];

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export function formatReportNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const seq = String(Math.floor(100 + Math.random() * 899));
  return `FQI-${yy}${mm}${dd}-${seq}`;
}

export function buildSampleDefects(sampleKey: string): DetectedDefect[] {
  const sample = SAMPLE_ASSETS.find((s) => s.key === sampleKey);
  if (!sample) return [];
  return sample.defects.map((d, idx) => ({
    ...d,
    id: `DEF-${sampleKey.slice(0, 2).toUpperCase()}-${idx + 1}`,
    verification: 'pending',
  }));
}

export const SEEDED_HISTORY: InspectionRecord[] = [
  {
    id: 'rec-seed-001',
    reportNumber: 'FQI-261227-104',
    createdAt: new Date(Date.now() - 1000 * 60 * 145).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    productId: 'CE110-2026-0501',
    batchNumber: 'BATCH-AN-2612B',
    categoryId: 'cat-ce110',
    categoryName: 'Anodized Control Enclosure Lid',
    inspectionType: 'Final Outgoing QA',
    shift: 'Shift A (06:00 – 14:00)',
    inspectorName: 'Worker 1',
    inspectorCode: 'INS-104',
    status: 'completed',
    images: [
      {
        id: 'img-seed-1',
        name: 'enclosure-clean.jpg',
        src: '/samples/enclosure-clean.jpg',
        sampleKey: 'enclosure-clean',
        angleLabel: 'Front Cosmetic Face',
        analyzedAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
        analysisMethod: 'preset-yolo-sim',
        quality: {
          width: 1200,
          height: 900,
          brightness: 54,
          contrast: 68,
          sharpness: 88,
          status: 'Good',
          notes: 'Even LED illumination and crisp focus across all chamfers.',
        },
        defects: [],
      },
    ],
    checklist: [
      {
        criterionId: 'c-enc-finish',
        criterionName: 'Cosmetic Anodized Uniformity',
        standardRef: 'MIL-A-8625 / QMS-301',
        threshold: 'Defect-free matte finish across entire face',
        aiStatus: 'pass',
        aiReason: 'No surface defects detected (0 anomalies).',
        humanStatus: 'pass',
        overridden: false,
      },
      {
        criterionId: 'c-enc-crack',
        criterionName: 'Corner & Countersink Integrity',
        standardRef: 'QMS-302',
        threshold: 'Zero cracks around screw holes',
        aiStatus: 'pass',
        aiReason: 'All four countersunk holes verified intact.',
        humanStatus: 'pass',
        overridden: false,
      },
      {
        criterionId: 'c-enc-dent',
        criterionName: 'Chamfer & Edge Flatness',
        standardRef: 'QMS-305',
        threshold: 'Zero dents or edge chips',
        aiStatus: 'pass',
        aiReason: 'Edges uniform and free from deformation.',
        humanStatus: 'pass',
        overridden: false,
      },
    ],
    workerObservations:
      'Visual confirmation complete. Anodized matte finish is uniform with zero surface marks or edge damage. Ready for packing.',
    recommendedDisposition: 'approved',
    finalDisposition: 'approved',
    workerSignOff: {
      signerName: 'Worker 1',
      signerCode: 'INS-104',
      role: 'worker',
      timestamp: new Date(Date.now() - 1000 * 60 * 128).toISOString(),
      typedSignature: 'Worker 1',
      comment: 'Verified clean surface on all four corners.',
    },
    supervisorSignOff: {
      signerName: 'Supervisor 1',
      signerCode: 'SUP-012',
      role: 'supervisor',
      timestamp: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
      typedSignature: 'Supervisor 1',
      comment: 'Approved for outgoing dispatch.',
    },
    aiDurationMs: 1420,
    currentStep: 10,
  },
  {
    id: 'rec-seed-002',
    reportNumber: 'FQI-261227-108',
    createdAt: new Date(Date.now() - 1000 * 60 * 62).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
    productId: 'HF220-2026-1193',
    batchNumber: 'BATCH-ST-2612C',
    categoryId: 'cat-hf220',
    categoryName: 'Cast Steel Housing Flange',
    inspectionType: 'In-Process Check',
    shift: 'Shift A (06:00 – 14:00)',
    inspectorName: 'Worker 2',
    inspectorCode: 'INS-109',
    status: 'worker_reviewed',
    images: [
      {
        id: 'img-seed-2',
        name: 'steel-flange-crack.jpg',
        src: '/samples/steel-flange-crack.jpg',
        sampleKey: 'steel-flange',
        angleLabel: 'Sealing Face — Top View',
        analyzedAt: new Date(Date.now() - 1000 * 60 * 58).toISOString(),
        analysisMethod: 'preset-yolo-sim',
        quality: {
          width: 1200,
          height: 900,
          brightness: 62,
          contrast: 74,
          sharpness: 91,
          status: 'Good',
          notes: 'High clarity capture suitable for hairline crack detection.',
        },
        defects: [
          {
            id: 'DEF-ST-1',
            type: 'crack',
            label: 'Radial Hairline Crack',
            severity: 'critical',
            confidence: 98.1,
            bbox: { x: 24.5, y: 18.0, w: 13.5, h: 18.5 },
            source: 'ai',
            verification: 'confirmed',
            description:
              'Through-wall radial crack initiating at outer rim, traversing upper-left bolt hole toward central bore.',
            locationZone: 'Upper-Left Bolt Hole (10:30)',
          },
          {
            id: 'DEF-ST-2',
            type: 'corrosion',
            label: 'Surface Corrosion / Pitting',
            severity: 'medium',
            confidence: 88.6,
            bbox: { x: 61.5, y: 61.5, w: 18.5, h: 26.5 },
            source: 'ai',
            verification: 'confirmed',
            description:
              'Clustered oxidation and light rust pitting adjacent to lower-right bolt circle.',
            locationZone: 'Lower-Right Quadrant (4:30)',
          },
        ],
      },
    ],
    checklist: [
      {
        criterionId: 'c-flange-crack',
        criterionName: 'Bolt-Hole Crack Inspection',
        standardRef: 'ASME-B16.5 / QMS-201',
        threshold: 'Zero radial or perimeter cracks',
        aiStatus: 'fail',
        aiReason: '1 critical crack detected at Upper-Left Bolt Hole (10:30).',
        humanStatus: 'fail',
        overridden: false,
      },
      {
        criterionId: 'c-flange-corr',
        criterionName: 'Corrosion & Pitting Limit',
        standardRef: 'ISO-9227 / QMS-204',
        threshold: 'No active rust or pitting on sealing face',
        aiStatus: 'fail',
        aiReason: '1 medium corrosion cluster near Lower-Right Quadrant.',
        humanStatus: 'fail',
        overridden: false,
      },
      {
        criterionId: 'c-flange-dent',
        criterionName: 'Machined Face Deformation',
        standardRef: 'QMS-206',
        threshold: 'Zero dents or gouges > 0.2 mm',
        aiStatus: 'pass',
        aiReason: 'No dents or edge chips detected.',
        humanStatus: 'pass',
        overridden: false,
      },
      {
        criterionId: 'c-flange-scratch',
        criterionName: 'Finish & Scratch Check',
        standardRef: 'QMS-209',
        threshold: 'No deep radial scratches across seal path',
        aiStatus: 'pass',
        aiReason: 'Surface scratch tolerance met.',
        humanStatus: 'pass',
        overridden: false,
      },
    ],
    workerObservations:
      'Confirmed critical radial crack extending through bolt hole at 10:30 position. Unit physically tagged RED and moved to quarantine cage awaiting supervisor sign-off.',
    recommendedDisposition: 'rejected',
    workerSignOff: {
      signerName: 'Worker 2',
      signerCode: 'INS-109',
      role: 'worker',
      timestamp: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
      typedSignature: 'Worker 2',
      comment: 'Escalating critical structural defect for immediate batch hold.',
    },
    aiDurationMs: 1680,
    currentStep: 9,
  },
  {
    id: 'rec-seed-003',
    reportNumber: 'FQI-261227-112',
    createdAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
    productId: 'BR305-2026-0309',
    batchNumber: 'BATCH-BR-2612D',
    categoryId: 'cat-br305',
    categoryName: 'Automotive Brake Rotor Disc',
    inspectionType: 'Final Outgoing QA',
    shift: 'Shift A (06:00 – 14:00)',
    inspectorName: 'Worker 3',
    inspectorCode: 'INS-112',
    status: 'analyzed',
    images: [
      {
        id: 'img-seed-3',
        name: 'brake-rotor-damage.jpg',
        src: '/samples/brake-rotor-damage.jpg',
        sampleKey: 'brake-rotor',
        angleLabel: 'Braking Track — Face A',
        analyzedAt: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
        analysisMethod: 'preset-yolo-sim',
        quality: {
          width: 1200,
          height: 900,
          brightness: 56,
          contrast: 71,
          sharpness: 86,
          status: 'Good',
          notes: 'Sharp overhead view; outer rim and braking tracks clearly resolved.',
        },
        defects: buildSampleDefects('brake-rotor'),
      },
    ],
    checklist: [
      {
        criterionId: 'c-br-crack',
        criterionName: 'Thermal / Stress Crack Check',
        standardRef: 'SAE-J431 / QMS-401',
        threshold: 'Zero cracks near drilled holes or slots',
        aiStatus: 'pass',
        aiReason: 'No cracks detected.',
        humanStatus: 'pass',
        overridden: false,
      },
      {
        criterionId: 'c-br-chip',
        criterionName: 'Outer Rim & Vane Integrity',
        standardRef: 'QMS-403',
        threshold: 'Zero rim chips or casting voids',
        aiStatus: 'fail',
        aiReason: '1 critical edge chip detected at Top Outer Rim (12:30).',
        humanStatus: 'fail',
        overridden: false,
      },
      {
        criterionId: 'c-br-scratch',
        criterionName: 'Braking Track Surface Finish',
        standardRef: 'QMS-405',
        threshold: 'No deep radial gouges or cross-scuffs',
        aiStatus: 'fail',
        aiReason: '2 radial scratches detected on right braking track.',
        humanStatus: 'fail',
        overridden: false,
      },
      {
        criterionId: 'c-br-corr',
        criterionName: 'Anti-Corrosion Coating Check',
        standardRef: 'QMS-407',
        threshold: 'Zero heavy rust or pitting',
        aiStatus: 'pass',
        aiReason: 'No corrosion detected.',
        humanStatus: 'pass',
        overridden: false,
      },
    ],
    workerObservations: 'Part looks good, no major defect visible on quick glance.',
    recommendedDisposition: 'approved',
    aiDurationMs: 1840,
    currentStep: 7,
  },
];
