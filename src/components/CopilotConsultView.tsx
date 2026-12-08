import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MessageSquareHeart,
  Send,
  ShieldAlert,
  Sparkles,
  Video,
} from 'lucide-react';
import type {
  ConsultRequest,
  CopilotMessage,
  PetProfile,
  VisitPrepBrief,
} from '../types';

interface CopilotConsultViewProps {
  pet: PetProfile;
  consults: ConsultRequest[];
  onSubmitConsult: (consult: {
    petId: string;
    petName: string;
    topic: string;
    urgency: ConsultRequest['urgency'];
    consultType: ConsultRequest['consultType'];
    symptomsSummary: string;
    preferredWindow: string;
    aiPrepPacket?: string;
  }) => Promise<void>;
}

const QUICK_PROMPTS = [
  'Summarize saved health records and recent lab values',
  'Which medications are running low and need a refill soon?',
  'Draft 4 thoughtful questions for our next vet visit',
  'Review allergy and daily feeding notes across records',
];

export function CopilotConsultView({
  pet,
  consults,
  onSubmitConsult,
}: CopilotConsultViewProps) {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      role: 'assistant',
      content: `I have ${pet.name}'s saved records, medication schedule, and vet-visit notes ready. Ask me to summarize past visits, check refill status, or help draft questions for your veterinarian. I do not diagnose conditions or prescribe treatments.`,
      timestamp: 'Now',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Online Consulting Form State
  const [consultForm, setConsultForm] = useState({
    topic: '',
    urgency: 'Routine Question' as ConsultRequest['urgency'],
    consultType: 'Video Visit' as ConsultRequest['consultType'],
    preferredWindow: 'Weekday mornings (9am – 12pm)',
    symptomsSummary: '',
  });
  const [aiPrepPacket, setAiPrepPacket] = useState<string>('');
  const [attachingPacket, setAttachingPacket] = useState(false);
  const [submittingConsult, setSubmittingConsult] = useState(false);
  const [consultSuccess, setConsultSuccess] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: CopilotMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toTimeString().slice(0, 5),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);
    setChatError(null);

    try {
      const res = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          petId: pet.id,
          message: trimmed,
          history: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Copilot could not respond right now.');
      }
      const data = (await res.json()) as { reply: string };
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toTimeString().slice(0, 5),
        },
      ]);
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Unable to reach Records Copilot.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleAttachPacket = async () => {
    setAttachingPacket(true);
    try {
      const res = await fetch('/api/copilot/visit-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          petId: pet.id,
          observations: consultForm.symptomsSummary,
          visitGoal: consultForm.topic || 'Online Veterinary Consultation',
        }),
      });
      if (!res.ok) throw new Error('Could not generate summary packet.');
      const brief = (await res.json()) as VisitPrepBrief;
      const packetText = [
        brief.headline,
        'Saved Record Highlights: ' + brief.recordHighlights.join('; '),
        'Questions for Vet: ' + brief.suggestedQuestions.join('; '),
      ].join('\n');
      setAiPrepPacket(packetText);
    } catch {
      setAiPrepPacket('Summary packet unavailable; caregiver notes will still be shared.');
    } finally {
      setAttachingPacket(false);
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultForm.topic.trim() || !consultForm.symptomsSummary.trim()) return;
    setSubmittingConsult(true);
    setConsultSuccess(false);
    try {
      await onSubmitConsult({
        petId: pet.id,
        petName: pet.name,
        ...consultForm,
        aiPrepPacket: aiPrepPacket || undefined,
      });
      setConsultForm({
        topic: '',
        urgency: 'Routine Question',
        consultType: 'Video Visit',
        preferredWindow: 'Weekday mornings (9am – 12pm)',
        symptomsSummary: '',
      });
      setAiPrepPacket('');
      setConsultSuccess(true);
    } finally {
      setSubmittingConsult(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C2420]">
          Ask Copilot & Online Consulting
        </h1>
        <p className="text-sm text-[#5C6660] mt-1">
          Summarize {pet.name}&rsquo;s saved history, prepare questions without medical guesswork, or book an online vet review.
        </p>
      </div>

      {/* Explicit Non-Diagnostic Scope Banner */}
      <div className="bg-[#F1F2EE] border border-[#D0D4CA] rounded-2xl px-5 py-3.5 flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
        <p className="text-xs text-[#5C6660] leading-relaxed">
          <span className="font-semibold text-[#1C2420]">Clinical boundary:</span>{' '}
          Records Copilot summarizes only what you have saved and helps you prepare clear questions. It never diagnoses conditions or adjusts prescriptions. For urgent distress, breathing changes, or toxin ingestion, contact an emergency veterinary clinic immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Records Copilot */}
        <section className="lg:col-span-7 bg-white border border-[#E4E6E0] rounded-2xl flex flex-col min-h-[540px]">
          <div className="px-6 py-4 border-b border-[#E4E6E0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="w-4 h-4 text-[#2D6A4F]" />
              <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                {pet.name}&rsquo;s Records Copilot
              </h2>
            </div>
            <span className="text-xs text-[#5C6660]">Grounded in saved records</span>
          </div>

          {/* Quick Prompt Bar */}
          <div className="px-6 py-3 border-b border-[#E4E6E0] bg-[#F8F8F6] flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(q)}
                className="px-3 py-1.5 rounded-lg border border-[#E4E6E0] bg-white hover:bg-[#F1F2EE] text-xs text-[#1C2420] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Transcript */}
          <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[380px]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#2D6A4F] text-white'
                      : 'bg-[#F8F8F6] border border-[#E4E6E0] text-[#1C2420]'
                  }`}
                >
                  {msg.content}
                </div>
                <span className="text-[11px] text-[#78827C] font-mono mt-1 px-1">
                  {msg.role === 'user' ? 'Caregiver' : 'Records Copilot'} · {msg.timestamp}
                </span>
              </div>
            ))}
            {sending && (
              <div className="text-xs text-[#5C6660]">
                Reviewing {pet.name}&rsquo;s saved records...
              </div>
            )}
          </div>

          {chatError && (
            <div className="mx-6 mb-3 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{chatError}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-4 border-t border-[#E4E6E0] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${pet.name}'s records, vaccines, or vet questions...`}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E4E6E0] bg-[#F8F8F6] text-sm text-[#1C2420] focus:bg-white focus:outline-none focus:border-[#2D6A4F]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </form>
        </section>

        {/* Right 5 Columns: Online Consulting Request + Queue */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#E4E6E0] pb-3">
              <Video className="w-4 h-4 text-[#2D6A4F]" />
              <h2 className="font-display text-lg font-semibold text-[#1C2420]">
                Online Veterinary Consulting
              </h2>
            </div>

            {consultSuccess && (
              <div className="bg-[#EAF2EE] border border-[#B7D7C6] rounded-xl p-3 text-xs text-[#2D6A4F] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Consult request logged for {pet.name}. You can view it below.
                </span>
              </div>
            )}

            <form onSubmit={handleConsultSubmit} className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Consultation Topic *</span>
                <input
                  type="text"
                  required
                  value={consultForm.topic}
                  onChange={(e) =>
                    setConsultForm({ ...consultForm, topic: e.target.value })
                  }
                  placeholder="e.g., Seasonal medication taper or diet review"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                  <span>Format</span>
                  <select
                    value={consultForm.consultType}
                    onChange={(e) =>
                      setConsultForm({
                        ...consultForm,
                        consultType: e.target.value as ConsultRequest['consultType'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-xs text-[#1C2420]"
                  >
                    <option value="Video Visit">Video Visit</option>
                    <option value="Async Record Review">Async Record Review</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#5C6660]">
                  <span>Urgency</span>
                  <select
                    value={consultForm.urgency}
                    onChange={(e) =>
                      setConsultForm({
                        ...consultForm,
                        urgency: e.target.value as ConsultRequest['urgency'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] bg-white text-xs text-[#1C2420]"
                  >
                    <option value="Routine Question">Routine Question</option>
                    <option value="Within 24 Hours">Within 24 Hours</option>
                    <option value="Follow-up">Follow-up</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Caregiver Observations & Context *</span>
                <textarea
                  rows={3}
                  required
                  value={consultForm.symptomsSummary}
                  onChange={(e) =>
                    setConsultForm({
                      ...consultForm,
                      symptomsSummary: e.target.value,
                    })
                  }
                  placeholder="Share what you've noticed, appetite/energy changes, and questions..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#5C6660]">
                <span>Preferred Time Window</span>
                <input
                  type="text"
                  value={consultForm.preferredWindow}
                  onChange={(e) =>
                    setConsultForm({
                      ...consultForm,
                      preferredWindow: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E6E0] text-sm text-[#1C2420]"
                />
              </label>

              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  onClick={handleAttachPacket}
                  disabled={attachingPacket}
                  className="w-full py-2 px-3 rounded-xl border border-[#E4E6E0] hover:bg-[#F1F2EE] text-xs font-medium text-[#1C2420] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>
                    {attachingPacket
                      ? 'Preparing record packet...'
                      : aiPrepPacket
                      ? 'Refresh Attached Record Summary'
                      : 'Attach AI Record Summary Packet'}
                  </span>
                </button>
                {aiPrepPacket && (
                  <p className="text-[11px] text-[#5C6660] bg-[#F8F8F6] border border-[#E4E6E0] rounded-lg p-2.5 whitespace-pre-line">
                    {aiPrepPacket}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingConsult}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                {submittingConsult ? 'Submitting...' : 'Request Online Consult'}
              </button>
            </form>
          </section>

          {/* Submitted Consults */}
          <section className="bg-white border border-[#E4E6E0] rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#1C2420] border-b border-[#E4E6E0] pb-2.5">
              Consult Requests ({consults.length})
            </h3>
            {consults.length === 0 ? (
              <p className="text-xs text-[#5C6660]">No online consults logged yet.</p>
            ) : (
              <div className="divide-y divide-[#E4E6E0]">
                {consults.map((c) => (
                  <div key={c.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#5C6660]">
                      <span className="font-medium text-[#2D6A4F]">
                        {c.consultType} · {c.status}
                      </span>
                      <span className="font-mono tabular-nums">{c.createdAt}</span>
                    </div>
                    <p className="text-sm font-medium text-[#1C2420]">{c.topic}</p>
                    <p className="text-xs text-[#5C6660] line-clamp-2">
                      {c.symptomsSummary}
                    </p>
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
