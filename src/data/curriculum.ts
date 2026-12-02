import { LayerId } from '../utils/physics';

export type TabId = 'oil-water' | 'density-lab' | 'particles' | 'liquid-layers' | 'quiz';

export interface NavTab {
  id: TabId;
  label: string;
  shortLabel: string;
}

export const NAV_TABS: NavTab[] = [
  { id: 'oil-water', label: '1. Yağ və Su (3D)', shortLabel: '1. Yağ və Su' },
  { id: 'density-lab', label: '2. 3D Sıxlıq Labı', shortLabel: '2. Sıxlıq Labı' },
  { id: 'particles', label: '3. 3D Zərrəciklər', shortLabel: '3. Zərrəciklər' },
  { id: 'liquid-layers', label: '4. 3D Maye Layları', shortLabel: '4. Maye Layları' },
  { id: 'quiz', label: '5. Tapşırıq və Sınaq', shortLabel: '5. Tapşırıq' },
];

export type SampleId = 'copper' | 'aluminum' | 'gold' | 'glass';

export interface LabSample {
  id: SampleId;
  name: string;
  material: string;
  massGrams: number;
  v1Ml: number;
  v2Ml: number;
  volumeCm3: number;
  density: number;
  colorHex: string;
  threeColor: number;
  metalness: number;
  roughness: number;
}

export const LAB_SAMPLES: LabSample[] = [
  {
    id: 'copper',
    name: 'Mis mismar',
    material: 'Mis',
    massGrams: 17.92,
    v1Ml: 50,
    v2Ml: 52,
    volumeCm3: 2,
    density: 8.96,
    colorHex: '#C26D3A',
    threeColor: 0xc87533,
    metalness: 0.88,
    roughness: 0.24,
  },
  {
    id: 'aluminum',
    name: 'Alüminium mismar',
    material: 'Alüminium',
    massGrams: 5.4,
    v1Ml: 50,
    v2Ml: 52,
    volumeCm3: 2,
    density: 2.7,
    colorHex: '#94A3B8',
    threeColor: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.28,
  },
  {
    id: 'gold',
    name: 'Qızıl parça',
    material: 'Qızıl',
    massGrams: 38.6,
    v1Ml: 50,
    v2Ml: 52,
    volumeCm3: 2,
    density: 19.3,
    colorHex: '#EAB308',
    threeColor: 0xf5b82e,
    metalness: 0.94,
    roughness: 0.18,
  },
  {
    id: 'glass',
    name: 'Şüşə kürə',
    material: 'Şüşə',
    massGrams: 5.0,
    v1Ml: 50,
    v2Ml: 52,
    volumeCm3: 2,
    density: 2.5,
    colorHex: '#38BDF8',
    threeColor: 0x7dd3fc,
    metalness: 0.08,
    roughness: 0.12,
  },
];

export interface OilQuestionOption {
  id: 'A' | 'B' | 'C';
  text: string;
  preExperimentReaction: string;
  isCorrect: boolean;
}

export const OIL_QUESTION_OPTIONS: OilQuestionOption[] = [
  {
    id: 'A',
    text: 'A) Yağ sudan isti olduğu üçün',
    preExperimentReaction:
      'Maraqlı fərziyyədir! Otaq temperaturunda olan yağı stəkana töküb nə baş verdiyini yoxlayaq.',
    isCorrect: false,
  },
  {
    id: 'B',
    text: 'B) Yağın sıxlığı suyun sıxlığından az olduğu üçün',
    preExperimentReaction:
      'Əla təxmin! Gəl indi 3D təcrübəni işə salaq və bunu gözlərimizlə təsdiqləyək.',
    isCorrect: true,
  },
  {
    id: 'C',
    text: 'C) Suya qarışmadığı üçün',
    preExperimentReaction:
      'Qarışmamaq vacibdir, amma bəzi qarışmayan maddələr dibə çökür! Gəl təcrübəni işə salıb dəqiq səbəbini görək.',
    isCorrect: false,
  },
];

export interface QuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: { id: string; text: string }[];
  correctId: string;
  wrongHint: string;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    topic: 'Sıxlığın tərifi',
    question: 'Maddənin sıxlığı nəyə deyilir?',
    options: [
      { id: 'A', text: 'Cismin ümumi kütləsinə' },
      { id: 'B', text: 'Maddənin vahid həcmdəki kütləsinə' },
      { id: 'C', text: 'Cismin tutduğu həcmə' },
      { id: 'D', text: 'Maddənin temperaturuna' },
    ],
    correctId: 'B',
    wrongHint: '1 sm³ həcmə düşən kütləni yadına sal — sıxlıq kütləni vahid həcmə görə ifadə edir.',
    explanation: 'Sıxlıq — maddənin vahid həcmdəki (məsələn, 1 sm³-dəki) kütləsidir.',
  },
  {
    id: 2,
    topic: 'Sıxlıq düsturu',
    question: 'Maddənin sıxlığı hansı düsturla hesablanır?',
    options: [
      { id: 'A', text: 'ρ = m · V' },
      { id: 'B', text: 'ρ = V / m' },
      { id: 'C', text: 'ρ = m / V' },
      { id: 'D', text: 'ρ = m + V' },
    ],
    correctId: 'C',
    wrongHint: 'Sıxlığın vahidi q/sm³-dir: yəni kütlə (q) həcmə (sm³) bölünür.',
    explanation: 'Sıxlığı tapmaq üçün cismin kütləsini (m) onun həcminə (V) bölürük: ρ = m / V.',
  },
  {
    id: 3,
    topic: 'Kütlə və həcm müqayisəsi',
    question: 'Eyni 100 ml həcmə malik su və günəbaxan yağından hansının kütləsi daha çoxdur?',
    options: [
      { id: 'A', text: 'Suyun kütləsi daha çoxdur' },
      { id: 'B', text: 'Yağın kütləsi daha çoxdur' },
      { id: 'C', text: 'Kütlələri bərabərdir' },
      { id: 'D', text: 'Qabın formasından asılıdır' },
    ],
    correctId: 'A',
    wrongHint: '1-ci bölmədəki tərəzi təcrübəsini xatırla: 100 ml su ≈ 100 q, 100 ml yağ ≈ 92 q gəlmişdi.',
    explanation: 'Həcmləri eyni (100 ml) olsa da, suyun sıxlığı yağdan böyük olduğu üçün suyun kütləsi daha çoxdur.',
  },
  {
    id: 4,
    topic: 'Suyun sıxlığı',
    question: 'Təmiz suyun sıxlığı təxminən nə qədərdir?',
    options: [
      { id: 'A', text: '0,5 q/sm³' },
      { id: 'B', text: '1 q/sm³' },
      { id: 'C', text: '2,7 q/sm³' },
      { id: 'D', text: '8,96 q/sm³' },
    ],
    correctId: 'B',
    wrongHint: '100 sm³ (100 ml) suyun kütləsi 100 qramdır. 100 / 100 neçə edir?',
    explanation: 'Suyun 1 sm³-nin kütləsi 1 qramdır, ona görə də suyun sıxlığı 1 q/sm³-dir.',
  },
  {
    id: 5,
    topic: 'Misin sıxlığı',
    question: '1 sm³ misin kütləsi 8,96 qramdır. Misin sıxlığı nə qədərdir?',
    options: [
      { id: 'A', text: '2,7 q/sm³' },
      { id: 'B', text: '8,96 q/sm³' },
      { id: 'C', text: '17,92 q/sm³' },
      { id: 'D', text: '19,3 q/sm³' },
    ],
    correctId: 'B',
    wrongHint: 'Vahid həcm (1 sm³) içindəki kütlə elə maddənin sıxlığına bərabərdir.',
    explanation: '1 sm³ mis 8,96 qram olduğu üçün misin sıxlığı 8,96 q/sm³-dir.',
  },
  {
    id: 6,
    topic: 'Üzmə və batma',
    question: 'Qum və ağac yonqarı qarışığı suya əlavə edildikdə niyə ağac yonqarı üstdə qalır, qum isə dibə çökür?',
    options: [
      { id: 'A', text: 'Ağac yonqarının sıxlığı sudan az, qumun sıxlığı isə sudan böyükdür' },
      { id: 'B', text: 'Qum sarı rəngdə olduğu üçün' },
      { id: 'C', text: 'Ağac yonqarının sıxlığı qumdan böyükdür' },
      { id: 'D', text: 'Hər ikisinin sıxlığı suyun sıxlığına bərabərdir' },
    ],
    correctId: 'A',
    wrongHint: 'Sıxlığı sudan az olan cisimlər üzür, sudan çox olanlar isə dibə çökür.',
    explanation: 'Ağac yonqarının sıxlığı suyun sıxlığından kiçik olduğu üçün üzür, qumun sıxlığı böyük olduğu üçün dibə çökür.',
  },
  {
    id: 7,
    topic: 'Kütlə ölçən cihaz',
    question: 'Laboratoriyada kiçik cisimlərin kütləsini dəqiq ölçmək üçün hansı cihazdan istifadə olunur?',
    options: [
      { id: 'A', text: 'Ölçü silindri (menzurka)' },
      { id: 'B', text: 'Termometr' },
      { id: 'C', text: 'Elektron tərəzi' },
      { id: 'D', text: 'Xətkeş' },
    ],
    correctId: 'C',
    wrongHint: '2-ci bölmədə mismarların qramla kütləsini hansı cihazın LCD ekranında oxuduq?',
    explanation: 'Cismin kütləsini qramla ölçmək üçün elektron tərəzidən (və ya qollu tərəzidən) istifadə edilir.',
  },
  {
    id: 8,
    topic: 'Həcm ölçən cihaz',
    question: 'Qeyri-müntəzəm formalı mismarın həcmini suyun köməyi ilə hansı cihazla ölçürük?',
    options: [
      { id: 'A', text: 'Ölçü silindri (menzurka)' },
      { id: 'B', text: 'Saat' },
      { id: 'C', text: 'Tərəzi' },
      { id: 'D', text: 'Maqnit' },
    ],
    correctId: 'A',
    wrongHint: 'Su səviyyəsinin 50 ml-dən 52 ml-ə qalxmasını üzərində ml şkalası olan hansı qabda ölçdük?',
    explanation: 'Ölçü silindri (menzurka) vasitəsilə su səviyyəsinin artmasından (V = V₂ − V₁) cismin həcmini tapırıq.',
  },
  {
    id: 9,
    topic: 'Qazların sıxılması',
    question: 'Ucu qapalı şprisdəki havanı sıxmaq asan olduğu halda, suyu sıxmaq niyə demək olar mümkün olmur?',
    options: [
      { id: 'A', text: 'Suda zərrəciklər yoxdur' },
      { id: 'B', text: 'Havada zərrəciklər arasındakı məsafə böyükdür, suda isə zərrəciklər bir-birinə çox yaxındır' },
      { id: 'C', text: 'Hava mavi rəngdə olmadığı üçün' },
      { id: 'D', text: 'Şpris su ilə işləmir' },
    ],
    correctId: 'B',
    wrongHint: '3-cü bölmədəki 3D zərrəcik modelini və iki şpris təcrübəsini xatırla.',
    explanation: 'Qazlarda zərrəciklər arasında boşluq çox böyük olduğu üçün onları sıxmaq asandır; mayelərdə zərrəciklər sıx yerləşir.',
  },
  {
    id: 10,
    topic: 'Dənizdə neft ləkəsi',
    question: 'Dənizə tökülən neft niyə suyun səthində yayılaraq su canlıları üçün təhlükə yaradır?',
    options: [
      { id: 'A', text: 'Neft suda həll olur və suyu şirinləşdirir' },
      { id: 'B', text: 'Neftin sıxlığı sudan azdır, səthdə təbəqə yaradaraq işığın və oksigenin suya keçməsinə mane olur' },
      { id: 'C', text: 'Neft dənizin dibinə çökür' },
      { id: 'D', text: 'Neft balıqlar üçün qida mənbəyidir' },
    ],
    correctId: 'B',
    wrongHint: '4-cü bölmədəki dəniz kəsiyi təcrübəsini yadına sal: neft üst qatda qalanda nə baş verirdi?',
    explanation: 'Neft suda həll olmur və sıxlığı sudan az olduğu üçün səthdə nazik pərdə yaradır, bu da günəş işığının və oksigenin suya keçməsini əngəlləyir.',
  },
  {
    id: 11,
    topic: 'Miqdardan asılı olmama',
    question: '1 sm³ mis kubun sıxlığı 8,96 q/sm³-dir. 5 sm³ mis götürsək, misin sıxlığı necə dəyişər?',
    options: [
      { id: 'A', text: '5 dəfə artar' },
      { id: 'B', text: '5 dəfə azalar' },
      { id: 'C', text: 'Dəyişməz, yenə 8,96 q/sm³ qalar' },
      { id: 'D', text: 'Sıfır olar' },
    ],
    correctId: 'C',
    wrongHint: 'Həcm 5 dəfə artanda kütlə də 5 dəfə artır. Kütləni həcmə böləndə nisbət dəyişirmi?',
    explanation: 'Sıxlıq maddənin növündən asılı olan fiziki xassədir; miqdar artdıqca kütlə və həcm eyni nisbətdə artdığı üçün sıxlıq sabit qalır.',
  },
];

export type ParticleState = 'solid' | 'liquid' | 'gas';
export type BeakerChoice = 'none' | 'water' | 'oil';
export type SamplePlacement = 'table' | 'scale' | 'cylinder';

export interface SampleMeasurement {
  massMeasured: boolean;
  volumeMeasured: boolean;
}

export interface ProblemProgress {
  solved: boolean;
  usedHint: boolean;
  points: number;
}

export interface LabAppState {
  // Section 1: Oil & Water
  oilGuess: 'A' | 'B' | 'C' | null;
  oilPoured: boolean;
  scaleBeaker: BeakerChoice;
  measuredWaterBeaker: boolean;
  measuredOilBeaker: boolean;

  // Section 2: 3D Density Lab
  activeSampleId: SampleId | null;
  activePlacement: SamplePlacement;
  measurements: Record<SampleId, SampleMeasurement>;
  balanceCompared: boolean;
  cubeMaterial: 'copper' | 'aluminum';
  cubeCount: number;

  // Section 3: 3D Particles
  particleMode: ParticleState;
  airCompression: number; // 0 to 100
  waterCompression: number; // 0 to 100
  sandWoodMixed: boolean;

  // Section 4: 3D Liquid Layers
  layerOrder: LayerId[]; // top to bottom
  selectedInequality: string | null;
  layerChecked: boolean;
  oilSpillPercent: number; // 15 to 95
  oilSpillAnswer: string | null;

  // Section 5: Tasks & Quiz
  quizSubTab: 'problems' | 'test';
  problemInputs: {
    p1: string;
    p2: string;
    p3Vol: string;
    p3Mass: string;
    p4WaterDensity: string;
    p4IceMass: string;
    p4SilverVol: string;
  };
  problemProgress: {
    p1: ProblemProgress;
    p2: ProblemProgress;
    p3: ProblemProgress;
    p4: ProblemProgress;
  };
  problemFeedback: {
    p1: string | null;
    p2: string | null;
    p3: string | null;
    p4: string | null;
  };
  quizIndex: number;
  quizAnswers: Record<number, { selectedId: string; isCorrect: boolean; attempts: number }>;
  quizStreak: number;
  quizBestStreak: number;
}

export function createInitialLabState(): LabAppState {
  return {
    oilGuess: null,
    oilPoured: false,
    scaleBeaker: 'none',
    measuredWaterBeaker: false,
    measuredOilBeaker: false,

    activeSampleId: null,
    activePlacement: 'table',
    measurements: {
      copper: { massMeasured: false, volumeMeasured: false },
      aluminum: { massMeasured: false, volumeMeasured: false },
      gold: { massMeasured: false, volumeMeasured: false },
      glass: { massMeasured: false, volumeMeasured: false },
    },
    balanceCompared: false,
    cubeMaterial: 'copper',
    cubeCount: 1,

    particleMode: 'solid',
    airCompression: 10,
    waterCompression: 0,
    sandWoodMixed: false,

    layerOrder: ['A', 'B', 'C'],
    selectedInequality: null,
    layerChecked: false,
    oilSpillPercent: 35,
    oilSpillAnswer: null,

    quizSubTab: 'problems',
    problemInputs: {
      p1: '',
      p2: '',
      p3Vol: '',
      p3Mass: '',
      p4WaterDensity: '',
      p4IceMass: '',
      p4SilverVol: '',
    },
    problemProgress: {
      p1: { solved: false, usedHint: false, points: 0 },
      p2: { solved: false, usedHint: false, points: 0 },
      p3: { solved: false, usedHint: false, points: 0 },
      p4: { solved: false, usedHint: false, points: 0 },
    },
    problemFeedback: {
      p1: null,
      p2: null,
      p3: null,
      p4: null,
    },
    quizIndex: 0,
    quizAnswers: {},
    quizStreak: 0,
    quizBestStreak: 0,
  };
}
