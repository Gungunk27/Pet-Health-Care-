import { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Footprints,
  MapPin,
  MessageSquareHeart,
  Pill,
  Stethoscope,
  Utensils,
  Video,
} from 'lucide-react';
import type {
  CareTask,
  ConsultRequest,
  HealthRecord,
  MedicationSchedule,
  NavSection,
  PetProfile,
  VetPrepNote,
} from '../types';

interface OverviewViewProps {
  pets: PetProfile[];
  records: HealthRecord[];
  medications: MedicationSchedule[];
  careTasks: CareTask[];
  vetPreps: VetPrepNote[];
  consults: ConsultRequest[];
  onToggleMedSlot: (medId: string, slot: string) => void;
  onRequestRefill: (medId: string) => void;
  onToggleTask: (taskId: string) => void;
  onQuickLogToggle: (petId: string, kind: 'feed' | 'walk') => Promise<void> | void;
  onNavigate: (section: NavSection, petId?: string) => void;
}

export function OverviewView({
  pets,
  records,
  medications,
  careTasks,
  vetPreps,
  consults,
  onToggleMedSlot,
  onRequestRefill,
  onToggleTask,
  onQuickLogToggle,
  onNavigate,
}: OverviewViewProps) {
  const [pendingQuickKey, setPendingQuickKey] = useState<string | null>(null);

  const handleQuickToggle = async (petId: string, kind: 'feed' | 'walk') => {
    const key = `${petId}:${kind}`;
    if (pendingQuickKey === key) return;
    setPendingQuickKey(key);
    try {
      await onQuickLogToggle(petId, kind);
    } finally {
      setPendingQuickKey((prev) => (prev === key ? null : prev));
    }
  };
  const petNameById: Record<string, string> = {};
  pets.forEach((p) => {
    petNameById[p.id] = p.name;
  });

  const totalDoseSlots = medications.reduce(
    (sum, m) => sum + m.timeSlots.length,
    0
  );
  const completedDoseSlots = medications.reduce(
    (sum, m) => sum + m.givenTodaySlots.length,
    0
  );

  const lowSupplyMeds = medications.filter(
    (m) => m.dosesRemaining <= m.refillThreshold
  );

  const completedTasksCount = careTasks.filter((t) => t.completedToday).length;

  const recentRecords = [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const upcomingPreps = [...vetPreps].sort((a, b) =>
    a.scheduledDate.localeCompare(b.scheduledDate)
  );

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-8">
      {/* Calm Household Overview Header (no pet profile cards here) */}
      <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#5C6660] font-mono tabular-nums">
            {todayLabel} · Household Care Summary
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420] tracking-tight">
            Today&rsquo;s Care Overview
          </h1>
          <p className="text-sm text-[#5C6660] max-w-2xl">
            Combined medication schedule, daily routine progress, refill reminders, and upcoming veterinary preparations across your household.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className="px-4 py-2.5 rounded-xl border border-[#E4E6E0] bg-white hover:bg-[#F1F2EE] text-sm font-medium text-[#1C2420] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Prepare Vet Visit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('copilot')}
            className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <MessageSquareHeart className="w-4 h-4" />
            <span>Ask Records Copilot</span>
          </button>
        </div>
      </section>

      {/* 4-Column Household Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E6E0] rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C6660]">Doses Logged Today</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#1C2420]">
            {completedDoseSlots} / {totalDoseSlots}
          </p>
          <p className="text-xs text-[#78827C]">
            Across {medications.length} active schedules
          </p>
        </div>

        <div className="bg-white border border-[#E4E6E0] rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C6660]">Refill Reminders</p>
          <p
            className={`font-mono tabular-nums text-2xl font-semibold ${
              lowSupplyMeds.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
            }`}
          >
            {lowSupplyMeds.length}
          </p>
          <p className="text-xs text-[#78827C]">
            {lowSupplyMeds.length > 0
              ? 'Medications below threshold'
              : 'All supplies nominal'}
          </p>
        </div>

        <div className="bg-white border border-[#E4E6E0] rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C6660]">Daily Routine</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#1C2420]">
            {completedTasksCount} / {careTasks.length}
          </p>
          <p className="text-xs text-[#78827C]">Feeding & care tasks done</p>
        </div>

        <div className="bg-white border border-[#E4E6E0] rounded-2xl p-5 space-y-1">
          <p className="text-xs font-medium text-[#5C6660]">Visits & Consults</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#1C2420]">
            {upcomingPreps.length + consults.length}
          </p>
          <p className="text-xs text-[#78827C]">
            {upcomingPreps.length} visit prep · {consults.length} online consult
          </p>
        </div>
      </section>

      {/* Refill Alert Banner */}
      {lowSupplyMeds.length > 0 && (
        <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#92400E]">
              Supply refill needed
            </p>
            <p className="text-xs text-[#78350F]">
              {lowSupplyMeds
                .map(
                  (m) =>
                    `${petNameById[m.petId] ?? 'Pet'}: ${m.name} (${m.dosesRemaining} doses left · ${m.pharmacy})`
                )
                .join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {lowSupplyMeds.map((m) =>
              m.refillRequested ? (
                <span
                  key={m.id}
                  className="text-xs font-medium text-[#92400E] whitespace-nowrap"
                >
                  Refill requested ({m.name})
                </span>
              ) : (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onRequestRefill(m.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#92400E] hover:bg-[#78350F] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Request {m.name} Refill
                </button>
              )
            )}
          </div>
        </section>
      )}

      {/* Quick Log Widget: Daily Feed & Daily Walk toggles per pet */}
      {pets.length > 0 && (
        <section
          aria-label="Quick Log"
          className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#E4E6E0]">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#2D6A4F]" />
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Quick Log
                </h2>
              </div>
              <p className="text-xs text-[#5C6660]">
                Toggle today&rsquo;s Daily Feed or Daily Walk status directly — synced with each pet&rsquo;s Care Plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              <span>Full care plans</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {pets.map((pet) => {
              const feedTasks = careTasks.filter(
                (t) => t.petId === pet.id && t.category === 'Feeding'
              );
              const feedDoneCount = feedTasks.filter((t) => t.completedToday).length;
              const feedAllDone =
                feedTasks.length > 0 && feedDoneCount === feedTasks.length;
              const feedPartial =
                feedTasks.length > 1 && feedDoneCount > 0 && !feedAllDone;

              const walkTasks = careTasks.filter(
                (t) => t.petId === pet.id && t.category === 'Exercise'
              );
              const walkDoneCount = walkTasks.filter((t) => t.completedToday).length;
              const walkAllDone =
                walkTasks.length > 0 && walkDoneCount === walkTasks.length;
              const walkPartial =
                walkTasks.length > 1 && walkDoneCount > 0 && !walkAllDone;

              const completedActions =
                (feedAllDone ? 1 : 0) + (walkAllDone ? 1 : 0);

              return (
                <div
                  key={pet.id}
                  className="bg-[#F8F8F6] border border-[#E4E6E0] rounded-xl p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1C2420] truncate">
                      {pet.name}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${
                        completedActions === 2
                          ? 'text-[#2D6A4F] font-medium'
                          : 'text-[#5C6660]'
                      }`}
                    >
                      {completedActions}/2 logged
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={feedAllDone}
                      disabled={pendingQuickKey === `${pet.id}:feed`}
                      onClick={() => void handleQuickToggle(pet.id, 'feed')}
                      className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                        feedAllDone
                          ? 'bg-[#EAF2EE] text-[#2D6A4F] border border-[#B7D7C6]'
                          : feedPartial
                          ? 'bg-white text-[#2D6A4F] border border-[#B7D7C6] hover:bg-[#F1F2EE]'
                          : 'bg-white hover:bg-[#F1F2EE] text-[#1C2420] border border-[#E4E6E0]'
                      }`}
                    >
                      {feedAllDone ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Utensils className="w-3.5 h-3.5 text-[#5C6660] shrink-0" />
                      )}
                      <span>
                        Daily Feed
                        {feedPartial
                          ? ` (${feedDoneCount}/${feedTasks.length})`
                          : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={walkAllDone}
                      disabled={pendingQuickKey === `${pet.id}:walk`}
                      onClick={() => void handleQuickToggle(pet.id, 'walk')}
                      className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                        walkAllDone
                          ? 'bg-[#EAF2EE] text-[#2D6A4F] border border-[#B7D7C6]'
                          : walkPartial
                          ? 'bg-white text-[#2D6A4F] border border-[#B7D7C6] hover:bg-[#F1F2EE]'
                          : 'bg-white hover:bg-[#F1F2EE] text-[#1C2420] border border-[#E4E6E0]'
                      }`}
                    >
                      {walkAllDone ? (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Footprints className="w-3.5 h-3.5 text-[#5C6660] shrink-0" />
                      )}
                      <span>
                        Daily Walk
                        {walkPartial
                          ? ` (${walkDoneCount}/${walkTasks.length})`
                          : ''}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main 2-Column Household Action Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Combined Medication Queue & Daily Routine */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E6E0]">
              <div className="flex items-center gap-2.5">
                <Pill className="w-4 h-4 text-[#2D6A4F]" />
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Medication Queue Today
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open care plans</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {medications.length === 0 ? (
              <p className="py-6 text-sm text-[#5C6660]">
                No medications scheduled right now.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E6E0]">
                {medications.map((med) => {
                  const low = med.dosesRemaining <= med.refillThreshold;
                  const petName = petNameById[med.petId] ?? 'Pet';
                  return (
                    <div
                      key={med.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6660]">
                          <span className="font-semibold text-[#2D6A4F]">
                            {petName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{med.frequency}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {med.dosage}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#1C2420]">
                          {med.name}
                        </p>
                        <p
                          className={`text-xs font-mono tabular-nums ${
                            low ? 'text-[#B45309] font-medium' : 'text-[#5C6660]'
                          }`}
                        >
                          {med.dosesRemaining}/{med.totalDosesInPack} doses remaining
                          {low ? ' · Refill needed' : ''}
                          {med.lastGivenAt ? ` · Last: ${med.lastGivenAt}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {med.timeSlots.map((slot) => {
                          const given = med.givenTodaySlots.includes(slot);
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => onToggleMedSlot(med.id, slot)}
                              className={`px-3.5 py-2 rounded-lg text-xs font-medium font-mono tabular-nums flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                given
                                  ? 'bg-[#EAF2EE] text-[#2D6A4F] border border-[#B7D7C6]'
                                  : 'bg-[#F8F8F6] hover:bg-[#F1F2EE] text-[#1C2420] border border-[#E4E6E0]'
                              }`}
                            >
                              {given && <Check className="w-3.5 h-3.5" />}
                              <span>{given ? `Given ${slot}` : `Give ${slot}`}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E4E6E0]">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Daily Routine Checklist
                </h2>
                <p className="text-xs text-[#5C6660] mt-0.5 tabular-nums">
                  {completedTasksCount} of {careTasks.length} completed across household
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="text-xs font-medium text-[#2D6A4F] hover:underline flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Manage tasks</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {careTasks.length === 0 ? (
              <p className="py-6 text-sm text-[#5C6660]">
                No daily routine tasks scheduled.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E6E0]">
                {careTasks.map((task) => {
                  const petName = petNameById[task.petId] ?? 'Pet';
                  return (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F8F8F6] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              task.completedToday
                                ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                                : 'bg-white border-[#D0D4CA]'
                            }`}
                          >
                            {task.completedToday && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span
                            className={`text-sm truncate ${
                              task.completedToday
                                ? 'line-through text-[#78827C]'
                                : 'text-[#1C2420]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <span className="text-xs text-[#5C6660] font-mono tabular-nums whitespace-nowrap shrink-0">
                          <span className="font-sans font-medium text-[#2D6A4F]">
                            {petName}
                          </span>{' '}
                          · {task.category} · {task.timeLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right 5 Columns: Upcoming Appointments, Recent Records, Nearby Map */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Vet Visits & Online Consults */}
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E4E6E0]">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-[#2D6A4F]" />
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Upcoming Vet Visits & Consults
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('records')}
                className="text-xs font-medium text-[#2D6A4F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Visit prep
              </button>
            </div>

            <div className="divide-y divide-[#E4E6E0]">
              {upcomingPreps.map((prep) => (
                <div key={prep.id} className="py-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#5C6660] font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#2D6A4F]" />
                    <span>{prep.scheduledDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans font-medium text-[#2D6A4F]">
                      {petNameById[prep.petId] ?? 'Pet'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('records', prep.petId)}
                    className="text-sm font-semibold text-[#1C2420] hover:text-[#2D6A4F] text-left cursor-pointer"
                  >
                    {prep.visitTitle}
                  </button>
                  <p className="text-xs text-[#5C6660]">
                    {prep.clinicName} · {prep.questions.length} questions drafted
                  </p>
                </div>
              ))}

              {consults.slice(0, 2).map((c) => (
                <div key={c.id} className="py-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#5C6660] font-mono tabular-nums">
                    <Video className="w-3.5 h-3.5 text-[#2D6A4F]" />
                    <span>{c.consultType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans font-medium text-[#2D6A4F]">
                      {c.petName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{c.status}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('copilot', c.petId)}
                    className="text-sm font-semibold text-[#1C2420] hover:text-[#2D6A4F] text-left cursor-pointer"
                  >
                    {c.topic}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Household Records Feed */}
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E4E6E0]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2D6A4F]" />
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Recent Health Log
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('records')}
                className="text-xs font-medium text-[#2D6A4F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                All records ({records.length})
              </button>
            </div>
            <div className="divide-y divide-[#E4E6E0]">
              {recentRecords.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => onNavigate('records', rec.petId)}
                  className="w-full text-left py-3 space-y-1 hover:bg-[#F8F8F6] px-2 -mx-2 rounded-lg transition-colors cursor-pointer block"
                >
                  <div className="text-xs text-[#5C6660] font-mono tabular-nums flex items-center gap-2">
                    <span className="font-sans font-semibold text-[#2D6A4F]">
                      {petNameById[rec.petId] ?? 'Pet'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-sans">{rec.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.date}</span>
                  </div>
                  <p className="text-sm font-medium text-[#1C2420]">{rec.title}</p>
                  <p className="text-xs text-[#5C6660] line-clamp-1">{rec.summary}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Nearby Care & Pet-Friendly Zones */}
          <section className="bg-[#F1F2EE] border border-[#E4E6E0] rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1C2420]">
                <MapPin className="w-4 h-4 text-[#2D6A4F]" />
                <span>Nearby Care & Pet-Friendly Zones</span>
              </div>
              <p className="text-xs text-[#5C6660]">
                Explore nearby vet doctors, dog-friendly cafes, parks, and pet supply shops.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('nearby')}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#D0D4CA] hover:bg-[#F8F8F6] text-xs font-medium text-[#1C2420] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Map
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
