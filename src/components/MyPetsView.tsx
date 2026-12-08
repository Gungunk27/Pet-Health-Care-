import { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronRight,
  FileText,
  HeartPulse,
  Phone,
  Pill,
  Plus,
  Scale,
  Shield,
  Stethoscope,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  CaregiverPermissions,
  CaregiverRole,
  HealthRecord,
  MedicationSchedule,
  NavSection,
  PetProfile,
  Species,
  VetPrepNote,
} from '../types';
import { PetAvatar } from './PetAvatar';

interface MyPetsViewProps {
  pets: PetProfile[];
  records: HealthRecord[];
  medications: MedicationSchedule[];
  vetPreps: VetPrepNote[];
  activePetId: string;
  previewRole: CaregiverRole;
  onChangePreviewRole: (role: CaregiverRole) => void;
  onSelectPet: (petId: string) => void;
  onNavigate: (section: NavSection, petId?: string) => void;
  onAddPet: (payload: Partial<PetProfile>) => Promise<void>;
  onUpdatePet: (petId: string, payload: Partial<PetProfile>) => Promise<void>;
  onAddCaregiver: (
    petId: string,
    payload: { name: string; email: string; role: CaregiverRole }
  ) => Promise<void>;
  onUpdateCaregiver: (
    petId: string,
    caregiverId: string,
    permissions: Partial<CaregiverPermissions>
  ) => Promise<void>;
  onRemoveCaregiver: (petId: string, caregiverId: string) => Promise<void>;
}

export function MyPetsView({
  pets,
  records,
  medications,
  vetPreps,
  activePetId,
  previewRole,
  onChangePreviewRole,
  onSelectPet,
  onNavigate,
  onAddPet,
  onUpdatePet,
  onAddCaregiver,
  onUpdateCaregiver,
  onRemoveCaregiver,
}: MyPetsViewProps) {
  const activePet = pets.find((p) => p.id === activePetId) ?? pets[0];
  const petRecords = records
    .filter((r) => r.petId === activePet.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const petMeds = medications.filter((m) => m.petId === activePet.id);
  const petVaccines = petRecords.filter((r) => r.category === 'vaccination');
  const petWeights = petRecords
    .filter((r) => r.category === 'weight' && typeof r.numericValue === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));
  const petPrep = vetPreps.find((v) => v.petId === activePet.id);

  const [showAddPet, setShowAddPet] = useState(false);
  const [newPet, setNewPet] = useState({
    name: '',
    species: 'Dog' as Species,
    breed: '',
    birthDate: '2024-01-01',
    ageLabel: '',
    sexStatus: '',
    colorMarkings: '',
    weightKg: '12.0',
    targetWeightRange: '',
    microchipId: '',
    primaryVet: '',
    vetDoctor: '',
    vetPhone: '',
    emergencyClinic: '',
    insurancePolicy: '',
    allergiesText: '',
    dietNotes: '',
    behaviorNotes: '',
  });
  const [savingPet, setSavingPet] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [editDraft, setEditDraft] = useState({
    breed: activePet.breed,
    birthDate: activePet.birthDate,
    ageLabel: activePet.ageLabel,
    sexStatus: activePet.sexStatus || '',
    colorMarkings: activePet.colorMarkings || '',
    weightKg: String(activePet.weightKg),
    targetWeightRange: activePet.targetWeightRange,
    microchipId: activePet.microchipId,
    primaryVet: activePet.primaryVet,
    vetDoctor: activePet.vetDoctor || '',
    vetPhone: activePet.vetPhone,
    emergencyClinic: activePet.emergencyClinic || '',
    insurancePolicy: activePet.insurancePolicy || '',
    allergiesText: activePet.allergies.join(', '),
    dietNotes: activePet.dietNotes,
    behaviorNotes: activePet.behaviorNotes || '',
  });

  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    role: 'Co-Caregiver' as CaregiverRole,
  });

  const startEditing = () => {
    setEditDraft({
      breed: activePet.breed,
      birthDate: activePet.birthDate,
      ageLabel: activePet.ageLabel,
      sexStatus: activePet.sexStatus || '',
      colorMarkings: activePet.colorMarkings || '',
      weightKg: String(activePet.weightKg),
      targetWeightRange: activePet.targetWeightRange,
      microchipId: activePet.microchipId,
      primaryVet: activePet.primaryVet,
      vetDoctor: activePet.vetDoctor || '',
      vetPhone: activePet.vetPhone,
      emergencyClinic: activePet.emergencyClinic || '',
      insurancePolicy: activePet.insurancePolicy || '',
      allergiesText: activePet.allergies.join(', '),
      dietNotes: activePet.dietNotes,
      behaviorNotes: activePet.behaviorNotes || '',
    });
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdatePet(activePet.id, {
      breed: editDraft.breed,
      birthDate: editDraft.birthDate,
      ageLabel: editDraft.ageLabel,
      sexStatus: editDraft.sexStatus,
      colorMarkings: editDraft.colorMarkings,
      weightKg: Number(editDraft.weightKg) || activePet.weightKg,
      targetWeightRange: editDraft.targetWeightRange,
      microchipId: editDraft.microchipId,
      primaryVet: editDraft.primaryVet,
      vetDoctor: editDraft.vetDoctor,
      vetPhone: editDraft.vetPhone,
      emergencyClinic: editDraft.emergencyClinic,
      insurancePolicy: editDraft.insurancePolicy,
      allergies: editDraft.allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dietNotes: editDraft.dietNotes,
      behaviorNotes: editDraft.behaviorNotes,
    });
    setEditingProfile(false);
  };

  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPet.name.trim()) return;
    setSavingPet(true);
    try {
      await onAddPet({
        name: newPet.name.trim(),
        species: newPet.species,
        breed: newPet.breed.trim() || 'Mixed Breed',
        birthDate: newPet.birthDate,
        ageLabel: newPet.ageLabel.trim() || '1 yr',
        sexStatus: newPet.sexStatus.trim() || 'Not recorded',
        colorMarkings: newPet.colorMarkings.trim() || 'Not recorded',
        weightKg: Number(newPet.weightKg) || 10,
        targetWeightRange: newPet.targetWeightRange.trim() || 'Healthy baseline',
        microchipId: newPet.microchipId.trim() || 'Not recorded',
        primaryVet: newPet.primaryVet.trim() || 'Not assigned yet',
        vetDoctor: newPet.vetDoctor.trim(),
        vetPhone: newPet.vetPhone.trim(),
        emergencyClinic: newPet.emergencyClinic.trim(),
        insurancePolicy: newPet.insurancePolicy.trim(),
        allergies: newPet.allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        dietNotes: newPet.dietNotes.trim() || 'Standard daily meal routine.',
        behaviorNotes: newPet.behaviorNotes.trim(),
      });
      setNewPet({
        name: '',
        species: 'Dog',
        breed: '',
        birthDate: '2024-01-01',
        ageLabel: '',
        sexStatus: '',
        colorMarkings: '',
        weightKg: '12.0',
        targetWeightRange: '',
        microchipId: '',
        primaryVet: '',
        vetDoctor: '',
        vetPhone: '',
        emergencyClinic: '',
        insurancePolicy: '',
        allergiesText: '',
        dietNotes: '',
        behaviorNotes: '',
      });
      setShowAddPet(false);
    } finally {
      setSavingPet(false);
    }
  };

  const handleInviteCaregiver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) return;
    await onAddCaregiver(activePet.id, inviteForm);
    setInviteForm({ name: '', email: '', role: 'Co-Caregiver' });
    setShowInviteForm(false);
  };

  const renderWeightSparkline = () => {
    if (petWeights.length < 2) {
      return (
        <p className="text-xs text-[#5C6660] py-3">
          Current recorded weight:{' '}
          <span className="font-mono tabular-nums font-semibold text-[#1C2420]">
            {activePet.weightKg.toFixed(1)} kg
          </span>
        </p>
      );
    }
    const vals = petWeights.map((w) => w.numericValue as number);
    const min = Math.min(...vals) - 0.5;
    const max = Math.max(...vals) + 0.5;
    const width = 320;
    const height = 72;
    const padX = 12;
    const padY = 10;
    const pts = petWeights.map((w, i) => {
      const x =
        padX + (i / Math.max(1, petWeights.length - 1)) * (width - padX * 2);
      const y =
        height -
        padY -
        (((w.numericValue as number) - min) / Math.max(0.1, max - min)) *
          (height - padY * 2);
      return { x, y, date: w.date, val: w.numericValue as number };
    });
    return (
      <div>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-20 overflow-visible">
          <polyline
            fill="none"
            stroke="#2D6A4F"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
          />
          {pts.map((p) => (
            <circle
              key={p.date}
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="#FFFFFF"
              stroke="#2D6A4F"
              strokeWidth="2"
            />
          ))}
        </svg>
        <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#5C6660]">
          <span>{petWeights[0].date}</span>
          <span>Target: {activePet.targetWeightRange}</span>
          <span>{petWeights[petWeights.length - 1].date}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
            My Pets
          </h1>
          <p className="text-sm text-[#5C6660] mt-1">
            Select a pet to view and edit their complete profile, medical team, feeding notes, medications, vaccines, and caregiver access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddPet((prev) => !prev)}
          className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Pet Profile</span>
        </button>
      </div>

      {/* Add Pet Drawer */}
      {showAddPet && (
        <form
          onSubmit={handleCreatePet}
          className="bg-white border border-[#D0D4CA] rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#1C2420]">
              New Pet Profile
            </h2>
            <button
              type="button"
              onClick={() => setShowAddPet(false)}
              className="text-xs font-medium text-[#5C6660] hover:text-[#1C2420] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Pet Name *</span>
              <input
                type="text"
                required
                value={newPet.name}
                onChange={(e) => setNewPet({ ...newPet, name: e.target.value })}
                placeholder="e.g., Willow"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Species</span>
              <select
                value={newPet.species}
                onChange={(e) =>
                  setNewPet({ ...newPet, species: e.target.value as Species })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] bg-white"
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Breed</span>
              <input
                type="text"
                value={newPet.breed}
                onChange={(e) => setNewPet({ ...newPet, breed: e.target.value })}
                placeholder="e.g., Whippet"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Birth Date</span>
              <input
                type="date"
                value={newPet.birthDate}
                onChange={(e) =>
                  setNewPet({ ...newPet, birthDate: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Age Label</span>
              <input
                type="text"
                value={newPet.ageLabel}
                onChange={(e) =>
                  setNewPet({ ...newPet, ageLabel: e.target.value })
                }
                placeholder="e.g., 2 yrs 4 mos"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Sex & Spay/Neuter</span>
              <input
                type="text"
                value={newPet.sexStatus}
                onChange={(e) =>
                  setNewPet({ ...newPet, sexStatus: e.target.value })
                }
                placeholder="e.g., Female · Spayed"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                value={newPet.weightKg}
                onChange={(e) =>
                  setNewPet({ ...newPet, weightKg: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Microchip ID</span>
              <input
                type="text"
                value={newPet.microchipId}
                onChange={(e) =>
                  setNewPet({ ...newPet, microchipId: e.target.value })
                }
                placeholder="15-digit ISO chip"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Primary Vet Clinic</span>
              <input
                type="text"
                value={newPet.primaryVet}
                onChange={(e) =>
                  setNewPet({ ...newPet, primaryVet: e.target.value })
                }
                placeholder="Clinic name"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Allergies / Sensitivities (comma separated)</span>
              <input
                type="text"
                value={newPet.allergiesText}
                onChange={(e) =>
                  setNewPet({ ...newPet, allergiesText: e.target.value })
                }
                placeholder="e.g., Poultry, Dust mites"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#5C6660]">
              <span>Feeding & Diet Notes</span>
              <input
                type="text"
                value={newPet.dietNotes}
                onChange={(e) =>
                  setNewPet({ ...newPet, dietNotes: e.target.value })
                }
                placeholder="Daily portion & food formula"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPet}
              className="px-5 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
            >
              {savingPet ? 'Saving...' : 'Save Pet Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Multi-Pet Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pets.map((p) => {
          const isSelected = p.id === activePet.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectPet(p.id);
                setEditingProfile(false);
              }}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex items-center gap-4 ${
                isSelected
                  ? 'bg-white border-[#2D6A4F] ring-1 ring-[#2D6A4F]'
                  : 'bg-white border-[#E4E6E0] hover:border-[#D0D4CA]'
              }`}
            >
              <PetAvatar src={p.avatarUrl} name={p.name} sizeClass="w-16 h-16" />
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-semibold text-[#1C2420] truncate">
                    {p.name}
                  </span>
                  {isSelected && (
                    <span className="text-xs font-medium text-[#2D6A4F]">
                      · Selected
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C6660] truncate">
                  {p.species} · {p.breed}
                </p>
                <p className="text-xs text-[#5C6660] font-mono tabular-nums">
                  {p.ageLabel} · {p.weightKg.toFixed(1)} kg
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Pet Complete Dossier */}
      <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-6">
        {/* Identity Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-6 border-b border-[#E4E6E0]">
          <div className="flex items-start sm:items-center gap-5">
            <PetAvatar
              src={activePet.avatarUrl}
              name={activePet.name}
              sizeClass="w-20 h-20 sm:w-24 sm:h-24"
            />
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#5C6660] flex flex-wrap items-center gap-2">
                <span>{activePet.species}</span>
                <span aria-hidden="true">·</span>
                <span>{activePet.breed}</span>
                {activePet.sexStatus && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{activePet.sexStatus}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
                {activePet.name}
              </h2>
              <p className="text-xs text-[#5C6660] font-mono tabular-nums">
                Born {activePet.birthDate} ({activePet.ageLabel}) · Microchip{' '}
                {activePet.microchipId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!editingProfile && (
              <button
                type="button"
                onClick={startEditing}
                className="px-4 py-2 rounded-xl border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] cursor-pointer"
              >
                Edit Pet Details
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('records', activePet.id)}
              className="px-4 py-2 rounded-xl border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] cursor-pointer"
            >
              View Records ({petRecords.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('care-plan', activePet.id)}
              className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-xs font-medium text-white cursor-pointer"
            >
              Open Care Plan
            </button>
          </div>
        </div>

        {/* Full Profile Details or Edit Form */}
        {editingProfile ? (
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Breed</span>
                <input
                  type="text"
                  value={editDraft.breed}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, breed: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Birth Date</span>
                <input
                  type="date"
                  value={editDraft.birthDate}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, birthDate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Age Label</span>
                <input
                  type="text"
                  value={editDraft.ageLabel}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, ageLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Sex & Spay/Neuter Status</span>
                <input
                  type="text"
                  value={editDraft.sexStatus}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, sexStatus: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Weight (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={editDraft.weightKg}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, weightKg: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Target Weight Range</span>
                <input
                  type="text"
                  value={editDraft.targetWeightRange}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      targetWeightRange: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Coat & Markings</span>
                <input
                  type="text"
                  value={editDraft.colorMarkings}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      colorMarkings: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Microchip ID</span>
                <input
                  type="text"
                  value={editDraft.microchipId}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, microchipId: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Pet Insurance Policy</span>
                <input
                  type="text"
                  value={editDraft.insurancePolicy}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      insurancePolicy: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Primary Veterinary Clinic</span>
                <input
                  type="text"
                  value={editDraft.primaryVet}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, primaryVet: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Primary Veterinarian</span>
                <input
                  type="text"
                  value={editDraft.vetDoctor}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, vetDoctor: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Clinic Phone</span>
                <input
                  type="text"
                  value={editDraft.vetPhone}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, vetPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>24h Emergency Hospital</span>
                <input
                  type="text"
                  value={editDraft.emergencyClinic}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      emergencyClinic: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Allergies & Sensitivities (comma separated)</span>
                <input
                  type="text"
                  value={editDraft.allergiesText}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      allergiesText: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Diet & Feeding Instructions</span>
                <textarea
                  rows={3}
                  value={editDraft.dietNotes}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, dietNotes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Behavior & Handling Notes (for sitters & clinic)</span>
                <textarea
                  rows={3}
                  value={editDraft.behaviorNotes}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      behaviorNotes: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-4 py-2 rounded-xl border border-[#E4E6E0] text-xs font-medium text-[#5C6660] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2D6A4F] text-white text-xs font-medium cursor-pointer"
              >
                Save All Details
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
            {/* Column 1: Identity & Physical */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#5C6660] flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-[#2D6A4F]" />
                <span>Physical & Identification</span>
              </h3>
              <dl className="divide-y divide-[#E4E6E0]">
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#5C6660]">Current Weight</dt>
                  <dd className="font-mono tabular-nums font-medium text-[#1C2420]">
                    {activePet.weightKg.toFixed(1)} kg
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#5C6660]">Target Range</dt>
                  <dd className="font-mono tabular-nums text-[#1C2420]">
                    {activePet.targetWeightRange}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#5C6660]">Sex / Status</dt>
                  <dd className="text-[#1C2420] text-right">
                    {activePet.sexStatus || 'Not recorded'}
                  </dd>
                </div>
                <div className="py-2.5 space-y-0.5">
                  <dt className="text-[#5C6660]">Coat & Markings</dt>
                  <dd className="text-[#1C2420]">
                    {activePet.colorMarkings || 'Not recorded'}
                  </dd>
                </div>
                <div className="py-2.5 space-y-0.5">
                  <dt className="text-[#5C6660]">Insurance Policy</dt>
                  <dd className="text-[#1C2420] font-mono text-xs">
                    {activePet.insurancePolicy || 'Not recorded'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Column 2: Veterinary & Emergency */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#5C6660] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#2D6A4F]" />
                <span>Veterinary & Emergency Contacts</span>
              </h3>
              <dl className="divide-y divide-[#E4E6E0]">
                <div className="py-2.5 space-y-0.5">
                  <dt className="text-[#5C6660]">Primary Clinic</dt>
                  <dd className="font-medium text-[#1C2420]">
                    {activePet.primaryVet}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#5C6660]">Primary Vet</dt>
                  <dd className="text-[#1C2420] text-right">
                    {activePet.vetDoctor || 'Not listed'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#5C6660]">Clinic Phone</dt>
                  <dd className="font-mono tabular-nums text-[#1C2420]">
                    {activePet.vetPhone || 'Not added'}
                  </dd>
                </div>
                <div className="py-2.5 space-y-0.5">
                  <dt className="text-[#5C6660]">24h Emergency Hospital</dt>
                  <dd className="text-[#1C2420]">
                    {activePet.emergencyClinic || 'Not added'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Column 3: Diet, Allergies, Handling */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#5C6660]">
                Diet, Allergies & Handling Notes
              </h3>
              <dl className="divide-y divide-[#E4E6E0]">
                <div className="py-2.5 space-y-1">
                  <dt className="text-[#5C6660]">Allergies & Sensitivities</dt>
                  <dd className="text-[#1C2420] font-medium">
                    {activePet.allergies.length > 0
                      ? activePet.allergies.join(' · ')
                      : 'None recorded'}
                  </dd>
                </div>
                <div className="py-2.5 space-y-1">
                  <dt className="text-[#5C6660]">Daily Feeding & Supplements</dt>
                  <dd className="text-[#1C2420] leading-relaxed">
                    {activePet.dietNotes}
                  </dd>
                </div>
                <div className="py-2.5 space-y-1">
                  <dt className="text-[#5C6660]">Behavior & Caregiver Notes</dt>
                  <dd className="text-[#5C6660] leading-relaxed">
                    {activePet.behaviorNotes || 'No special handling notes added.'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </section>

      {/* Complete Clinical Snapshot for This Pet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Medications & Supply for this Pet */}
        <section className="lg:col-span-6 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <div className="flex items-center gap-2">
              <Pill className="w-4 h-4 text-[#2D6A4F]" />
              <h3 className="font-display text-lg font-semibold text-[#1C2420]">
                Active Medications ({petMeds.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('care-plan', activePet.id)}
              className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Manage in Care Plan</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {petMeds.length === 0 ? (
            <p className="text-sm text-[#5C6660]">
              No active medications for {activePet.name}.
            </p>
          ) : (
            <div className="divide-y divide-[#E4E6E0]">
              {petMeds.map((m) => (
                <div key={m.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C2420]">
                      {m.name}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#5C6660]">
                      {m.dosesRemaining}/{m.totalDosesInPack} left
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6660]">
                    {m.dosage} · {m.frequency} ({m.timeSlots.join(', ')}) · {m.purpose}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Weight History for this Pet */}
        <section className="lg:col-span-6 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#2D6A4F]" />
              <h3 className="font-display text-lg font-semibold text-[#1C2420]">
                Weight Trend
              </h3>
            </div>
            <span className="font-mono tabular-nums text-sm font-semibold text-[#1C2420]">
              {activePet.weightKg.toFixed(1)} kg
            </span>
          </div>
          {renderWeightSparkline()}
        </section>

        {/* Vaccinations & Health Records for this Pet */}
        <section className="lg:col-span-6 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2D6A4F]" />
              <h3 className="font-display text-lg font-semibold text-[#1C2420]">
                Vaccinations & Medical History ({petRecords.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('records', activePet.id)}
              className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Full archive</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {petVaccines.length > 0 && (
            <div className="space-y-1.5 pb-2 border-b border-[#E4E6E0]">
              <p className="text-xs font-semibold text-[#5C6660]">
                Latest Vaccinations
              </p>
              {petVaccines.map((v) => (
                <p key={v.id} className="text-xs text-[#1C2420]">
                  <span className="font-mono tabular-nums text-[#5C6660]">
                    {v.date}
                  </span>{' '}
                  · {v.title} — {v.details || v.summary}
                </p>
              ))}
            </div>
          )}
          <div className="divide-y divide-[#E4E6E0]">
            {petRecords.slice(0, 4).map((r) => (
              <div key={r.id} className="py-2.5 space-y-0.5">
                <div className="text-xs text-[#5C6660] font-mono tabular-nums">
                  <span className="capitalize font-sans font-medium text-[#2D6A4F]">
                    {r.category}
                  </span>{' '}
                  · {r.date}
                </div>
                <p className="text-sm font-medium text-[#1C2420]">{r.title}</p>
                <p className="text-xs text-[#5C6660] line-clamp-1">{r.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Next Vet Visit Prep for this Pet */}
        <section className="lg:col-span-6 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#2D6A4F]" />
              <h3 className="font-display text-lg font-semibold text-[#1C2420]">
                Next Visit Preparation
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('records', activePet.id)}
              className="text-xs font-medium text-[#2D6A4F] hover:underline cursor-pointer"
            >
              Edit prep sheet
            </button>
          </div>
          {petPrep ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#5C6660] font-mono tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#2D6A4F]" />
                <span>{petPrep.scheduledDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{petPrep.clinicName}</span>
              </div>
              <p className="text-sm font-semibold text-[#1C2420]">
                {petPrep.visitTitle}
              </p>
              <p className="text-xs text-[#5C6660] leading-relaxed">
                {petPrep.observations}
              </p>
              {petPrep.questions.length > 0 && (
                <ul className="space-y-1 text-xs text-[#1C2420] list-disc pl-4 pt-1">
                  {petPrep.questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#5C6660]">
              No upcoming visit prep drafted for {activePet.name}.
            </p>
          )}
        </section>
      </div>

      {/* Caregiver Permissions Matrix */}
      <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E4E6E0] pb-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#2D6A4F]" />
              <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                Caregiver Permissions for {activePet.name}
              </h2>
            </div>
            <p className="text-xs text-[#5C6660]">
              Control who can view sensitive lab records versus log daily doses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInviteForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Caregiver</span>
          </button>
        </div>

        {/* Role Perspective Preview Switch */}
        <div className="bg-[#F8F8F6] border border-[#E4E6E0] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-[#5C6660]">
            <span className="font-medium text-[#1C2420]">Workspace view role:</span>{' '}
            Preview how privacy boundaries appear for sitters or co-caregivers.
          </div>
          <div className="flex items-center gap-1 p-1 bg-white border border-[#E4E6E0] rounded-lg shrink-0">
            {(['Primary Owner', 'Co-Caregiver', 'Pet Sitter'] as CaregiverRole[]).map(
              (role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => onChangePreviewRole(role)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewRole === role
                      ? 'bg-[#2D6A4F] text-white'
                      : 'text-[#5C6660] hover:text-[#1C2420]'
                  }`}
                >
                  {role}
                </button>
              )
            )}
          </div>
        </div>

        {showInviteForm && (
          <form
            onSubmit={handleInviteCaregiver}
            className="bg-[#F8F8F6] border border-[#E4E6E0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Name</span>
              <input
                type="text"
                required
                value={inviteForm.name}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, name: e.target.value })
                }
                placeholder="Full name"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Email</span>
              <input
                type="email"
                required
                value={inviteForm.email}
                onChange={(e) =>
                  setInviteForm({ ...inviteForm, email: e.target.value })
                }
                placeholder="name@example.com"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Role</span>
              <select
                value={inviteForm.role}
                onChange={(e) =>
                  setInviteForm({
                    ...inviteForm,
                    role: e.target.value as CaregiverRole,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-sm text-[#1C2420]"
              >
                <option value="Co-Caregiver">Co-Caregiver</option>
                <option value="Pet Sitter">Pet Sitter</option>
                <option value="Primary Owner">Primary Owner</option>
              </select>
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2D6A4F] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Grant Access
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E6E0] text-xs font-medium text-[#5C6660]">
                <th className="py-2.5 pr-4">Caregiver</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">
                  View Records
                </th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">
                  Log Doses
                </th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">
                  Edit Plan
                </th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">
                  Consults
                </th>
                <th className="py-2.5 pl-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6E0] text-sm">
              {activePet.caregivers.map((cg) => {
                const permKeys: Array<keyof CaregiverPermissions> = [
                  'viewRecords',
                  'logDoses',
                  'editPlan',
                  'bookConsults',
                ];
                return (
                  <tr key={cg.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#1C2420]">{cg.name}</p>
                      <p className="text-xs text-[#5C6660]">
                        {cg.role} · {cg.email}
                      </p>
                    </td>
                    {permKeys.map((key) => {
                      const enabled = cg.permissions[key];
                      return (
                        <td key={key} className="py-3.5 px-2 text-center">
                          <button
                            type="button"
                            aria-label={`Toggle ${key} for ${cg.name}`}
                            onClick={() =>
                              onUpdateCaregiver(activePet.id, cg.id, {
                                [key]: !enabled,
                              })
                            }
                            className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                              enabled
                                ? 'bg-[#EAF2EE] border-[#2D6A4F] text-[#2D6A4F]'
                                : 'bg-[#F8F8F6] border-[#E4E6E0] text-[#78827C]'
                            }`}
                          >
                            {enabled ? <Check className="w-3.5 h-3.5" /> : '—'}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3.5 pl-2 text-right">
                      {cg.role !== 'Primary Owner' ? (
                        <button
                          type="button"
                          onClick={() => onRemoveCaregiver(activePet.id, cg.id)}
                          aria-label={`Remove ${cg.name}`}
                          className="p-2 text-[#78827C] hover:text-[#B91C1C] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-[#78827C]">Owner</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
