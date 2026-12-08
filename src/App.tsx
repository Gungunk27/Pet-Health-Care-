import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  FileText,
  LayoutDashboard,
  MapPin,
  MessageSquareHeart,
  PawPrint,
} from 'lucide-react';
import { CarePlanView } from './components/CarePlanView';
import { CopilotConsultView } from './components/CopilotConsultView';
import { HealthRecordsView } from './components/HealthRecordsView';
import { MyPetsView } from './components/MyPetsView';
import { NearbyCareView } from './components/NearbyCareView';
import { OverviewView } from './components/OverviewView';
import { PetAvatar } from './components/PetAvatar';
import type {
  CaregiverPermissions,
  CaregiverRole,
  CareTask,
  ConsultRequest,
  HealthRecord,
  MedicationSchedule,
  NavSection,
  PetProfile,
  PlaceCategory,
  VetPrepNote,
  WorkspaceData,
} from './types';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'pets', label: 'My Pets', icon: PawPrint },
  { id: 'records', label: 'Health Records', icon: FileText },
  { id: 'care-plan', label: 'Care Plan', icon: CalendarCheck },
  { id: 'nearby', label: 'Nearby Care', icon: MapPin },
  { id: 'copilot', label: 'Ask Copilot', icon: MessageSquareHeart },
];

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [activePetId, setActivePetId] = useState<string>('pet-milo');
  const [previewRole, setPreviewRole] = useState<CaregiverRole>('Primary Owner');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Global listener for Google Maps Demo Key quota alerts
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/workspace');
      if (!res.ok) throw new Error('Unable to load Pet Care workspace.');
      const data = (await res.json()) as WorkspaceData;
      setWorkspace(data);
      if (data.pets.length > 0) {
        setActivePetId((prev) =>
          data.pets.some((p) => p.id === prev) ? prev : data.pets[0].id
        );
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load workspace.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const handleNavigate = (section: NavSection, petId?: string) => {
    if (petId) setActivePetId(petId);
    setActiveNav(section);
  };

  // Mutation handlers
  const handleAddPet = async (payload: Partial<PetProfile>) => {
    const res = await fetch('/api/pets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const created = (await res.json()) as PetProfile;
    setWorkspace((prev) =>
      prev ? { ...prev, pets: [...prev.pets, created] } : prev
    );
    setActivePetId(created.id);
  };

  const handleUpdatePet = async (
    petId: string,
    payload: Partial<PetProfile>
  ) => {
    const res = await fetch(`/api/pets/${petId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as PetProfile;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            pets: prev.pets.map((p) => (p.id === petId ? updated : p)),
          }
        : prev
    );
  };

  const handleAddCaregiver = async (
    petId: string,
    payload: { name: string; email: string; role: CaregiverRole }
  ) => {
    const res = await fetch(`/api/pets/${petId}/caregivers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const created = await res.json();
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            pets: prev.pets.map((p) =>
              p.id === petId
                ? { ...p, caregivers: [...p.caregivers, created] }
                : p
            ),
          }
        : prev
    );
  };

  const handleUpdateCaregiver = async (
    petId: string,
    caregiverId: string,
    permissions: Partial<CaregiverPermissions>
  ) => {
    const res = await fetch(`/api/pets/${petId}/caregivers/${caregiverId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            pets: prev.pets.map((p) =>
              p.id === petId
                ? {
                    ...p,
                    caregivers: p.caregivers.map((c) =>
                      c.id === caregiverId ? updated : c
                    ),
                  }
                : p
            ),
          }
        : prev
    );
  };

  const handleRemoveCaregiver = async (petId: string, caregiverId: string) => {
    const res = await fetch(`/api/pets/${petId}/caregivers/${caregiverId}`, {
      method: 'DELETE',
    });
    if (!res.ok) return;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            pets: prev.pets.map((p) =>
              p.id === petId
                ? {
                    ...p,
                    caregivers: p.caregivers.filter(
                      (c) => c.id !== caregiverId
                    ),
                  }
                : p
            ),
          }
        : prev
    );
  };

  const handleAddRecord = async (record: Omit<HealthRecord, 'id'>) => {
    const res = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    if (!res.ok) return;
    const created = (await res.json()) as HealthRecord;
    setWorkspace((prev) => {
      if (!prev) return prev;
      const updatedPets =
        created.category === 'weight' && typeof created.numericValue === 'number'
          ? prev.pets.map((p) =>
              p.id === created.petId
                ? { ...p, weightKg: created.numericValue as number }
                : p
            )
          : prev.pets;
      return {
        ...prev,
        pets: updatedPets,
        records: [created, ...prev.records],
      };
    });
  };

  const handleDeleteRecord = async (recordId: string) => {
    const res = await fetch(`/api/records/${recordId}`, { method: 'DELETE' });
    if (!res.ok) return;
    setWorkspace((prev) =>
      prev
        ? { ...prev, records: prev.records.filter((r) => r.id !== recordId) }
        : prev
    );
  };

  const handleToggleMedSlot = async (medId: string, slot: string) => {
    const res = await fetch(`/api/medications/${medId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_slot', slot }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as MedicationSchedule;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            medications: prev.medications.map((m) =>
              m.id === medId ? updated : m
            ),
          }
        : prev
    );
  };

  const handleRequestRefill = async (medId: string) => {
    const res = await fetch(`/api/medications/${medId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'request_refill' }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as MedicationSchedule;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            medications: prev.medications.map((m) =>
              m.id === medId ? updated : m
            ),
          }
        : prev
    );
  };

  const handleRestockMed = async (medId: string) => {
    const res = await fetch(`/api/medications/${medId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'restock' }),
    });
    if (!res.ok) return;
    const updated = (await res.json()) as MedicationSchedule;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            medications: prev.medications.map((m) =>
              m.id === medId ? updated : m
            ),
          }
        : prev
    );
  };

  const handleAddMedication = async (
    med: Omit<MedicationSchedule, 'id' | 'givenTodaySlots'>
  ) => {
    const res = await fetch('/api/medications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(med),
    });
    if (!res.ok) return;
    const created = (await res.json()) as MedicationSchedule;
    setWorkspace((prev) =>
      prev ? { ...prev, medications: [...prev.medications, created] } : prev
    );
  };

  const handleToggleTask = async (taskId: string) => {
    const res = await fetch(`/api/care-tasks/${taskId}`, { method: 'PATCH' });
    if (!res.ok) return;
    const updated = (await res.json()) as CareTask;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            careTasks: prev.careTasks.map((t) =>
              t.id === taskId ? updated : t
            ),
          }
        : prev
    );
  };

  const handleQuickLogToggle = async (petId: string, kind: 'feed' | 'walk') => {
    const res = await fetch('/api/care-tasks/quick-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ petId, kind }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { careTasks: CareTask[] };
    setWorkspace((prev) =>
      prev ? { ...prev, careTasks: data.careTasks } : prev
    );
  };

  const handleAddTask = async (task: {
    petId: string;
    title: string;
    timeLabel: string;
    category: CareTask['category'];
  }) => {
    const res = await fetch('/api/care-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    if (!res.ok) return;
    const created = (await res.json()) as CareTask;
    setWorkspace((prev) =>
      prev ? { ...prev, careTasks: [...prev.careTasks, created] } : prev
    );
  };

  const handleLogWeight = async (weightKg: number, notes: string) => {
    await handleAddRecord({
      petId: activePetId,
      category: 'weight',
      title: notes || 'Home Weigh-In',
      date: new Date().toISOString().slice(0, 10),
      provider: 'Caregiver Scale',
      summary: `Logged weight: ${weightKg.toFixed(1)} kg`,
      details: notes || 'Logged from Care Plan.',
      numericValue: weightKg,
      unit: 'kg',
    });
  };

  const handleSaveVetPrep = async (
    prep: Partial<VetPrepNote> & { id?: string; petId: string }
  ) => {
    if (prep.id) {
      const res = await fetch(`/api/vet-prep/${prep.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prep),
      });
      if (!res.ok) return;
      const updated = (await res.json()) as VetPrepNote;
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              vetPreps: prev.vetPreps.map((v) =>
                v.id === updated.id ? updated : v
              ),
            }
          : prev
      );
    } else {
      const res = await fetch('/api/vet-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prep),
      });
      if (!res.ok) return;
      const created = (await res.json()) as VetPrepNote;
      setWorkspace((prev) =>
        prev ? { ...prev, vetPreps: [created, ...prev.vetPreps] } : prev
      );
    }
  };

  const handleSavePlace = async (place: {
    placeId: string;
    label: string;
    category: PlaceCategory;
    notes?: string;
  }) => {
    const res = await fetch('/api/saved-places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    });
    if (!res.ok) return;
    const created = await res.json();
    setWorkspace((prev) => {
      if (!prev) return prev;
      if (prev.savedPlaces.some((s) => s.placeId === created.placeId)) {
        return prev;
      }
      return { ...prev, savedPlaces: [created, ...prev.savedPlaces] };
    });
  };

  const handleDeleteSavedPlace = async (id: string) => {
    const res = await fetch(`/api/saved-places/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            savedPlaces: prev.savedPlaces.filter((s) => s.id !== id),
          }
        : prev
    );
  };

  const handleSubmitConsult = async (consult: {
    petId: string;
    petName: string;
    topic: string;
    urgency: ConsultRequest['urgency'];
    consultType: ConsultRequest['consultType'];
    symptomsSummary: string;
    preferredWindow: string;
    aiPrepPacket?: string;
  }) => {
    const res = await fetch('/api/consults', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(consult),
    });
    if (!res.ok) return;
    const created = (await res.json()) as ConsultRequest;
    setWorkspace((prev) =>
      prev ? { ...prev, consults: [created, ...prev.consults] } : prev
    );
  };

  const activeNavMeta =
    NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const isPetScopedView =
    activeNav === 'records' ||
    activeNav === 'care-plan' ||
    activeNav === 'nearby' ||
    activeNav === 'copilot';

  const renderBody = () => {
    if (loading) {
      return (
        <div className="space-y-6 animate-pulse">
          <div className="h-32 bg-white border border-[#E4E6E0] rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 h-72 bg-white border border-[#E4E6E0] rounded-2xl" />
            <div className="lg:col-span-5 h-72 bg-white border border-[#E4E6E0] rounded-2xl" />
          </div>
        </div>
      );
    }

    if (loadError || !workspace || workspace.pets.length === 0) {
      return (
        <div className="bg-white border border-[#E4E6E0] rounded-2xl p-8 max-w-lg mx-auto my-12 text-center space-y-4">
          <p className="text-sm text-[#1C2420]">
            {loadError || 'No pet profiles found.'}
          </p>
          <button
            type="button"
            onClick={() => void fetchWorkspace()}
            className="px-4 py-2 rounded-xl bg-[#2D6A4F] text-white text-sm font-medium cursor-pointer"
          >
            Retry loading
          </button>
        </div>
      );
    }

    const activePet =
      workspace.pets.find((p) => p.id === activePetId) ?? workspace.pets[0];
    const petRecords = workspace.records.filter(
      (r) => r.petId === activePet.id
    );
    const petMeds = workspace.medications.filter(
      (m) => m.petId === activePet.id
    );
    const petTasks = workspace.careTasks.filter(
      (t) => t.petId === activePet.id
    );
    const petPrep = workspace.vetPreps.find((v) => v.petId === activePet.id);
    const petConsults = workspace.consults.filter(
      (c) => c.petId === activePet.id
    );

    switch (activeNav) {
      case 'overview':
        return (
          <OverviewView
            pets={workspace.pets}
            records={workspace.records}
            medications={workspace.medications}
            careTasks={workspace.careTasks}
            vetPreps={workspace.vetPreps}
            consults={workspace.consults}
            onToggleMedSlot={handleToggleMedSlot}
            onRequestRefill={handleRequestRefill}
            onToggleTask={handleToggleTask}
            onQuickLogToggle={handleQuickLogToggle}
            onNavigate={handleNavigate}
          />
        );
      case 'pets':
        return (
          <MyPetsView
            pets={workspace.pets}
            records={workspace.records}
            medications={workspace.medications}
            vetPreps={workspace.vetPreps}
            activePetId={activePet.id}
            previewRole={previewRole}
            onChangePreviewRole={setPreviewRole}
            onSelectPet={setActivePetId}
            onNavigate={handleNavigate}
            onAddPet={handleAddPet}
            onUpdatePet={handleUpdatePet}
            onAddCaregiver={handleAddCaregiver}
            onUpdateCaregiver={handleUpdateCaregiver}
            onRemoveCaregiver={handleRemoveCaregiver}
          />
        );
      case 'records':
        return (
          <HealthRecordsView
            key={activePet.id}
            pet={activePet}
            records={petRecords}
            vetPrep={petPrep}
            previewRole={previewRole}
            onAddRecord={handleAddRecord}
            onDeleteRecord={handleDeleteRecord}
            onSaveVetPrep={handleSaveVetPrep}
          />
        );
      case 'care-plan':
        return (
          <CarePlanView
            pet={activePet}
            medications={petMeds}
            careTasks={petTasks}
            records={petRecords}
            onToggleMedSlot={handleToggleMedSlot}
            onRequestRefill={handleRequestRefill}
            onRestockMed={handleRestockMed}
            onAddMedication={handleAddMedication}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddTask}
            onLogWeight={handleLogWeight}
          />
        );
      case 'nearby':
        return (
          <NearbyCareView
            pet={activePet}
            savedPlaces={workspace.savedPlaces}
            onSavePlace={handleSavePlace}
            onDeleteSavedPlace={handleDeleteSavedPlace}
            onNavigate={handleNavigate}
          />
        );
      case 'copilot':
        return (
          <CopilotConsultView
            key={activePet.id}
            pet={activePet}
            consults={petConsults}
            onSubmitConsult={handleSubmitConsult}
          />
        );
    }
  };

  const activePet = workspace?.pets.find((p) => p.id === activePetId);

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#1C2420] flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Clean Navigation Sidebar (no pet list duplicating My Pets) */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-[#E4E6E0] shrink-0">
          <div className="h-16 px-6 flex items-center border-b border-[#E4E6E0]">
            <span className="font-display text-lg font-semibold tracking-tight text-[#1C2420] whitespace-nowrap">
              Pet Care OS
            </span>
          </div>

          <nav className="flex-1 p-4 space-y-1" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#2D6A4F] text-white'
                      : 'text-[#5C6660] hover:bg-[#F1F2EE] hover:text-[#1C2420]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quiet Caregiver Role Footer */}
          <div className="p-4 border-t border-[#E4E6E0] text-xs text-[#5C6660] space-y-1">
            <p className="font-medium text-[#1C2420]">Role: {previewRole}</p>
            <p className="text-[11px] text-[#78827C]">
              Calmer daily records & vet prep
            </p>
          </div>
        </aside>

        {/* Main Workspace Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
          {/* Top Bar */}
          <header className="h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-[#E4E6E0] px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="lg:hidden font-display font-semibold text-[#1C2420] whitespace-nowrap shrink-0">
                Pet Care OS
              </span>
              <span className="lg:hidden text-[#D0D4CA]" aria-hidden="true">
                /
              </span>
              <span className="text-[#5C6660] hidden lg:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-[#D0D4CA] hidden lg:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#1C2420] truncate">
                {activeNavMeta.label}
              </span>
              {isPetScopedView && activePet && (
                <>
                  <span className="text-[#D0D4CA]" aria-hidden="true">
                    /
                  </span>
                  <span className="text-[#2D6A4F] font-medium truncate">
                    {activePet.name}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveNav('copilot')}
                className="px-3.5 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Copilot
              </button>
            </div>
          </header>

          {/* Contextual Pet Switcher ONLY inside pet-scoped views (never on Overview) */}
          {isPetScopedView && workspace && workspace.pets.length > 0 && (
            <div className="px-4 sm:px-8 py-2.5 bg-white border-b border-[#E4E6E0] flex items-center justify-between gap-4 overflow-x-auto no-print">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#5C6660] whitespace-nowrap mr-1">
                  Viewing pet:
                </span>
                {workspace.pets.map((pet) => {
                  const selected = pet.id === activePetId;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setActivePetId(pet.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#EAF2EE] text-[#2D6A4F] border border-[#B7D7C6]'
                          : 'bg-[#F8F8F6] text-[#5C6660] border border-[#E4E6E0] hover:text-[#1C2420]'
                      }`}
                    >
                      <PetAvatar
                        src={pet.avatarUrl}
                        name={pet.name}
                        sizeClass="w-5 h-5"
                      />
                      <span>{pet.name}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setActiveNav('pets')}
                className="text-xs font-medium text-[#2D6A4F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Full profile in My Pets
              </button>
            </div>
          )}

          {/* Main Content Viewport */}
          <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
            {renderBody()}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation (<= 15% viewport height) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E6E0] grid grid-cols-6 h-16"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          const shortLabel =
            item.label === 'Health Records'
              ? 'Records'
              : item.label === 'Ask Copilot'
              ? 'Copilot'
              : item.label === 'Nearby Care'
              ? 'Nearby'
              : item.label === 'Care Plan'
              ? 'Plan'
              : item.label === 'My Pets'
              ? 'Pets'
              : item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium cursor-pointer ${
                active ? 'text-[#2D6A4F]' : 'text-[#5C6660]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="truncate max-w-[56px]">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
