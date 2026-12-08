import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  WorkspaceData,
  PetProfile,
  HealthRecord,
  MedicationSchedule,
  CareTask,
  VetPrepNote,
  SavedPlace,
  ConsultRequest,
  CaregiverAccess,
} from './src/types.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'petcare-store.json');

function getAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createSeedData(): WorkspaceData {
  return {
    pets: [
      {
        id: 'pet-milo',
        name: 'Milo',
        species: 'Dog',
        breed: 'Golden Retriever',
        birthDate: '2022-05-14',
        ageLabel: '4 yrs 6 mos',
        sexStatus: 'Male · Neutered',
        colorMarkings: 'Light golden coat, small freckle on lower lip',
        weightKg: 31.4,
        targetWeightRange: '30.0 – 32.5 kg',
        microchipId: '985-112004892114',
        primaryVet: 'Cedar Creek Veterinary Care',
        vetDoctor: 'Dr. Elena Rostova, DVM',
        vetPhone: '(415) 555-0148',
        emergencyClinic: 'SF Veterinary Specialists (24h) · (415) 555-0199',
        insurancePolicy: 'Trupanion #TP-884120 ($250 deductible)',
        allergies: ['Chicken protein', 'Seasonal ragweed pollen'],
        dietNotes: 'Salmon & brown rice kibble (340g split morning/evening), omega-3 drizzle with dinner.',
        behaviorNotes: 'Calm on leash; loves towel-drying paws after rain; sensitive if ears are touched abruptly.',
        avatarUrl: '/src/assets/images/pet_golden_retriever_1796227930629.jpg',
        caregivers: [
          {
            id: 'cg-1',
            name: 'Gungun Kasera',
            role: 'Primary Owner',
            email: 'gungunkasera27@gmail.com',
            permissions: {
              viewRecords: true,
              logDoses: true,
              editPlan: true,
              bookConsults: true,
            },
          },
          {
            id: 'cg-2',
            name: 'Daniel Park',
            role: 'Co-Caregiver',
            email: 'daniel.park@example.com',
            permissions: {
              viewRecords: true,
              logDoses: true,
              editPlan: true,
              bookConsults: false,
            },
          },
          {
            id: 'cg-3',
            name: 'Maya Lin',
            role: 'Pet Sitter',
            email: 'maya.sitter@example.com',
            permissions: {
              viewRecords: false,
              logDoses: true,
              editPlan: false,
              bookConsults: false,
            },
          },
        ],
      },
      {
        id: 'pet-cleo',
        name: 'Cleo',
        species: 'Cat',
        breed: 'Domestic Shorthair Tabby',
        birthDate: '2019-09-03',
        ageLabel: '7 yrs 3 mos',
        sexStatus: 'Female · Spayed',
        colorMarkings: 'Brown mackerel tabby with cream chin',
        weightKg: 4.3,
        targetWeightRange: '4.1 – 4.6 kg',
        microchipId: '985-141009382741',
        primaryVet: 'Feline Wellness & Internal Clinic',
        vetDoctor: 'Dr. Marcus Chen, DVM',
        vetPhone: '(415) 555-0192',
        emergencyClinic: 'SF Veterinary Specialists (24h) · (415) 555-0199',
        insurancePolicy: 'Healthy Paws #HP-551920',
        allergies: ['No known medication allergies'],
        dietNotes: 'Early renal support wet food (2 pouches daily) + filtered fountain water.',
        behaviorNotes: 'Indoor only; prefers quiet carrier with fleece blanket; accepts ear gel calmly during treats.',
        avatarUrl: '/src/assets/images/pet_tabby_cat_1796227931014.jpg',
        caregivers: [
          {
            id: 'cg-4',
            name: 'Gungun Kasera',
            role: 'Primary Owner',
            email: 'gungunkasera27@gmail.com',
            permissions: {
              viewRecords: true,
              logDoses: true,
              editPlan: true,
              bookConsults: true,
            },
          },
          {
            id: 'cg-5',
            name: 'Maya Lin',
            role: 'Pet Sitter',
            email: 'maya.sitter@example.com',
            permissions: {
              viewRecords: false,
              logDoses: true,
              editPlan: false,
              bookConsults: false,
            },
          },
        ],
      },
      {
        id: 'pet-bramble',
        name: 'Bramble',
        species: 'Dog',
        breed: 'Terrier Mix',
        birthDate: '2024-03-19',
        ageLabel: '2 yrs 8 mos',
        sexStatus: 'Male · Neutered',
        colorMarkings: 'Wheaten & charcoal terrier coat, cropped tail',
        weightKg: 11.8,
        targetWeightRange: '11.2 – 12.2 kg',
        microchipId: '985-112008441209',
        primaryVet: 'Cedar Creek Veterinary Care',
        vetDoctor: 'Dr. Elena Rostova, DVM',
        vetPhone: '(415) 555-0148',
        emergencyClinic: 'SF Veterinary Specialists (24h) · (415) 555-0199',
        insurancePolicy: 'Lemonade Pet #LP-330418',
        allergies: ['Beef treats (mild GI sensitivity)'],
        dietNotes: 'Small-bite turkey formula (160g/day) + dental chew after evening walk.',
        behaviorNotes: 'High-energy sniffer on trails; settles quickly after 30-min walk; friendly with calm dogs.',
        avatarUrl: '/src/assets/images/pet_terrier_mix_1796227930959.jpg',
        caregivers: [
          {
            id: 'cg-6',
            name: 'Gungun Kasera',
            role: 'Primary Owner',
            email: 'gungunkasera27@gmail.com',
            permissions: {
              viewRecords: true,
              logDoses: true,
              editPlan: true,
              bookConsults: true,
            },
          },
        ],
      },
    ],
    records: [
      {
        id: 'rec-1',
        petId: 'pet-milo',
        category: 'visit',
        title: 'Autumn Dermatology & Wellness Follow-up',
        date: '2026-11-12',
        provider: 'Dr. Elena Rostova · Cedar Creek Veterinary Care',
        summary: 'Coat and paw pads calmer after switching to salmon diet; ear canals clear.',
        details:
          'Physical exam: heart rate 88 bpm, temperature 38.4 C, clear bilateral tympanic membranes. Mild interdigital erythema resolved. Continue daily Apoquel 16 mg through frost and re-evaluate seasonal taper in January.',
      },
      {
        id: 'rec-2',
        petId: 'pet-milo',
        category: 'lab',
        title: 'Annual Wellness Blood Panel & Heartworm Screen',
        date: '2026-10-18',
        provider: 'IDEXX Reference Lab · Cedar Creek Veterinary Care',
        summary: 'CBC, chemistry panel, and 4Dx snap test all within reference intervals.',
        details:
          'BUN 18 mg/dL, Creatinine 1.1 mg/dL, ALT 42 U/L, ALP 56 U/L, Heartworm / Lyme / Ehrlichia / Anaplasma negative. Mild seasonal eosinophil uptick (0.9 K/uL), consistent with environmental allergy history.',
      },
      {
        id: 'rec-3',
        petId: 'pet-milo',
        category: 'vaccination',
        title: 'Rabies (3-Year) & Bordetella Booster',
        date: '2026-09-05',
        provider: 'Cedar Creek Veterinary Care',
        summary: 'Both vaccines administered with no post-visit lethargy.',
        details:
          'Rabies 3-year booster (lot #RB-2094, next due 2029-09-05). Bordetella intranasal booster (next due 2027-09-05).',
      },
      {
        id: 'rec-4',
        petId: 'pet-milo',
        category: 'medication',
        title: 'Apoquel 16 mg Refill Authorization',
        date: '2026-11-12',
        provider: 'Dr. Elena Rostova',
        summary: '30-tablet supply authorized for once-daily seasonal itch management.',
        details: 'Administer 1 tablet orally once daily with or without food. Monitor paw licking frequency.',
      },
      {
        id: 'rec-5',
        petId: 'pet-milo',
        category: 'weight',
        title: 'Clinic Scale Weight Check',
        date: '2026-11-12',
        provider: 'Cedar Creek Veterinary Care',
        summary: 'Steady weight inside target range (31.4 kg).',
        details: 'Body Condition Score 5/9. Maintain current kibble portion.',
        numericValue: 31.4,
        unit: 'kg',
      },
      {
        id: 'rec-6',
        petId: 'pet-milo',
        category: 'weight',
        title: 'Home Weigh-In',
        date: '2026-09-20',
        provider: 'Home Scale',
        summary: 'Post-summer activity weight check.',
        details: 'Measured before morning walk.',
        numericValue: 31.8,
        unit: 'kg',
      },
      {
        id: 'rec-7',
        petId: 'pet-milo',
        category: 'weight',
        title: 'Summer Wellness Weight',
        date: '2026-07-10',
        provider: 'Cedar Creek Veterinary Care',
        summary: 'Healthy summer baseline.',
        details: 'BCS 5/9.',
        numericValue: 32.1,
        unit: 'kg',
      },
      {
        id: 'rec-8',
        petId: 'pet-cleo',
        category: 'lab',
        title: 'Feline Senior Chemistry, SDMA & Total T4 Panel',
        date: '2026-11-04',
        provider: 'Dr. Marcus Chen · Feline Wellness Clinic',
        summary: 'SDMA 12 ug/dL (stable), Total T4 2.3 ug/dL well controlled on current dose.',
        details:
          'Creatinine 1.5 mg/dL, BUN 26 mg/dL, SDMA 12 ug/dL, Phosphorus 3.9 mg/dL, Total T4 2.3 ug/dL. Hydration status good; recheck T4 and renal values in 4 months.',
      },
      {
        id: 'rec-9',
        petId: 'pet-cleo',
        category: 'visit',
        title: '4-Month Thyroid & Hydration Recheck',
        date: '2026-11-04',
        provider: 'Dr. Marcus Chen · Feline Wellness Clinic',
        summary: 'Appetite steady, coat glossy, blood pressure 132 mmHg systolic.',
        details: 'Continue transdermal methimazole 2.5 mg twice daily in alternating ear pinnae.',
      },
      {
        id: 'rec-10',
        petId: 'pet-cleo',
        category: 'vaccination',
        title: 'FVRCP Indoor Booster',
        date: '2026-06-15',
        provider: 'Feline Wellness & Internal Clinic',
        summary: 'PureVax FVRCP administered; next due 2029-06-15.',
        details: 'No injection-site tenderness observed at 48-hour check.',
      },
      {
        id: 'rec-11',
        petId: 'pet-cleo',
        category: 'weight',
        title: 'Clinic Weight Check',
        date: '2026-11-04',
        provider: 'Feline Wellness Clinic',
        summary: 'Maintained 4.3 kg (up 0.1 kg since July).',
        details: 'Steady lean muscle mass along spine.',
        numericValue: 4.3,
        unit: 'kg',
      },
      {
        id: 'rec-12',
        petId: 'pet-cleo',
        category: 'weight',
        title: 'Summer Weight Baseline',
        date: '2026-07-18',
        provider: 'Feline Wellness Clinic',
        summary: '4.2 kg recorded before dietary moisture increase.',
        details: 'Recommended adding 2 tbsp warm water to evening wet meal.',
        numericValue: 4.2,
        unit: 'kg',
      },
      {
        id: 'rec-13',
        petId: 'pet-bramble',
        category: 'visit',
        title: 'Annual Physical & Dental Check',
        date: '2026-10-02',
        provider: 'Dr. Elena Rostova · Cedar Creek Veterinary Care',
        summary: 'Healthy young adult exam; minimal tartar on upper premolars.',
        details: 'Weight 11.8 kg, BCS 5/9. Continue daily tooth brushing or VOHC dental chews.',
      },
      {
        id: 'rec-14',
        petId: 'pet-bramble',
        category: 'vaccination',
        title: 'DHPP & Leptospirosis Annual Booster',
        date: '2026-10-02',
        provider: 'Cedar Creek Veterinary Care',
        summary: 'Up to date for trail parks and daycare.',
        details: 'Next due 2027-10-02.',
      },
      {
        id: 'rec-15',
        petId: 'pet-bramble',
        category: 'weight',
        title: 'Autumn Wellness Weight',
        date: '2026-10-02',
        provider: 'Cedar Creek Veterinary Care',
        summary: '11.8 kg steady.',
        details: 'Healthy adult frame.',
        numericValue: 11.8,
        unit: 'kg',
      },
    ],
    medications: [
      {
        id: 'med-1',
        petId: 'pet-milo',
        name: 'Apoquel (Oclacitinib)',
        dosage: '16 mg · 1 tablet',
        frequency: 'Once daily',
        timeSlots: ['08:00'],
        purpose: 'Seasonal itch & paw comfort',
        prescriber: 'Dr. Elena Rostova',
        dosesRemaining: 5,
        totalDosesInPack: 30,
        refillThreshold: 7,
        pharmacy: 'Cedar Creek In-House Pharmacy',
        lastGivenAt: 'Yesterday · 08:15',
        givenTodaySlots: [],
        refillRequested: false,
      },
      {
        id: 'med-2',
        petId: 'pet-milo',
        name: 'Simparica Trio',
        dosage: 'Chewable (22–44 kg)',
        frequency: 'Monthly (1st of month)',
        timeSlots: ['09:00'],
        purpose: 'Heartworm, flea & tick preventive',
        prescriber: 'Dr. Elena Rostova',
        dosesRemaining: 3,
        totalDosesInPack: 6,
        refillThreshold: 1,
        pharmacy: 'Cedar Creek In-House Pharmacy',
        lastGivenAt: '2026-11-01',
        givenTodaySlots: [],
        refillRequested: false,
      },
      {
        id: 'med-3',
        petId: 'pet-cleo',
        name: 'Methimazole Transdermal Gel',
        dosage: '2.5 mg · 0.1 mL click',
        frequency: 'Twice daily',
        timeSlots: ['08:00', '20:00'],
        purpose: 'Thyroid balance (apply to inner ear flap)',
        prescriber: 'Dr. Marcus Chen',
        dosesRemaining: 14,
        totalDosesInPack: 60,
        refillThreshold: 10,
        pharmacy: 'Bay Compounding Vet Pharmacy',
        lastGivenAt: 'Today · 08:05',
        givenTodaySlots: ['08:00'],
        refillRequested: false,
      },
      {
        id: 'med-4',
        petId: 'pet-bramble',
        name: 'Interceptor Plus',
        dosage: '11.4 mg chewable',
        frequency: 'Monthly (15th of month)',
        timeSlots: ['08:30'],
        purpose: 'Heartworm & intestinal parasite prevention',
        prescriber: 'Dr. Elena Rostova',
        dosesRemaining: 4,
        totalDosesInPack: 6,
        refillThreshold: 1,
        pharmacy: 'Cedar Creek In-House Pharmacy',
        lastGivenAt: '2026-11-15',
        givenTodaySlots: [],
        refillRequested: false,
      },
    ],
    careTasks: [
      {
        id: 'task-1',
        petId: 'pet-milo',
        title: 'Morning salmon kibble (170g) + fresh water',
        timeLabel: '07:30',
        category: 'Feeding',
        completedToday: true,
      },
      {
        id: 'task-2',
        petId: 'pet-milo',
        title: 'Wipe paws after morning grass walk',
        timeLabel: '08:30',
        category: 'Hygiene',
        completedToday: false,
      },
      {
        id: 'task-3',
        petId: 'pet-milo',
        title: 'Evening kibble (170g) + omega-3 oil',
        timeLabel: '18:30',
        category: 'Feeding',
        completedToday: false,
      },
      {
        id: 'task-4',
        petId: 'pet-cleo',
        title: 'Wipe left ear pinna before evening gel dose',
        timeLabel: '19:45',
        category: 'Hygiene',
        completedToday: false,
      },
      {
        id: 'task-5',
        petId: 'pet-cleo',
        title: 'Renal wet meal + 2 tbsp warm water',
        timeLabel: '18:00',
        category: 'Feeding',
        completedToday: false,
      },
      {
        id: 'task-6',
        petId: 'pet-bramble',
        title: '30-minute neighborhood sniff walk',
        timeLabel: '08:00',
        category: 'Exercise',
        completedToday: true,
      },
      {
        id: 'task-7',
        petId: 'pet-bramble',
        title: 'Evening dental chew',
        timeLabel: '20:00',
        category: 'Hygiene',
        completedToday: false,
      },
    ],
    vetPreps: [
      {
        id: 'prep-milo',
        petId: 'pet-milo',
        visitTitle: 'Winter Skin & Medication Taper Check',
        scheduledDate: '2026-12-16',
        clinicName: 'Cedar Creek Veterinary Care',
        observations:
          'Paw licking dropped noticeably over the past 3 weeks. Appetite and stool remain consistent on the salmon formula; slight dry flakiness near base of tail after rainy walks.',
        questions: [
          'Since pollen counts have dropped, should we trial tapering Apoquel to every other day or keep daily until January?',
          'Are there any topical wipe ingredients we should avoid between toes during wet weather?',
          'Is his current weight of 31.4 kg ideal heading into winter?',
        ],
        checklist: [
          { id: 'chk-1', label: 'Take clear daylight photo of tail-base coat', done: true },
          { id: 'chk-2', label: 'Confirm remaining Apoquel tablet count for refill', done: false },
          { id: 'chk-3', label: 'Bring omega-3 supplement bottle label', done: false },
        ],
      },
      {
        id: 'prep-cleo',
        petId: 'pet-cleo',
        visitTitle: 'Q1 Thyroid & SDMA Recheck',
        scheduledDate: '2027-03-04',
        clinicName: 'Feline Wellness & Internal Clinic',
        observations:
          'Drinking smoothly from fountain, eating 95% of wet meals, sleeping comfortably without nighttime vocalizing.',
        questions: [
          'Should methimazole stay at 2.5 mg BID if Total T4 remains near 2.3 ug/dL?',
          'At what SDMA level would you suggest transitioning fully to a prescription renal diet?',
        ],
        checklist: [
          { id: 'chk-4', label: 'Fast 8 hours before morning blood draw if requested', done: false },
          { id: 'chk-5', label: 'Note 7-day water intake & litter box frequency', done: false },
        ],
      },
    ],
    savedPlaces: [],
    consults: [
      {
        id: 'con-1',
        petId: 'pet-milo',
        petName: 'Milo',
        topic: 'Seasonal Apoquel taper & wet-weather paw care',
        urgency: 'Routine Question',
        consultType: 'Async Record Review',
        symptomsSummary: 'No acute distress; checking whether to request a 30-day refill or start winter taper.',
        preferredWindow: 'Weekday mornings (9am – 12pm)',
        status: 'Scheduled',
        createdAt: '2026-11-28',
      },
    ],
  };
}

function readStore(): WorkspaceData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as WorkspaceData;
    const seed = createSeedData();
    parsed.pets = parsed.pets.map((p) => {
      const seedMatch = seed.pets.find((sp) => sp.id === p.id);
      return {
        ...p,
        sexStatus: p.sexStatus ?? seedMatch?.sexStatus ?? 'Not recorded',
        colorMarkings: p.colorMarkings ?? seedMatch?.colorMarkings ?? 'Not recorded',
        vetDoctor: p.vetDoctor ?? seedMatch?.vetDoctor ?? '',
        emergencyClinic: p.emergencyClinic ?? seedMatch?.emergencyClinic ?? '',
        insurancePolicy: p.insurancePolicy ?? seedMatch?.insurancePolicy ?? '',
        behaviorNotes: p.behaviorNotes ?? seedMatch?.behaviorNotes ?? '',
      };
    });
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeStore(data: WorkspaceData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Full workspace read
app.get('/api/workspace', (_req, res) => {
  res.json(readStore());
});

// Add pet profile
app.post('/api/pets', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<PetProfile>;
  if (!body.name || !body.species) {
    res.status(400).json({ error: 'Pet name and species are required.' });
    return;
  }
  const avatarBySpecies =
    body.species === 'Cat'
      ? '/src/assets/images/pet_tabby_cat_1796227931014.jpg'
      : '/src/assets/images/pet_terrier_mix_1796227930959.jpg';

  const newPet: PetProfile = {
    id: `pet-${Date.now()}`,
    name: body.name.trim(),
    species: body.species,
    breed: body.breed?.trim() || 'Mixed Breed',
    birthDate: body.birthDate || '2024-01-01',
    ageLabel: body.ageLabel?.trim() || '1 yr',
    sexStatus: body.sexStatus?.trim() || 'Not recorded',
    colorMarkings: body.colorMarkings?.trim() || 'Not recorded',
    weightKg: Number(body.weightKg) || 10,
    targetWeightRange: body.targetWeightRange?.trim() || 'Healthy baseline',
    microchipId: body.microchipId?.trim() || 'Not recorded',
    primaryVet: body.primaryVet?.trim() || 'Not assigned yet',
    vetDoctor: body.vetDoctor?.trim() || '',
    vetPhone: body.vetPhone?.trim() || '',
    emergencyClinic: body.emergencyClinic?.trim() || '',
    insurancePolicy: body.insurancePolicy?.trim() || '',
    allergies: Array.isArray(body.allergies) ? body.allergies : [],
    dietNotes: body.dietNotes?.trim() || 'Standard daily feeding routine.',
    behaviorNotes: body.behaviorNotes?.trim() || '',
    avatarUrl: body.avatarUrl || avatarBySpecies,
    caregivers: [
      {
        id: `cg-${Date.now()}`,
        name: 'Gungun Kasera',
        role: 'Primary Owner',
        email: 'gungunkasera27@gmail.com',
        permissions: {
          viewRecords: true,
          logDoses: true,
          editPlan: true,
          bookConsults: true,
        },
      },
    ],
  };

  store.pets.push(newPet);
  writeStore(store);
  res.status(201).json(newPet);
});

// Update pet profile
app.patch('/api/pets/:id', (req, res) => {
  const store = readStore();
  const pet = store.pets.find((p) => p.id === req.params.id);
  if (!pet) {
    res.status(404).json({ error: 'Pet not found.' });
    return;
  }
  const updates = req.body as Partial<PetProfile>;
  if (updates.name !== undefined) pet.name = updates.name;
  if (updates.breed !== undefined) pet.breed = updates.breed;
  if (updates.birthDate !== undefined) pet.birthDate = updates.birthDate;
  if (updates.ageLabel !== undefined) pet.ageLabel = updates.ageLabel;
  if (updates.sexStatus !== undefined) pet.sexStatus = updates.sexStatus;
  if (updates.colorMarkings !== undefined) pet.colorMarkings = updates.colorMarkings;
  if (updates.weightKg !== undefined) pet.weightKg = Number(updates.weightKg);
  if (updates.targetWeightRange !== undefined) pet.targetWeightRange = updates.targetWeightRange;
  if (updates.microchipId !== undefined) pet.microchipId = updates.microchipId;
  if (updates.primaryVet !== undefined) pet.primaryVet = updates.primaryVet;
  if (updates.vetDoctor !== undefined) pet.vetDoctor = updates.vetDoctor;
  if (updates.vetPhone !== undefined) pet.vetPhone = updates.vetPhone;
  if (updates.emergencyClinic !== undefined) pet.emergencyClinic = updates.emergencyClinic;
  if (updates.insurancePolicy !== undefined) pet.insurancePolicy = updates.insurancePolicy;
  if (updates.allergies !== undefined) pet.allergies = updates.allergies;
  if (updates.dietNotes !== undefined) pet.dietNotes = updates.dietNotes;
  if (updates.behaviorNotes !== undefined) pet.behaviorNotes = updates.behaviorNotes;

  writeStore(store);
  res.json(pet);
});

// Caregiver permissions CRUD
app.post('/api/pets/:id/caregivers', (req, res) => {
  const store = readStore();
  const pet = store.pets.find((p) => p.id === req.params.id);
  if (!pet) {
    res.status(404).json({ error: 'Pet not found.' });
    return;
  }
  const body = req.body as Partial<CaregiverAccess>;
  if (!body.name || !body.email || !body.role) {
    res.status(400).json({ error: 'Name, email, and role are required.' });
    return;
  }
  const caregiver: CaregiverAccess = {
    id: `cg-${Date.now()}`,
    name: body.name.trim(),
    email: body.email.trim(),
    role: body.role,
    permissions: body.permissions ?? {
      viewRecords: body.role !== 'Pet Sitter',
      logDoses: true,
      editPlan: body.role === 'Primary Owner' || body.role === 'Co-Caregiver',
      bookConsults: body.role === 'Primary Owner',
    },
  };
  pet.caregivers.push(caregiver);
  writeStore(store);
  res.status(201).json(caregiver);
});

app.patch('/api/pets/:id/caregivers/:caregiverId', (req, res) => {
  const store = readStore();
  const pet = store.pets.find((p) => p.id === req.params.id);
  if (!pet) {
    res.status(404).json({ error: 'Pet not found.' });
    return;
  }
  const caregiver = pet.caregivers.find((c) => c.id === req.params.caregiverId);
  if (!caregiver) {
    res.status(404).json({ error: 'Caregiver not found.' });
    return;
  }
  const body = req.body as Partial<CaregiverAccess>;
  if (body.role) caregiver.role = body.role;
  if (body.permissions) {
    caregiver.permissions = { ...caregiver.permissions, ...body.permissions };
  }
  writeStore(store);
  res.json(caregiver);
});

app.delete('/api/pets/:id/caregivers/:caregiverId', (req, res) => {
  const store = readStore();
  const pet = store.pets.find((p) => p.id === req.params.id);
  if (!pet) {
    res.status(404).json({ error: 'Pet not found.' });
    return;
  }
  pet.caregivers = pet.caregivers.filter((c) => c.id !== req.params.caregiverId);
  writeStore(store);
  res.json({ ok: true });
});

// Health Records CRUD
app.post('/api/records', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<HealthRecord>;
  if (!body.petId || !body.category || !body.title || !body.date) {
    res.status(400).json({ error: 'petId, category, title, and date are required.' });
    return;
  }
  const record: HealthRecord = {
    id: `rec-${Date.now()}`,
    petId: body.petId,
    category: body.category,
    title: body.title.trim(),
    date: body.date,
    provider: body.provider?.trim() || 'Caregiver Entry',
    summary: body.summary?.trim() || '',
    details: body.details?.trim() || '',
    numericValue: body.numericValue !== undefined ? Number(body.numericValue) : undefined,
    unit: body.unit,
    attachment: body.attachment,
  };
  store.records.unshift(record);

  if (record.category === 'weight' && typeof record.numericValue === 'number' && !Number.isNaN(record.numericValue)) {
    const pet = store.pets.find((p) => p.id === record.petId);
    if (pet) {
      pet.weightKg = record.numericValue;
    }
  }

  writeStore(store);
  res.status(201).json(record);
});

app.delete('/api/records/:id', (req, res) => {
  const store = readStore();
  store.records = store.records.filter((r) => r.id !== req.params.id);
  writeStore(store);
  res.json({ ok: true });
});

// Medications CRUD & dose/refill actions
app.post('/api/medications', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<MedicationSchedule>;
  if (!body.petId || !body.name || !body.dosage) {
    res.status(400).json({ error: 'petId, name, and dosage are required.' });
    return;
  }
  const med: MedicationSchedule = {
    id: `med-${Date.now()}`,
    petId: body.petId,
    name: body.name.trim(),
    dosage: body.dosage.trim(),
    frequency: body.frequency?.trim() || 'Once daily',
    timeSlots: Array.isArray(body.timeSlots) && body.timeSlots.length > 0 ? body.timeSlots : ['08:00'],
    purpose: body.purpose?.trim() || 'Ongoing care',
    prescriber: body.prescriber?.trim() || 'Primary Veterinarian',
    dosesRemaining: Number(body.dosesRemaining) || 30,
    totalDosesInPack: Number(body.totalDosesInPack) || 30,
    refillThreshold: Number(body.refillThreshold) || 7,
    pharmacy: body.pharmacy?.trim() || 'Primary Vet Pharmacy',
    givenTodaySlots: [],
    refillRequested: false,
  };
  store.medications.push(med);
  writeStore(store);
  res.status(201).json(med);
});

app.patch('/api/medications/:id', (req, res) => {
  const store = readStore();
  const med = store.medications.find((m) => m.id === req.params.id);
  if (!med) {
    res.status(404).json({ error: 'Medication not found.' });
    return;
  }
  const body = req.body as {
    action?: 'toggle_slot' | 'request_refill' | 'restock';
    slot?: string;
  };

  if (body.action === 'toggle_slot' && body.slot) {
    const idx = med.givenTodaySlots.indexOf(body.slot);
    if (idx >= 0) {
      med.givenTodaySlots.splice(idx, 1);
      med.dosesRemaining = Math.min(med.totalDosesInPack, med.dosesRemaining + 1);
    } else {
      med.givenTodaySlots.push(body.slot);
      med.dosesRemaining = Math.max(0, med.dosesRemaining - 1);
      const now = new Date();
      med.lastGivenAt = `Today · ${now.toTimeString().slice(0, 5)}`;
    }
  } else if (body.action === 'request_refill') {
    med.refillRequested = true;
  } else if (body.action === 'restock') {
    med.dosesRemaining = med.totalDosesInPack;
    med.refillRequested = false;
  }

  writeStore(store);
  res.json(med);
});

// Care tasks
app.post('/api/care-tasks', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<CareTask>;
  if (!body.petId || !body.title) {
    res.status(400).json({ error: 'petId and title are required.' });
    return;
  }
  const task: CareTask = {
    id: `task-${Date.now()}`,
    petId: body.petId,
    title: body.title.trim(),
    timeLabel: body.timeLabel?.trim() || 'Daily',
    category: body.category || 'Observation',
    completedToday: Boolean(body.completedToday),
  };
  store.careTasks.push(task);
  writeStore(store);
  res.status(201).json(task);
});

app.post('/api/care-tasks/quick-log', (req, res) => {
  const store = readStore();
  const body = req.body as { petId?: string; kind?: 'feed' | 'walk' };
  if (!body.petId || (body.kind !== 'feed' && body.kind !== 'walk')) {
    res.status(400).json({ error: 'petId and valid kind (feed | walk) are required.' });
    return;
  }
  const petExists = store.pets.some((p) => p.id === body.petId);
  if (!petExists) {
    res.status(404).json({ error: 'Pet not found.' });
    return;
  }

  const category: CareTask['category'] = body.kind === 'feed' ? 'Feeding' : 'Exercise';
  const defaultTitle = body.kind === 'feed' ? 'Daily Feed' : 'Daily Walk';
  const matching = store.careTasks.filter(
    (t) => t.petId === body.petId && t.category === category
  );

  if (matching.length === 0) {
    store.careTasks.push({
      id: `task-${Date.now()}`,
      petId: body.petId,
      title: defaultTitle,
      timeLabel: 'Daily',
      category,
      completedToday: true,
    });
  } else {
    const hasPending = matching.some((t) => !t.completedToday);
    matching.forEach((t) => {
      t.completedToday = hasPending;
    });
  }

  writeStore(store);
  res.json({ careTasks: store.careTasks });
});

app.patch('/api/care-tasks/:id', (req, res) => {
  const store = readStore();
  const task = store.careTasks.find((t) => t.id === req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  task.completedToday = !task.completedToday;
  writeStore(store);
  res.json(task);
});

// Vet visit preparation
app.post('/api/vet-prep', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<VetPrepNote>;
  if (!body.petId || !body.visitTitle) {
    res.status(400).json({ error: 'petId and visitTitle are required.' });
    return;
  }
  const prep: VetPrepNote = {
    id: `prep-${Date.now()}`,
    petId: body.petId,
    visitTitle: body.visitTitle.trim(),
    scheduledDate: body.scheduledDate || new Date().toISOString().slice(0, 10),
    clinicName: body.clinicName?.trim() || 'Primary Vet Clinic',
    observations: body.observations || '',
    questions: Array.isArray(body.questions) ? body.questions : [],
    checklist: Array.isArray(body.checklist) ? body.checklist : [],
  };
  store.vetPreps.unshift(prep);
  writeStore(store);
  res.status(201).json(prep);
});

app.patch('/api/vet-prep/:id', (req, res) => {
  const store = readStore();
  const prep = store.vetPreps.find((v) => v.id === req.params.id);
  if (!prep) {
    res.status(404).json({ error: 'Vet prep note not found.' });
    return;
  }
  const body = req.body as Partial<VetPrepNote>;
  if (body.visitTitle !== undefined) prep.visitTitle = body.visitTitle;
  if (body.scheduledDate !== undefined) prep.scheduledDate = body.scheduledDate;
  if (body.clinicName !== undefined) prep.clinicName = body.clinicName;
  if (body.observations !== undefined) prep.observations = body.observations;
  if (body.questions !== undefined) prep.questions = body.questions;
  if (body.checklist !== undefined) prep.checklist = body.checklist;
  writeStore(store);
  res.json(prep);
});

// Saved places (stores only Google placeId + caregiver label/notes for ToS compliance)
app.post('/api/saved-places', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<SavedPlace>;
  if (!body.placeId || !body.label || !body.category) {
    res.status(400).json({ error: 'placeId, label, and category are required.' });
    return;
  }
  const existing = store.savedPlaces.find((p) => p.placeId === body.placeId);
  if (existing) {
    res.json(existing);
    return;
  }
  const place: SavedPlace = {
    id: `sp-${Date.now()}`,
    placeId: body.placeId,
    label: body.label.trim(),
    category: body.category,
    notes: body.notes?.trim() || '',
    addedAt: new Date().toISOString().slice(0, 10),
  };
  store.savedPlaces.unshift(place);
  writeStore(store);
  res.status(201).json(place);
});

app.delete('/api/saved-places/:id', (req, res) => {
  const store = readStore();
  store.savedPlaces = store.savedPlaces.filter((p) => p.id !== req.params.id);
  writeStore(store);
  res.json({ ok: true });
});

// Online consulting requests
app.post('/api/consults', (req, res) => {
  const store = readStore();
  const body = req.body as Partial<ConsultRequest>;
  if (!body.petId || !body.topic || !body.symptomsSummary) {
    res.status(400).json({ error: 'petId, topic, and summary are required.' });
    return;
  }
  const pet = store.pets.find((p) => p.id === body.petId);
  const consult: ConsultRequest = {
    id: `con-${Date.now()}`,
    petId: body.petId,
    petName: pet?.name || body.petName || 'Pet',
    topic: body.topic.trim(),
    urgency: body.urgency || 'Routine Question',
    consultType: body.consultType || 'Video Visit',
    symptomsSummary: body.symptomsSummary.trim(),
    preferredWindow: body.preferredWindow?.trim() || 'Next available',
    aiPrepPacket: body.aiPrepPacket,
    status: 'Submitted',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  store.consults.unshift(consult);
  writeStore(store);
  res.status(201).json(consult);
});

function buildPetContextBlock(store: WorkspaceData, petId: string): string {
  const pet = store.pets.find((p) => p.id === petId);
  if (!pet) return 'No pet selected.';
  const records = store.records.filter((r) => r.petId === petId);
  const meds = store.medications.filter((m) => m.petId === petId);
  const preps = store.vetPreps.filter((v) => v.petId === petId);

  return [
    `PET PROFILE:`,
    `Name: ${pet.name} (${pet.species}, ${pet.breed}, age ${pet.ageLabel})`,
    `Current Weight: ${pet.weightKg} kg (Target: ${pet.targetWeightRange})`,
    `Primary Vet: ${pet.primaryVet} (${pet.vetPhone})`,
    `Known Allergies / Sensitivities: ${pet.allergies.join(', ') || 'None recorded'}`,
    `Diet Notes: ${pet.dietNotes}`,
    ``,
    `ACTIVE MEDICATIONS & REFILL STATUS:`,
    ...meds.map(
      (m) =>
        `- ${m.name} (${m.dosage}, ${m.frequency} at ${m.timeSlots.join(', ')}): ${m.dosesRemaining}/${m.totalDosesInPack} doses remaining (refill threshold ${m.refillThreshold}). Purpose: ${m.purpose}. Last given: ${m.lastGivenAt || 'Not logged'}.`
    ),
    ``,
    `SAVED HEALTH RECORDS (${records.length} entries):`,
    ...records.map(
      (r) =>
        `- [${r.date}] (${r.category.toUpperCase()}) ${r.title} — ${r.provider}. Summary: ${r.summary} Details: ${r.details}${r.attachment?.extractedNotes ? ` Attachment notes: ${r.attachment.extractedNotes}` : ''}`
    ),
    ``,
    `UPCOMING VET VISIT PREP:`,
    ...preps.map(
      (v) =>
        `- ${v.visitTitle} on ${v.scheduledDate} at ${v.clinicName}. Caregiver observations: ${v.observations}. Drafted questions: ${v.questions.join(' | ')}`
    ),
  ].join('\n');
}

// Gemini Copilot Chat (strictly non-diagnostic record summarization & question prep)
app.post('/api/copilot/chat', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured in environment secrets.',
      });
      return;
    }

    const { petId, message, history } = req.body as {
      petId: string;
      message: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!petId || !message?.trim()) {
      res.status(400).json({ error: 'petId and message are required.' });
      return;
    }

    const store = readStore();
    const contextBlock = buildPetContextBlock(store, petId);
    const ai = getAiClient();

    const systemInstruction = `You are the Pet Care OS Records Copilot. Your role is to help caregivers stay calm, organized, and prepared for veterinary conversations by summarizing ONLY the saved records, medications, and caregiver observations provided in the context.

STRICT SAFETY & PROFESSIONAL BOUNDARIES:
1. NEVER diagnose conditions, interpret lab abnormalities as a definitive disease, or prescribe/alter medication dosages.
2. Always state clearly when a question requires a licensed veterinarian's clinical evaluation. If symptoms sound urgent (breathing difficulty, collapse, repeated vomiting, toxin ingestion, inability to urinate, severe pain), advise contacting an emergency veterinary hospital immediately.
3. Ground every statement in the exact dates, lab values, medication names, and notes from the pet's saved records below. If information is missing from the saved records, say so plainly.
4. Keep your tone warm, calm, concise, and practical—use short bullet points and clear headings where helpful.

SAVED CARE WORKSPACE DATA:
${contextBlock}`;

    const historyText = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h) => `${h.role === 'user' ? 'Caregiver' : 'Copilot'}: ${h.content}`)
          .join('\n\n')
      : '';

    const prompt = historyText
      ? `Previous conversation:\n${historyText}\n\nCaregiver's latest question:\n${message}`
      : message;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    res.json({
      reply:
        response.text?.trim() ||
        'I could not generate a summary right now. Please try rephrasing your question.',
    });
  } catch (err) {
    console.error('Copilot chat error:', err);
    const msg = err instanceof Error ? err.message : 'Failed to query Copilot.';
    res.status(500).json({ error: msg });
  }
});

// Gemini Structured Vet-Visit Preparation Brief
app.post('/api/copilot/visit-prep', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured in environment secrets.',
      });
      return;
    }

    const { petId, observations, visitGoal } = req.body as {
      petId: string;
      observations?: string;
      visitGoal?: string;
    };

    const store = readStore();
    const contextBlock = buildPetContextBlock(store, petId);
    const ai = getAiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a calm, structured veterinary visit preparation brief for the caregiver based on the pet's saved records and their new observations.\n\nVisit goal: ${visitGoal || 'Upcoming veterinary check-in'}\nNew caregiver observations: ${observations || 'None added'}\n\nSaved Context:\n${contextBlock}`,
      config: {
        systemInstruction:
          'You summarize saved pet care records into a vet-visit preparation brief. Never diagnose, never recommend changing dosages without a vet, and keep items concise and directly grounded in the saved records.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            recordHighlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            itemsToBring: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            safetyBoundaryNote: { type: Type.STRING },
          },
          required: [
            'headline',
            'recordHighlights',
            'suggestedQuestions',
            'itemsToBring',
            'safetyBoundaryNote',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Visit prep generation error:', err);
    const msg = err instanceof Error ? err.message : 'Failed to generate visit brief.';
    res.status(500).json({ error: msg });
  }
});

// Gemini Multimodal Uploaded Record Parser
app.post('/api/copilot/parse-record', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured in environment secrets.',
      });
      return;
    }

    const { fileName, mimeType, base64Data, textContent } = req.body as {
      fileName: string;
      mimeType: string;
      base64Data?: string;
      textContent?: string;
    };

    const ai = getAiClient();
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (base64Data && (mimeType.startsWith('image/') || mimeType === 'application/pdf')) {
      parts.push({
        inlineData: {
          mimeType,
          data: base64Data,
        },
      });
    }

    parts.push({
      text: `Extract structured veterinary record metadata from this uploaded file (${fileName}).${
        textContent ? `\n\nDocument text:\n${textContent.slice(0, 12000)}` : ''
      }\n\nDo not diagnose; summarize only what is written in the document.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: {
              type: Type.STRING,
              description: 'One of: visit, vaccination, medication, lab, weight',
            },
            date: {
              type: Type.STRING,
              description: 'YYYY-MM-DD if visible, otherwise today date',
            },
            provider: { type: Type.STRING },
            summary: { type: Type.STRING },
            details: { type: Type.STRING },
          },
          required: ['title', 'category', 'date', 'provider', 'summary', 'details'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Record parse error:', err);
    const msg = err instanceof Error ? err.message : 'Could not extract details from uploaded file.';
    res.status(500).json({ error: msg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pet Care OS listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
