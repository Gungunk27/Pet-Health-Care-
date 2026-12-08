import { useState } from 'react';
import { Check, PackageCheck, Pill, Plus, RefreshCw, Scale } from 'lucide-react';
import type {
  CareTask,
  HealthRecord,
  MedicationSchedule,
  PetProfile,
} from '../types';

interface CarePlanViewProps {
  pet: PetProfile;
  medications: MedicationSchedule[];
  careTasks: CareTask[];
  records: HealthRecord[];
  onToggleMedSlot: (medId: string, slot: string) => Promise<void>;
  onRequestRefill: (medId: string) => Promise<void>;
  onRestockMed: (medId: string) => Promise<void>;
  onAddMedication: (med: Omit<MedicationSchedule, 'id' | 'givenTodaySlots'>) => Promise<void>;
  onToggleTask: (taskId: string) => Promise<void>;
  onAddTask: (task: {
    petId: string;
    title: string;
    timeLabel: string;
    category: CareTask['category'];
  }) => Promise<void>;
  onLogWeight: (weightKg: number, notes: string) => Promise<void>;
}

export function CarePlanView({
  pet,
  medications,
  careTasks,
  records,
  onToggleMedSlot,
  onRequestRefill,
  onRestockMed,
  onAddMedication,
  onToggleTask,
  onAddTask,
  onLogWeight,
}: CarePlanViewProps) {
  const [showAddMed, setShowAddMed] = useState(false);
  const [medDraft, setMedDraft] = useState({
    name: '',
    dosage: '',
    frequency: 'Once daily',
    timeSlotsText: '08:00',
    purpose: '',
    prescriber: pet.primaryVet,
    dosesRemaining: '30',
    totalDosesInPack: '30',
    refillThreshold: '7',
    pharmacy: `${pet.primaryVet} Pharmacy`,
  });

  const [newTask, setNewTask] = useState({
    title: '',
    timeLabel: '08:00',
    category: 'Feeding' as CareTask['category'],
  });

  const [weightInput, setWeightInput] = useState('');
  const [weightNote, setWeightNote] = useState('');

  const weightRecords = records
    .filter((r) => r.category === 'weight' && typeof r.numericValue === 'number')
    .sort((a, b) => b.date.localeCompare(a.date));

  const vaccineRecords = records
    .filter((r) => r.category === 'vaccination')
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleCreateMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medDraft.name.trim() || !medDraft.dosage.trim()) return;
    const slots = medDraft.timeSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await onAddMedication({
      petId: pet.id,
      name: medDraft.name.trim(),
      dosage: medDraft.dosage.trim(),
      frequency: medDraft.frequency.trim(),
      timeSlots: slots.length > 0 ? slots : ['08:00'],
      purpose: medDraft.purpose.trim() || 'Daily care',
      prescriber: medDraft.prescriber.trim(),
      dosesRemaining: Number(medDraft.dosesRemaining) || 30,
      totalDosesInPack: Number(medDraft.totalDosesInPack) || 30,
      refillThreshold: Number(medDraft.refillThreshold) || 7,
      pharmacy: medDraft.pharmacy.trim(),
    });
    setMedDraft({
      name: '',
      dosage: '',
      frequency: 'Once daily',
      timeSlotsText: '08:00',
      purpose: '',
      prescriber: pet.primaryVet,
      dosesRemaining: '30',
      totalDosesInPack: '30',
      refillThreshold: '7',
      pharmacy: `${pet.primaryVet} Pharmacy`,
    });
    setShowAddMed(false);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    await onAddTask({
      petId: pet.id,
      title: newTask.title.trim(),
      timeLabel: newTask.timeLabel.trim() || 'Daily',
      category: newTask.category,
    });
    setNewTask({ title: '', timeLabel: '08:00', category: 'Feeding' });
  };

  const handleCreateWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!val || Number.isNaN(val)) return;
    await onLogWeight(val, weightNote.trim());
    setWeightInput('');
    setWeightNote('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
            {pet.name}&rsquo;s Care Plan
          </h1>
          <p className="text-sm text-[#5C6660] mt-1">
            Medication dosing windows, supply refill tracking, weight logs, and daily care habits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddMed((prev) => !prev)}
          className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Medication</span>
        </button>
      </div>

      {/* Add Medication Drawer */}
      {showAddMed && (
        <form
          onSubmit={handleCreateMed}
          className="bg-white border border-[#D0D4CA] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#1C2420]">
              New Medication Schedule
            </h2>
            <button
              type="button"
              onClick={() => setShowAddMed(false)}
              className="text-xs font-medium text-[#5C6660] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Medication Name *</span>
              <input
                type="text"
                required
                value={medDraft.name}
                onChange={(e) => setMedDraft({ ...medDraft, name: e.target.value })}
                placeholder="e.g., Gabapentin"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Dosage *</span>
              <input
                type="text"
                required
                value={medDraft.dosage}
                onChange={(e) =>
                  setMedDraft({ ...medDraft, dosage: e.target.value })
                }
                placeholder="e.g., 100 mg · 1 capsule"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Frequency</span>
              <input
                type="text"
                value={medDraft.frequency}
                onChange={(e) =>
                  setMedDraft({ ...medDraft, frequency: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Time Slots (comma separated)</span>
              <input
                type="text"
                value={medDraft.timeSlotsText}
                onChange={(e) =>
                  setMedDraft({ ...medDraft, timeSlotsText: e.target.value })
                }
                placeholder="08:00, 20:00"
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Doses Remaining / Pack Size</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={medDraft.dosesRemaining}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, dosesRemaining: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono tabular-nums"
                />
                <input
                  type="number"
                  value={medDraft.totalDosesInPack}
                  onChange={(e) =>
                    setMedDraft({ ...medDraft, totalDosesInPack: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono tabular-nums"
                />
              </div>
            </label>
            <label className="space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Pharmacy</span>
              <input
                type="text"
                value={medDraft.pharmacy}
                onChange={(e) =>
                  setMedDraft({ ...medDraft, pharmacy: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
            <span>Purpose / Administration Note</span>
            <input
              type="text"
              value={medDraft.purpose}
              onChange={(e) =>
                setMedDraft({ ...medDraft, purpose: e.target.value })
              }
              placeholder="Give with meal or 1 hr before stressful car rides"
              className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2D6A4F] text-white text-sm font-medium cursor-pointer"
            >
              Save Schedule
            </button>
          </div>
        </form>
      )}

      {/* Medication & Refill Tracking Grid */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-[#2D6A4F]" />
          <h2 className="font-display text-xl font-semibold text-[#1C2420]">
            Medication Schedules & Refill Supply
          </h2>
        </div>

        {medications.length === 0 ? (
          <div className="bg-white border border-[#E4E6E0] rounded-2xl p-6 text-sm text-[#5C6660]">
            No active medications for {pet.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {medications.map((med) => {
              const pct = Math.min(
                100,
                Math.round((med.dosesRemaining / Math.max(1, med.totalDosesInPack)) * 100)
              );
              const lowSupply = med.dosesRemaining <= med.refillThreshold;

              return (
                <div
                  key={med.id}
                  className="bg-white border border-[#E4E6E0] rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-[#1C2420]">
                          {med.name}
                        </h3>
                        <p className="text-xs text-[#5C6660] mt-0.5">
                          <span className="font-mono tabular-nums text-[#1C2420] font-medium">
                            {med.dosage}
                          </span>{' '}
                          · {med.frequency}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap ${
                          lowSupply ? 'text-[#B45309]' : 'text-[#15803D]'
                        }`}
                      >
                        {lowSupply ? 'Refill needed' : 'Supply nominal'}
                      </span>
                    </div>

                    <p className="text-sm text-[#5C6660]">{med.purpose}</p>

                    <div className="flex flex-wrap items-center gap-2">
                      {med.timeSlots.map((slot) => {
                        const given = med.givenTodaySlots.includes(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => onToggleMedSlot(med.id, slot)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium font-mono tabular-nums flex items-center gap-1.5 transition-colors cursor-pointer ${
                              given
                                ? 'bg-[#EAF2EE] border border-[#2D6A4F] text-[#2D6A4F]'
                                : 'bg-[#F8F8F6] hover:bg-[#F1F2EE] border border-[#E4E6E0] text-[#1C2420]'
                            }`}
                          >
                            {given && <Check className="w-3.5 h-3.5" />}
                            <span>{given ? `Given ${slot}` : `Mark Given (${slot})`}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Supply & Refill Tracker */}
                  <div className="pt-4 border-t border-[#E4E6E0] space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#5C6660]">{med.pharmacy}</span>
                      <span className="font-mono tabular-nums font-medium text-[#1C2420]">
                        {med.dosesRemaining} / {med.totalDosesInPack} doses left
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F1F2EE] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          lowSupply ? 'bg-[#D97706]' : 'bg-[#2D6A4F]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#78827C]">
                        Prescribed by {med.prescriber}
                      </span>
                      <div className="flex items-center gap-2">
                        {med.refillRequested ? (
                          <span className="text-xs font-medium text-[#B45309]">
                            Refill requested
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestRefill(med.id)}
                            className="px-3 py-1.5 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Request Refill</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRestockMed(med.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#2D6A4F] flex items-center gap-1 cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Restock</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Weight Tracking & Daily Care Routine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weight Log */}
        <section className="lg:col-span-6 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-4">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#2D6A4F]" />
              <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                Weight History
              </h2>
            </div>
            <span className="text-xs text-[#5C6660] font-mono tabular-nums">
              Target: {pet.targetWeightRange}
            </span>
          </div>

          <form
            onSubmit={handleCreateWeight}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="number"
              step="0.1"
              required
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="Weight (kg)"
              className="w-full sm:w-32 px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono tabular-nums"
            />
            <input
              type="text"
              value={weightNote}
              onChange={(e) => setWeightNote(e.target.value)}
              placeholder="Scale note (e.g., Home morning weigh-in)"
              className="flex-1 px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2D6A4F] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log Weight
            </button>
          </form>

          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E4E6E0] text-xs font-medium text-[#5C6660]">
                <th className="py-2">Date</th>
                <th className="py-2">Context</th>
                <th className="py-2 text-right">Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6E0]">
              {weightRecords.map((w) => (
                <tr key={w.id}>
                  <td className="py-2.5 font-mono tabular-nums text-xs text-[#5C6660]">
                    {w.date}
                  </td>
                  <td className="py-2.5 text-[#1C2420]">{w.title}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#1C2420]">
                    {w.numericValue?.toFixed(1)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Daily Habits + Vaccine Snapshot */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#1C2420] border-b border-[#E4E6E0] pb-3">
              Daily Feeding & Care Routine
            </h2>

            <ul className="divide-y divide-[#E4E6E0]">
              {careTasks.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onToggleTask(t.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          t.completedToday
                            ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                            : 'bg-white border-[#D0D4CA]'
                        }`}
                      >
                        {t.completedToday && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          t.completedToday
                            ? 'line-through text-[#78827C]'
                            : 'text-[#1C2420]'
                        }`}
                      >
                        {t.title}
                      </span>
                    </div>
                    <span className="text-xs text-[#5C6660] font-mono tabular-nums whitespace-nowrap shrink-0">
                      {t.category} · {t.timeLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <form
              onSubmit={handleCreateTask}
              className="pt-2 border-t border-[#E4E6E0] flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={newTask.title}
                onChange={(e) =>
                  setNewTask({ ...newTask, title: e.target.value })
                }
                placeholder="Add daily routine task..."
                className="flex-1 px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
              />
              <select
                value={newTask.category}
                onChange={(e) =>
                  setNewTask({
                    ...newTask,
                    category: e.target.value as CareTask['category'],
                  })
                }
                className="px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-xs text-[#1C2420]"
              >
                <option value="Feeding">Feeding</option>
                <option value="Exercise">Exercise</option>
                <option value="Hygiene">Hygiene</option>
                <option value="Observation">Observation</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] cursor-pointer"
              >
                Add
              </button>
            </form>
          </section>

          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#1C2420] border-b border-[#E4E6E0] pb-3">
              Saved Vaccination Records
            </h2>
            {vaccineRecords.length === 0 ? (
              <p className="text-sm text-[#5C6660]">
                No vaccination entries saved yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E6E0]">
                {vaccineRecords.map((v) => (
                  <div key={v.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#5C6660] font-mono tabular-nums">
                      <span>{v.date}</span>
                      <span>{v.provider}</span>
                    </div>
                    <p className="text-sm font-medium text-[#1C2420]">{v.title}</p>
                    <p className="text-xs text-[#5C6660]">{v.details || v.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
