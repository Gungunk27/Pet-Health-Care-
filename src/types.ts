export type NavSection =
  | 'overview'
  | 'pets'
  | 'records'
  | 'care-plan'
  | 'nearby'
  | 'copilot';

export type Species = 'Dog' | 'Cat' | 'Other';

export type CaregiverRole = 'Primary Owner' | 'Co-Caregiver' | 'Pet Sitter';

export interface CaregiverPermissions {
  viewRecords: boolean;
  logDoses: boolean;
  editPlan: boolean;
  bookConsults: boolean;
}

export interface CaregiverAccess {
  id: string;
  name: string;
  role: CaregiverRole;
  email: string;
  permissions: CaregiverPermissions;
}

export interface PetProfile {
  id: string;
  name: string;
  species: Species;
  breed: string;
  birthDate: string;
  ageLabel: string;
  sexStatus?: string;
  colorMarkings?: string;
  weightKg: number;
  targetWeightRange: string;
  microchipId: string;
  primaryVet: string;
  vetDoctor?: string;
  vetPhone: string;
  emergencyClinic?: string;
  insurancePolicy?: string;
  allergies: string[];
  dietNotes: string;
  behaviorNotes?: string;
  avatarUrl: string;
  caregivers: CaregiverAccess[];
}

export type RecordCategory =
  | 'visit'
  | 'vaccination'
  | 'medication'
  | 'lab'
  | 'weight';

export interface RecordAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string;
  extractedNotes?: string;
}

export interface HealthRecord {
  id: string;
  petId: string;
  category: RecordCategory;
  title: string;
  date: string;
  provider: string;
  summary: string;
  details: string;
  numericValue?: number;
  unit?: string;
  attachment?: RecordAttachment;
}

export interface MedicationSchedule {
  id: string;
  petId: string;
  name: string;
  dosage: string;
  frequency: string;
  timeSlots: string[];
  purpose: string;
  prescriber: string;
  dosesRemaining: number;
  totalDosesInPack: number;
  refillThreshold: number;
  pharmacy: string;
  lastGivenAt?: string;
  givenTodaySlots: string[];
  refillRequested?: boolean;
}

export interface CareTask {
  id: string;
  petId: string;
  title: string;
  timeLabel: string;
  category: 'Feeding' | 'Exercise' | 'Hygiene' | 'Observation';
  completedToday: boolean;
}

export interface VetPrepChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface VetPrepNote {
  id: string;
  petId: string;
  visitTitle: string;
  scheduledDate: string;
  clinicName: string;
  observations: string;
  questions: string[];
  checklist: VetPrepChecklistItem[];
}

export type PlaceCategory = 'vet' | 'zone' | 'cafe' | 'shop';

export interface SavedPlace {
  id: string;
  placeId: string;
  label: string;
  category: PlaceCategory;
  notes?: string;
  addedAt: string;
}

export interface ConsultRequest {
  id: string;
  petId: string;
  petName: string;
  topic: string;
  urgency: 'Routine Question' | 'Within 24 Hours' | 'Follow-up';
  consultType: 'Video Visit' | 'Async Record Review';
  symptomsSummary: string;
  preferredWindow: string;
  aiPrepPacket?: string;
  status: 'Submitted' | 'Scheduled';
  createdAt: string;
}

export interface WorkspaceData {
  pets: PetProfile[];
  records: HealthRecord[];
  medications: MedicationSchedule[];
  careTasks: CareTask[];
  vetPreps: VetPrepNote[];
  savedPlaces: SavedPlace[];
  consults: ConsultRequest[];
}

export interface CopilotMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface VisitPrepBrief {
  headline: string;
  recordHighlights: string[];
  suggestedQuestions: string[];
  itemsToBring: string[];
  safetyBoundaryNote: string;
}
