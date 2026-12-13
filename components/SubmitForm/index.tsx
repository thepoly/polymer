'use client';

import React, { useRef, useState } from 'react';
import { SUBMISSION_KINDS, isSubmissionKind, type SubmissionKind } from '@/lib/callouts';

const WORDS: Record<SubmissionKind, { title: string | null; content: string; rows: number; received: string }> = {
  tip: { title: null, content: 'Your Tip', rows: 9, received: 'Your tip has been received.' },
  letter: { title: 'Title', content: 'Letter', rows: 16, received: 'Your letter has been received.' },
  opinion: { title: 'Title', content: 'Article', rows: 18, received: 'Your article has been received.' },
  event: { title: 'Event Name', content: 'Description', rows: 7, received: 'Your event has been received.' },
};
const ACCEPT = '.jpg,.jpeg,.png,.gif,.webp,.avif,.heic,.pdf,.txt,.rtf,.doc,.docx,.xls,.xlsx,.csv,.pptx,.mp3,.m4a,.wav,.mp4,.mov,.zip';
const MOST_FILES = 5;
const MOST_BYTES = 25 * 2 ** 20;

const LABEL = 'block font-meta text-[13px] uppercase tracking-[0.08em] text-text-muted mb-2';
const LINE = 'w-full font-copy text-[17px] bg-transparent border-b border-rule text-text-main focus:outline-none focus:border-accent pb-2 transition-colors rounded-none';
const size = (n: number) => (n < 2 ** 20 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 2 ** 20).toFixed(1)} MB`);

export type SubmitPreset = { kind: SubmissionKind; title?: string; content?: string; date?: string; time?: string; anonymous?: boolean };

/** One form for everything readers send in. What it starts with comes from its link (app/(frontend)/submit). */
export default function SubmitForm({ preset }: { preset: SubmitPreset }) {
  const [kind, setKind] = useState<SubmissionKind>(preset.kind);
  const [title, setTitle] = useState(preset.title ?? '');
  const [content, setContent] = useState(preset.content ?? '');
  const [date, setDate] = useState(preset.date ?? '');
  const [time, setTime] = useState(preset.time ?? '');
  const [anonymous, setAnonymous] = useState(preset.anonymous ?? false);
  const [authorName, setAuthorName] = useState('');
  const [contact, setContact] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const words = WORDS[kind];

  const choose = (value: string) => {
    if (!isSubmissionKind(value)) return;
    setKind(value);
    setError('');
    window.history.replaceState(window.history.state, '', `/submit?type=${value}`);
  };

  const add = (list: FileList | null) => {
    const all = [...files, ...Array.from(list ?? [])];
    if (picker.current) picker.current.value = '';
    if (all.length > MOST_FILES) return setError(`Up to ${MOST_FILES} files can be sent at once.`);
    if (all.reduce((n, f) => n + f.size, 0) > MOST_BYTES) return setError('The files can be up to 25 MB altogether.');
    setError('');
    setFiles(all);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError('');
    const form = new FormData();
    form.append('kind', kind);
    form.append('content', content);
    form.append('anonymous', String(anonymous));
    if (words.title) form.append('title', title);
    if (!anonymous) {
      form.append('authorName', authorName);
      form.append('contact', contact);
    }
    if (kind === 'event') {
      form.append('date', date);
      form.append('time', time);
    } else for (const f of files) form.append('files', f);
    try {
      const res = await fetch('/api/submit', { method: 'POST', body: form });
      if (res.ok) {
        setState('sent');
        window.scrollTo({ top: 0 });
        return;
      }
      const said = await res.json().catch(() => null);
      setError(said?.error || (res.status === 413 ? 'The files are too big.' : 'Something went wrong. Please try again.'));
    } catch {
      setError('Network error. Please try again.');
    }
    setState('idle');
  };

  if (state === 'sent') {
    return (
      <div role="status" className="flex flex-col items-center justify-center text-center" style={{ minHeight: 'calc(100vh - 200px)', padding: '20px 30px 32px' }}>
        <h1 className="font-meta uppercase tracking-[0.04em] text-[#D6001C] dark:text-white transition-colors mb-4 text-[44px] sm:text-[60px]" style={{ fontWeight: 400, lineHeight: 1 }}>
          Thank You
        </h1>
        <p className="font-copy text-[18px] text-text-muted leading-relaxed">{words.received}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-5 pb-12 md:px-6 xl:px-[30px]">
      <h1 className="mt-6 mb-8 font-meta uppercase tracking-[0.04em] text-[#D6001C] dark:text-white transition-colors text-[44px] sm:text-[52px] lg:text-[60px]" style={{ fontWeight: 400, lineHeight: 1 }}>
        Submit
      </h1>

      <form onSubmit={send} className="flex max-w-[720px] flex-col gap-8">
        <div>
          <label htmlFor="submit-kind" className={LABEL}>I’m sending</label>
          <div className="relative">
            <select
              id="submit-kind"
              value={kind}
              onChange={(e) => choose(e.target.value)}
              className="w-full cursor-pointer appearance-none rounded-none border-b border-rule bg-transparent pb-2 pr-10 font-copy text-[28px] leading-[1.2] text-text-main transition-colors focus:border-accent focus:outline-none [&>option]:text-[16px] [&>option]:text-black"
            >
              {Object.entries(SUBMISSION_KINDS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute right-1 top-2.5 h-5 w-5 fill-none stroke-current text-text-muted" strokeWidth="1.5">
              <path d="M3 6l5 5 5-5" />
            </svg>
          </div>
        </div>

        {words.title && (
          <div>
            <label htmlFor="submit-title" className={LABEL}>{words.title}</label>
            <input id="submit-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={300} className={`${LINE} !text-[28px] leading-[1.15]`} />
          </div>
        )}

        {kind === 'event' && (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-6">
            <div>
              <label htmlFor="submit-date" className={LABEL}>Date</label>
              <input id="submit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required className={`${LINE} [color-scheme:light] dark:[color-scheme:dark]`} />
            </div>
            <div>
              <label htmlFor="submit-time" className={LABEL}>Time</label>
              <input id="submit-time" type="text" value={time} onChange={(e) => setTime(e.target.value)} required maxLength={60} placeholder="7:00 PM" className={`${LINE} placeholder:text-text-muted/40`} />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="submit-content" className={LABEL}>{words.content}</label>
          <textarea
            id="submit-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={words.rows}
            className="w-full resize-y border border-rule bg-transparent p-4 font-copy text-[17px] leading-[1.7] text-text-main transition-colors focus:border-accent focus:outline-none"
          />
        </div>

        {kind !== 'event' && (
          <div>
            <span className={LABEL}>Files</span>
            {files.length > 0 && (
              <ul className="mb-3 divide-y divide-rule border-y border-rule">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-baseline gap-3 py-2.5 font-copy text-[16px] text-text-main">
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{f.name}</span>
                    <span className="font-meta text-[13px] text-text-muted">{size(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, k) => k !== i))} className="cursor-pointer px-1 font-meta text-[14px] text-text-muted transition-colors hover:text-accent">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {files.length < MOST_FILES && (
              <button
                type="button"
                onClick={() => picker.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
                className={`w-full cursor-pointer border border-dashed px-5 py-7 font-copy text-[17px] transition-colors hover:border-accent hover:text-accent ${dragging ? 'border-accent text-accent' : 'border-rule text-text-muted'}`}
              >
                Add files
              </button>
            )}
            <input ref={picker} type="file" multiple accept={ACCEPT} aria-label="Files" tabIndex={-1} onChange={(e) => add(e.target.files)} className="hidden" />
          </div>
        )}

        <fieldset>
          <legend className={LABEL}>From</legend>
          <div className="mb-6 grid grid-cols-2 border border-rule">
            {([[false, 'My name'], [true, 'Anonymous']] as const).map(([value, label]) => (
              <label
                key={label}
                className={`cursor-pointer py-3 text-center font-meta text-[16px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${anonymous === value ? 'bg-text-main text-bg-main' : 'text-text-main hover:text-accent'}`}
              >
                <input type="radio" name="from" className="sr-only" checked={anonymous === value} onChange={() => setAnonymous(value)} />
                {label}
              </label>
            ))}
          </div>
          {!anonymous && (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-6">
              <div>
                <label htmlFor="submit-name" className={LABEL}>Name</label>
                <input id="submit-name" type="text" autoComplete="name" value={authorName} onChange={(e) => setAuthorName(e.target.value)} required maxLength={200} className={LINE} />
              </div>
              <div>
                <label htmlFor="submit-email" className={LABEL}>Email</label>
                <input id="submit-email" type="email" autoComplete="email" value={contact} onChange={(e) => setContact(e.target.value)} required maxLength={300} className={LINE} />
              </div>
            </div>
          )}
        </fieldset>

        {error && <p role="alert" className="font-meta text-[15px] text-accent">{error}</p>}

        <button
          type="submit"
          disabled={state === 'sending'}
          className="cursor-pointer self-start rounded-[8px] bg-[#D6001C] px-7 py-3 font-meta text-[17px] text-white transition-colors hover:bg-[#b30017] disabled:cursor-default disabled:opacity-50"
        >
          {state === 'sending' ? 'Sending…' : 'Submit'}
        </button>
      </form>
    </div>
  );
}
