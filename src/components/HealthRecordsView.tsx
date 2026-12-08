import { useState } from 'react';
import {
  Check,
  FileText,
  Lock,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CaregiverRole,
  HealthRecord,
  PetProfile,
  RecordAttachment,
  RecordCategory,
  VetPrepNote,
  VisitPrepBrief,
} from '../types';

interface HealthRecordsViewProps {
  pet: PetProfile;
  records: HealthRecord[];
  vetPrep?: VetPrepNote;
  previewRole: CaregiverRole;
  onAddRecord: (record: Omit<HealthRecord, 'id'>) => Promise<void>;
  onDeleteRecord: (recordId: string) => Promise<void>;
  onSaveVetPrep: (prep: Partial<VetPrepNote> & { id?: string; petId: string }) => Promise<void>;
}

const CATEGORIES: Array<{ id: 'all' | RecordCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'visit', label: 'Visits' },
  { id: 'vaccination', label: 'Vaccinations' },
  { id: 'medication', label: 'Medication' },
  { id: 'lab', label: 'Lab' },
  { id: 'weight', label: 'Weight' },
];

export function HealthRecordsView({
  pet,
  records,
  vetPrep,
  previewRole,
  onAddRecord,
  onDeleteRecord,
  onSaveVetPrep,
}: HealthRecordsViewProps) {
  const [activeTab, setActiveTab] = useState<'archive' | 'visit-prep'>('archive');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | RecordCategory>('all');
  const [selectedRecord, setSelectedRecord] = useState<HealthRecord | null>(null);

  // Upload / Add Record Modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<RecordAttachment | undefined>();
  const [draft, setDraft] = useState({
    title: '',
    category: 'visit' as RecordCategory,
    date: new Date().toISOString().slice(0, 10),
    provider: pet.primaryVet,
    summary: '',
    details: '',
    numericValue: '',
  });
  const [savingRecord, setSavingRecord] = useState(false);

  // Vet-Visit Prep state
  const [prepDraft, setPrepDraft] = useState({
    visitTitle: vetPrep?.visitTitle || `${pet.name} Vet Check-in`,
    scheduledDate: vetPrep?.scheduledDate || new Date().toISOString().slice(0, 10),
    clinicName: vetPrep?.clinicName || pet.primaryVet,
    observations: vetPrep?.observations || '',
    questions: vetPrep?.questions || [],
    checklist: vetPrep?.checklist || [
      { id: 'c1', label: 'Current medication list verified', done: false },
      { id: 'c2', label: 'Recent stool/appetite notes updated', done: false },
    ],
  });
  const [newQuestion, setNewQuestion] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [generatingBrief, setGeneratingBrief] = useState(false);
  const [brief, setBrief] = useState<VisitPrepBrief | null>(null);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [savingPrep, setSavingPrep] = useState(false);

  // Role-based permission check (Pet Sitter has viewRecords: false by default)
  const matchingCaregiver = pet.caregivers.find((c) => c.role === previewRole);
  const canViewRecords = matchingCaregiver ? matchingCaregiver.permissions.viewRecords : true;

  if (!canViewRecords) {
    return (
      <div className="bg-white border border-[#E4E6E0] rounded-2xl p-10 text-center max-w-xl mx-auto my-8 space-y-3">
        <div className="w-11 h-11 rounded-xl bg-[#F1F2EE] text-[#5C6660] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-semibold text-[#1C2420]">
          Medical records are restricted for {previewRole}
        </h2>
        <p className="text-sm text-[#5C6660] leading-relaxed">
          {pet.name}&rsquo;s caregiver permissions currently limit {previewRole} access to daily dose logging and care tasks. A Primary Owner can adjust this in My Pets.
        </p>
      </div>
    );
  }

  const filteredRecords = records
    .filter((rec) => {
      if (filter !== 'all' && rec.category !== filter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.details.toLowerCase().includes(q) ||
        rec.provider.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleFileSelected = async (file: File) => {
    setParseError(null);
    const reader = new FileReader();

    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const isText = file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.csv');

      let textContent = '';
      if (isText) {
        textContent = await file.text();
      }

      const nextAttachment: RecordAttachment = {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        dataUrl: file.size < 2_500_000 ? dataUrl : undefined,
        extractedNotes: textContent ? textContent.slice(0, 600) : undefined,
      };
      setAttachment(nextAttachment);

      // Offer automatic Gemini extraction for images, PDFs, and text documents
      if (
        file.type.startsWith('image/') ||
        file.type === 'application/pdf' ||
        isText
      ) {
        setParsingFile(true);
        try {
          const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : undefined;
          const res = await fetch('/api/copilot/parse-record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: file.name,
              mimeType: file.type || 'text/plain',
              base64Data: !isText ? base64Data : undefined,
              textContent: isText ? textContent : undefined,
            }),
          });
          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || 'Could not extract file details.');
          }
          const extracted = (await res.json()) as {
            title?: string;
            category?: RecordCategory;
            date?: string;
            provider?: string;
            summary?: string;
            details?: string;
          };
          const validCats: RecordCategory[] = [
            'visit',
            'vaccination',
            'medication',
            'lab',
            'weight',
          ];
          setDraft((prev) => ({
            ...prev,
            title: extracted.title || prev.title || file.name,
            category: validCats.includes(extracted.category as RecordCategory)
              ? (extracted.category as RecordCategory)
              : prev.category,
            date: extracted.date || prev.date,
            provider: extracted.provider || prev.provider,
            summary: extracted.summary || prev.summary,
            details: extracted.details || prev.details,
          }));
          setAttachment({
            ...nextAttachment,
            extractedNotes: extracted.summary || nextAttachment.extractedNotes,
          });
        } catch (err) {
          setParseError(
            err instanceof Error
              ? err.message
              : 'File attached; enter record details manually below.'
          );
        } finally {
          setParsingFile(false);
        }
      }
    };

    reader.readAsDataURL(file);
  };

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    setSavingRecord(true);
    try {
      await onAddRecord({
        petId: pet.id,
        category: draft.category,
        title: draft.title.trim(),
        date: draft.date,
        provider: draft.provider.trim() || 'Caregiver Entry',
        summary: draft.summary.trim(),
        details: draft.details.trim(),
        numericValue:
          draft.category === 'weight' && draft.numericValue
            ? Number(draft.numericValue)
            : undefined,
        unit: draft.category === 'weight' ? 'kg' : undefined,
        attachment,
      });
      setShowUploadModal(false);
      setAttachment(undefined);
      setDraft({
        title: '',
        category: 'visit',
        date: new Date().toISOString().slice(0, 10),
        provider: pet.primaryVet,
        summary: '',
        details: '',
        numericValue: '',
      });
    } finally {
      setSavingRecord(false);
    }
  };

  const handleGenerateBrief = async () => {
    setGeneratingBrief(true);
    setBriefError(null);
    try {
      const res = await fetch('/api/copilot/visit-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          petId: pet.id,
          observations: prepDraft.observations,
          visitGoal: prepDraft.visitTitle,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Unable to generate visit brief.');
      }
      const data = (await res.json()) as VisitPrepBrief;
      setBrief(data);
    } catch (err) {
      setBriefError(
        err instanceof Error ? err.message : 'Unable to generate visit brief.'
      );
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleSavePrep = async () => {
    setSavingPrep(true);
    try {
      await onSaveVetPrep({
        id: vetPrep?.id,
        petId: pet.id,
        ...prepDraft,
      });
    } finally {
      setSavingPrep(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
            Health Records & Visit Prep
          </h1>
          <p className="text-sm text-[#5C6660] mt-1">
            Search {pet.name}&rsquo;s visits, vaccines, lab results, and uploaded documents, or prepare for the next vet appointment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
          <div className="flex items-center gap-1 p-1 bg-[#F1F2EE] border border-[#E4E6E0] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'archive'
                  ? 'bg-white text-[#1C2420] shadow-xs'
                  : 'text-[#5C6660] hover:text-[#1C2420]'
              }`}
            >
              Records Archive
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('visit-prep')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'visit-prep'
                  ? 'bg-white text-[#1C2420] shadow-xs'
                  : 'text-[#5C6660] hover:text-[#1C2420]'
              }`}
            >
              Vet-Visit Prep
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload / Add Record</span>
          </button>
        </div>
      </div>

      {activeTab === 'archive' ? (
        <>
          {/* Search & Category Filters */}
          <div className="bg-white border border-[#E4E6E0] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#78827C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${pet.name}'s visits, labs, vaccines, meds...`}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E4E6E0] bg-[#F8F8F6] text-sm text-[#1C2420] placeholder:text-[#78827C] focus:outline-none focus:bg-white focus:border-[#2D6A4F]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F2EE] rounded-xl">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === cat.id
                      ? 'bg-white text-[#1C2420] shadow-xs'
                      : 'text-[#5C6660] hover:text-[#1C2420]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Records List & Detail Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#E4E6E0] rounded-2xl divide-y divide-[#E4E6E0]">
              {filteredRecords.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#5C6660]">
                    No health records match your current search or filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilter('all');
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[#E4E6E0] text-xs font-medium text-[#1C2420] hover:bg-[#F1F2EE] cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filteredRecords.map((rec) => {
                  const isActive = selectedRecord?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedRecord(rec)}
                      className={`w-full text-left p-5 transition-colors cursor-pointer block ${
                        isActive ? 'bg-[#EAF2EE]/60' : 'hover:bg-[#F8F8F6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-xs text-[#5C6660]">
                        <div className="flex items-center gap-2">
                          <span className="capitalize font-medium text-[#2D6A4F]">
                            {rec.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{rec.date}</span>
                          {rec.attachment && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1C2420] font-medium">
                                Attachment: {rec.attachment.name}
                              </span>
                            </>
                          )}
                        </div>
                        {rec.numericValue !== undefined && (
                          <span className="font-mono tabular-nums font-medium text-[#1C2420]">
                            {rec.numericValue} {rec.unit}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[#1C2420] mt-1">
                        {rec.title}
                      </h3>
                      <p className="text-xs text-[#5C6660] mt-0.5">{rec.provider}</p>
                      {rec.summary && (
                        <p className="text-sm text-[#5C6660] mt-2 line-clamp-2 leading-relaxed">
                          {rec.summary}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Record Detail Pane */}
            <div className="lg:col-span-5 bg-white border border-[#E4E6E0] rounded-2xl p-6 sticky top-20">
              {selectedRecord ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4 border-b border-[#E4E6E0] pb-4">
                    <div>
                      <div className="text-xs text-[#5C6660] flex items-center gap-2 font-mono tabular-nums">
                        <span className="capitalize font-sans font-medium text-[#2D6A4F]">
                          {selectedRecord.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedRecord.date}</span>
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#1C2420] mt-1">
                        {selectedRecord.title}
                      </h2>
                      <p className="text-xs text-[#5C6660] mt-1">
                        {selectedRecord.provider}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteRecord(selectedRecord.id);
                        setSelectedRecord(null);
                      }}
                      aria-label="Delete record"
                      className="p-2 text-[#78827C] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {selectedRecord.summary && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-[#5C6660]">Summary</h4>
                      <p className="text-sm text-[#1C2420] leading-relaxed">
                        {selectedRecord.summary}
                      </p>
                    </div>
                  )}

                  {selectedRecord.details && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold text-[#5C6660]">
                        Clinical & Care Notes
                      </h4>
                      <p className="text-sm text-[#5C6660] leading-relaxed whitespace-pre-line">
                        {selectedRecord.details}
                      </p>
                    </div>
                  )}

                  {selectedRecord.attachment && (
                    <div className="pt-2 border-t border-[#E4E6E0] space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#5C6660]">
                        <span className="font-medium text-[#1C2420] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#2D6A4F]" />
                          {selectedRecord.attachment.name}
                        </span>
                        <span className="font-mono tabular-nums">
                          {Math.max(1, Math.round(selectedRecord.attachment.sizeBytes / 1024))} KB
                        </span>
                      </div>
                      {selectedRecord.attachment.dataUrl &&
                        selectedRecord.attachment.mimeType.startsWith('image/') && (
                          <img
                            src={selectedRecord.attachment.dataUrl}
                            alt={selectedRecord.attachment.name}
                            referrerPolicy="no-referrer"
                            className="w-full max-h-64 object-contain rounded-xl border border-[#E4E6E0] bg-[#F8F8F6]"
                          />
                        )}
                      {selectedRecord.attachment.dataUrl && (
                        <a
                          href={selectedRecord.attachment.dataUrl}
                          download={selectedRecord.attachment.name}
                          className="inline-block text-xs font-medium text-[#2D6A4F] hover:underline"
                        >
                          Download attached file
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-12 text-center space-y-2">
                  <FileText className="w-6 h-6 text-[#78827C] mx-auto" />
                  <p className="text-sm font-medium text-[#1C2420]">
                    Select a record to inspect full notes
                  </p>
                  <p className="text-xs text-[#5C6660]">
                    Uploaded lab PDFs, vaccine certificates, and visit notes appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* Vet-Visit Preparation View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#E4E6E0] pb-4">
              <h2 className="font-display text-xl font-semibold text-[#1C2420]">
                Visit Preparation Sheet
              </h2>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePrep}
                  disabled={savingPrep}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2D6A4F] text-white text-xs font-medium cursor-pointer"
                >
                  {savingPrep ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#5C6660] sm:col-span-2">
                <span>Visit Focus</span>
                <input
                  type="text"
                  value={prepDraft.visitTitle}
                  onChange={(e) =>
                    setPrepDraft({ ...prepDraft, visitTitle: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Scheduled Date</span>
                <input
                  type="date"
                  value={prepDraft.scheduledDate}
                  onChange={(e) =>
                    setPrepDraft({ ...prepDraft, scheduledDate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
              <span>Caregiver Observations Since Last Visit</span>
              <textarea
                rows={4}
                value={prepDraft.observations}
                onChange={(e) =>
                  setPrepDraft({ ...prepDraft, observations: e.target.value })
                }
                placeholder="Note appetite, energy, sleep, itching, bathroom habits, or medication tolerance..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#E4E6E0] text-sm text-[#1C2420] leading-relaxed"
              />
            </label>

            {/* Questions List */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#5C6660]">
                Questions for the Veterinarian
              </h3>
              <ul className="space-y-2">
                {prepDraft.questions.map((q, idx) => (
                  <li
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[#F8F8F6] border border-[#E4E6E0] text-sm text-[#1C2420]"
                  >
                    <span>
                      {idx + 1}. {q}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPrepDraft({
                          ...prepDraft,
                          questions: prepDraft.questions.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-[#78827C] hover:text-[#B91C1C] shrink-0 no-print cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 no-print">
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Add a question to ask..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newQuestion.trim()) return;
                    setPrepDraft({
                      ...prepDraft,
                      questions: [...prepDraft.questions, newQuestion.trim()],
                    });
                    setNewQuestion('');
                  }}
                  className="px-3.5 py-2 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Visit Bag Checklist */}
            <div className="space-y-3 pt-2 border-t border-[#E4E6E0]">
              <h3 className="text-xs font-semibold text-[#5C6660]">
                Pre-Visit Checklist
              </h3>
              <ul className="space-y-2">
                {prepDraft.checklist.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setPrepDraft({
                          ...prepDraft,
                          checklist: prepDraft.checklist.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c
                          ),
                        })
                      }
                      className="w-full flex items-center gap-3 text-left py-1.5 text-sm cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          item.done
                            ? 'bg-[#2D6A4F] border-[#2D6A4F] text-white'
                            : 'bg-white border-[#D0D4CA]'
                        }`}
                      >
                        {item.done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={
                          item.done ? 'line-through text-[#78827C]' : 'text-[#1C2420]'
                        }
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 no-print">
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  placeholder="Add item to bring or check..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCheckItem.trim()) return;
                    setPrepDraft({
                      ...prepDraft,
                      checklist: [
                        ...prepDraft.checklist,
                        {
                          id: `chk-${Date.now()}`,
                          label: newCheckItem.trim(),
                          done: false,
                        },
                      ],
                    });
                    setNewCheckItem('');
                  }}
                  className="px-3.5 py-2 rounded-lg border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          </section>

          {/* AI Visit Brief Assistant */}
          <section className="lg:col-span-5 bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
            <div className="space-y-1 border-b border-[#E4E6E0] pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#2D6A4F]" />
                <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                  Copilot Visit Brief
                </h2>
              </div>
              <p className="text-xs text-[#5C6660] leading-relaxed">
                Synthesizes {pet.name}&rsquo;s saved records, medications, and your observations into a printable summary—without diagnosing.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateBrief}
              disabled={generatingBrief}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer no-print"
            >
              {generatingBrief
                ? 'Summarizing saved records...'
                : 'Generate Visit Prep Brief'}
            </button>

            {briefError && (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3">
                {briefError}
              </p>
            )}

            {brief && (
              <div className="space-y-4 pt-2 text-sm">
                <p className="font-semibold text-[#1C2420]">{brief.headline}</p>

                <div>
                  <h4 className="text-xs font-semibold text-[#5C6660] mb-1.5">
                    Relevant Saved Record Highlights
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[#1C2420] list-disc pl-4">
                    {brief.recordHighlights.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#5C6660] mb-1.5">
                    Suggested Questions to Ask Your Vet
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[#1C2420] list-disc pl-4">
                    {brief.suggestedQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() =>
                      setPrepDraft((prev) => ({
                        ...prev,
                        questions: Array.from(
                          new Set([...prev.questions, ...brief.suggestedQuestions])
                        ),
                      }))
                    }
                    className="mt-2 text-xs font-medium text-[#2D6A4F] hover:underline cursor-pointer no-print"
                  >
                    + Add suggested questions to sheet
                  </button>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#5C6660] mb-1.5">
                    Items to Bring / Verify
                  </h4>
                  <ul className="space-y-1 text-xs text-[#5C6660] list-disc pl-4">
                    {brief.itemsToBring.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-xs text-[#5C6660] bg-[#F8F8F6] border border-[#E4E6E0] rounded-xl p-3">
                  {brief.safetyBoundaryNote}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Upload / Add Record Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E4E6E0] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E4E6E0] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#1C2420]">
                Add or Upload Health Record
              </h2>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-[#5C6660] hover:text-[#1C2420] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRecord} className="space-y-4">
              {/* File Dropzone */}
              <label className="block border border-dashed border-[#D0D4CA] bg-[#F8F8F6] hover:bg-[#F1F2EE] rounded-xl p-4 text-center cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*,.pdf,.txt,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileSelected(file);
                  }}
                />
                <div className="flex flex-col items-center gap-1.5">
                  <Upload className="w-5 h-5 text-[#2D6A4F]" />
                  <span className="text-sm font-medium text-[#1C2420]">
                    {attachment
                      ? `Attached: ${attachment.name}`
                      : 'Upload vet receipt, lab PDF, vaccine card, or text note'}
                  </span>
                  <span className="text-xs text-[#5C6660]">
                    {parsingFile
                      ? 'Reading document with Records Copilot to pre-fill fields...'
                      : 'Supports JPG, PNG, PDF, TXT (optional)'}
                  </span>
                </div>
              </label>

              {parseError && (
                <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-2.5">
                  {parseError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                  <span>Category</span>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        category: e.target.value as RecordCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-sm text-[#1C2420]"
                  >
                    <option value="visit">Vet Visit</option>
                    <option value="vaccination">Vaccination</option>
                    <option value="medication">Medication</option>
                    <option value="lab">Lab Result</option>
                    <option value="weight">Weight Check</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                  <span>Date</span>
                  <input
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Record Title *</span>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g., Annual Chemistry Panel"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                  <span>Clinic / Provider</span>
                  <input
                    type="text"
                    value={draft.provider}
                    onChange={(e) =>
                      setDraft({ ...draft, provider: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                  />
                </label>
                {draft.category === 'weight' && (
                  <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                    <span>Weight (kg)</span>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={draft.numericValue}
                      onChange={(e) =>
                        setDraft({ ...draft, numericValue: e.target.value })
                      }
                      placeholder="e.g., 31.4"
                      className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420] font-mono tabular-nums"
                    />
                  </label>
                )}
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Plain-Language Summary</span>
                <input
                  type="text"
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  placeholder="One-line takeaway for caregivers"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Full Details / Notes</span>
                <textarea
                  rows={3}
                  value={draft.details}
                  onChange={(e) => setDraft({ ...draft, details: e.target.value })}
                  placeholder="Lab values, vaccine lot numbers, or vet follow-up instructions..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4E6E0] text-sm font-medium text-[#5C6660] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRecord || parsingFile}
                  className="px-5 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingRecord ? 'Saving...' : 'Save Record'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
