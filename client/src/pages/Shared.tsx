import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FIELDS } from '../app/fields.ts';
import { api } from '../lib/api.ts';
import * as c from '../lib/crypto.ts';
import { formatDate, plural } from '../lib/dates.ts';
import type { Kind } from '../lib/types.ts';
import { PassCard } from '../PassCard.tsx';
import { Form, Logo } from '../ui.tsx';

type Content = { kind: Kind; title: string; fields: Record<string, string> };
/** Opening counts as a view, so it waits for a tap: link previews must not use it up. */
export default function Shared() {
  const { id } = useParams(), [content, setContent] = useState<Content | null>(null), [left, setLeft] = useState(0), [copied, setCopied] = useState('');
  const open = async () => {
    const text = location.hash.slice(1);
    if (!/^[\w-]{43}$/.test(text)) throw new Error('This link is incomplete. Ask the sender to copy the whole link again.');
    const key = await c.importShareKey(text);
    const { data, viewsLeft } = await api<{ data: c.Sealed; viewsLeft: number }>('POST', `/public/shares/${id}/open`);
    const opened = await c.open<Content>(key, data, 'share').catch(() => { throw new Error('This link could not be decrypted. Ask the sender for a new one.'); });
    setLeft(viewsLeft); setContent(opened);
  };
  return (
    <main className="on-dark mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-6"><Link to="/" aria-label="PassVault home"><Logo /></Link>
      <div className="my-auto py-10">
        {!content ? <><h1 className="display text-7xl sm:text-8xl">Someone shared something with you</h1><p className="mb-8 mt-4 text-ash">It is decrypted on your device. This link may only open once, so open it when you are ready to use it.</p><Form action="Open it" busyText="Opening…" submit={open}>{null}</Form></> : (
          <><h1 className="title text-3xl">{content.title}</h1><p className="mb-6 mt-2 text-ash">{left ? `This link can be opened ${plural(left, 'more time')}.` : 'This link is now closed. Save what you need before leaving this page.'}</p>
            {content.fields.code && <PassCard className="mb-6 max-w-xs" pass={{ type: content.fields.type ?? 'Shared pass', title: content.title, code: content.fields.code, format: content.fields.format, rows: [] }} />}
            <dl className="border-t border-rule">{FIELDS[content.kind]?.filter((f) => f.key !== 'format' && content.fields[f.key]).map((f) => <div key={f.key} className="flex items-center justify-between gap-4 border-b border-rule py-3"><div className="min-w-0"><dt className="text-sm text-ash">{f.label}</dt><dd className="whitespace-pre-wrap break-words font-semibold">{f.type === 'date' ? formatDate(content.fields[f.key]) : content.fields[f.key]}</dd></div><button className="btn btn-line btn-small shrink-0" onClick={() => navigator.clipboard.writeText(content.fields[f.key]).then(() => setCopied(f.key), () => {})}>{copied === f.key ? 'Copied' : 'Copy'}</button></div>)}</dl></>)}
      </div></main>
  );
}
