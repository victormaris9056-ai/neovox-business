import React from 'react';
import { CalendarCheck2, Download, FileUp, Save, Sparkles } from 'lucide-react';
import type { MeetingActionItem, MeetingRecord, Workspace } from '../types';
import { downloadMeetingMinutesPdf } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';

interface MeetingsViewProps {
  workspace: Workspace;
  meetings: MeetingRecord[];
  onAddMeeting: (m: Omit<MeetingRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  workspace,
  meetings,
  onAddMeeting,
}) => {
  const [title, setTitle] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const [generated, setGenerated] = React.useState<{
    title: string;
    agenda: string[];
    summary: string;
    nextActions: MeetingActionItem[];
  } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setNotes(text.slice(0, 6000));
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      setError('');
    } catch {
      setError('Could not read uploaded notes file. Please upload a plain text or markdown file.');
    }
  };

  const handleAnalyzeNotes = async () => {
    if (!notes.trim()) {
      setError('Please type or upload your meeting notes first.');
      return;
    }
    setLoading(true);
    setError('');
    setSavedNotice(false);
    try {
      const res = await fetch('/api/ai/meeting-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: workspace.name,
          meetingTitle: title.trim() || 'Executive Operations Meeting',
          notes: notes.trim(),
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }
      if (!res.ok || !data || typeof data.summary !== 'string') {
        throw new Error(
          typeof data?.error === 'string' ? data.error : 'Unable to summarize, try again'
        );
      }

      setGenerated({
        title: typeof data.title === 'string' && data.title.trim() ? data.title : title.trim() || 'Meeting Summary',
        agenda: Array.isArray(data.agenda) ? data.agenda.map(String) : [],
        summary: data.summary,
        nextActions: Array.isArray(data.nextActions)
          ? (data.nextActions as MeetingActionItem[]).map((a) => ({
              task: String(a.task || ''),
              owner: String(a.owner || 'Team'),
              deadline: String(a.deadline || 'This Week'),
            }))
          : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to summarize, try again');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMeeting = async () => {
    if (!generated) return;
    setSaving(true);
    try {
      await onAddMeeting({
        title: generated.title,
        rawNotes: notes.trim(),
        agenda: generated.agenda,
        summary: generated.summary,
        nextActions: generated.nextActions,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const previewRecord: MeetingRecord | null = generated
    ? {
        id: 'preview-meeting',
        ownerId: workspace.ownerId,
        title: generated.title,
        rawNotes: notes,
        agenda: generated.agenda,
        summary: generated.summary,
        nextActions: generated.nextActions,
        createdAtIso: new Date().toISOString(),
      }
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#E8E8ED]">AI Meeting Assistant</h2>
          <p className="text-sm text-[#94A3B8]">
            Upload or paste meeting notes to generate a structured Agenda, Executive Summary, and Next Actions.
          </p>
        </div>
        <CompanyStamp companyName={workspace.name} size="sm" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 mercury-card rounded-xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Meeting Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekly Revenue & Customer Review"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#94A3B8]">Meeting Notes</label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF] cursor-pointer hover:underline">
                <FileUp className="w-3.5 h-3.5" />
                <span>Upload Notes (.txt / .md)</span>
                <input
                  type="file"
                  accept=".txt,.md,.csv,.log"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={9}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Type or paste raw meeting notes, decisions, customer follow-ups, and deadlines..."
              className="w-full px-3 py-2.5 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyzeNotes}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg mercury-btn cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Analyzing Meeting Notes...' : 'Create Agenda, Summary & Actions'}</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>

        <div className="lg:col-span-7 mercury-card rounded-xl p-5 flex flex-col justify-between gap-4">
          {!generated ? (
            <div className="py-16 text-center space-y-2">
              <CalendarCheck2 className="w-8 h-8 text-[#00E5FF] mx-auto" />
              <div className="font-display text-lg font-bold text-[#E8E8ED]">
                Ready to Structure Your Meeting
              </div>
              <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
                Paste or upload notes on the left. AI will extract a clean corporate Agenda, Executive Summary, and Next Actions ready for stamped PDF export.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#00E5FF] uppercase">AI Meeting Output</div>
                  <h3 className="font-display text-xl font-bold text-[#E8E8ED] mt-1">{generated.title}</h3>
                </div>
                <CompanyStamp companyName={workspace.name} size="sm" />
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#00E5FF] mb-2">Agenda</h4>
                <ol className="space-y-1.5 text-sm text-[#E8E8ED] list-decimal list-inside">
                  {generated.agenda.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ol>
              </div>

              <div className="p-4 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#00E5FF] mb-1.5">
                  Executive Summary
                </h4>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{generated.summary}</p>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#00E5FF] mb-2">
                  Next Actions
                </h4>
                <div className="space-y-2">
                  {generated.nextActions.map((act, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <span className="text-sm font-medium text-[#E8E8ED]">{act.task}</span>
                      <span className="text-xs text-[#00E5FF] whitespace-nowrap">
                        {act.owner} · {act.deadline}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveMeeting}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : savedNotice ? 'Saved to Workspace' : 'Save Meeting'}</span>
                </button>
                {previewRecord && (
                  <button
                    type="button"
                    onClick={() => downloadMeetingMinutesPdf(previewRecord, workspace.name)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg mercury-outline-btn cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#00E5FF]" />
                    <span>Download Stamped PDF</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Meetings Archive */}
      <div className="mercury-card rounded-xl p-5 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#E8E8ED]">Saved Meeting Records</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meetings.map((m) => (
            <div key={m.id} className="p-4 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-[#E8E8ED]">{m.title}</div>
                  <div className="text-xs text-[#94A3B8]">
                    {new Date(m.createdAtIso).toLocaleDateString('en-US')} · {m.nextActions.length} actions
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadMeetingMinutesPdf(m, workspace.name)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg mercury-outline-btn shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#00E5FF]" />
                  <span>PDF</span>
                </button>
              </div>
              <p className="text-xs text-[#94A3B8] line-clamp-2">{m.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
