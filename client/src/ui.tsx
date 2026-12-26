import { Glyph, Tile, type TileName } from './icons.tsx';
import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { message } from './lib/api.ts';

export const Logo = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <svg viewBox="9 17 46 30" className="h-7 w-auto" aria-hidden="true"><path fill="#C4121A" d="M9 18h46v9a5 5 0 0 0 0 10v9H9v-9a5 5 0 0 0 0-10z" /><g className="pv-eyes"><path fill="#F1EADF" d="M23.500 25a4.600 4.600 0 0 1 2.400 8.500l1.600 6h-8l1.600-6a4.600 4.600 0 0 1 2.400-8.500zM40.500 25a4.600 4.600 0 0 1 2.400 8.500l1.600 6h-8l1.600-6a4.600 4.600 0 0 1 2.400-8.500z" /></g></svg>
    <span className="display text-[1.900rem] leading-none">PassVault</span>
  </span>
);

type FieldProps = { label: string; hint?: ReactNode; paper?: boolean; children?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>;
export function Field({ label, hint, paper, children, className = '', ...input }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}{!input.required && !children && <span className={`font-normal ${paper ? 'text-lead' : 'text-ash'}`}> (optional)</span>}</label>
      {children ? <FieldId.Provider value={id}>{children}</FieldId.Provider> : <input id={id} className={`field ${paper ? 'field-paper' : ''}`} {...input} />}
      {hint && <div className={`mt-1.5 text-sm ${paper ? 'text-lead' : 'text-ash'}`}>{hint}</div>}
    </div>
  );
}
const FieldId = createContext('');
export const Select = ({ paper, ...props }: { paper?: boolean } & React.SelectHTMLAttributes<HTMLSelectElement>) => <select id={useContext(FieldId)} className={`field min-h-12 ${paper ? 'field-paper' : ''}`} {...props} />;
export const TextArea = ({ paper, ...props }: { paper?: boolean } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea id={useContext(FieldId)} rows={3} className={`field ${paper ? 'field-paper' : ''}`} {...props} />;
export const PlainInput = (props: React.InputHTMLAttributes<HTMLInputElement>) => <input id={useContext(FieldId)} className="field" {...props} />;

/** A form that shows its own busy and error state. submit may throw. */
export function Form({ submit, children, action, busyText, className = '', paper, footer }: {
  submit: () => Promise<unknown>; children: ReactNode; action: string; busyText: string; className?: string; paper?: boolean; footer?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try { await submit(); } catch (e) { if (alive.current) setError(message(e)); }
    if (alive.current) setBusy(false);
  };
  return (
    <form onSubmit={onSubmit} className={`grid gap-5 ${className}`}>
      {children}
      {error && <p role="alert" className={`border-l-4 border-red py-1 pl-3 font-semibold ${paper ? 'text-red' : 'text-signal'}`}>{error}</p>}
      <div className="flex flex-wrap items-center gap-3"><button className={`btn ${paper ? 'btn-ink' : 'btn-red'} grow sm:grow-0`} disabled={busy}>{busy ? busyText : action}</button>{footer}</div>
    </form>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={`rise on-dark m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto border-2 border-paper bg-coal p-0 text-paper backdrop:bg-ink/80 sm:m-auto ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4"><h2 className="title text-2xl">{title}</h2><button type="button" className="icon-btn -mr-2 -mt-2" onClick={onClose} aria-label="Close"><Glyph name="close" size={20} /></button></div>
        {children}
      </div>
    </dialog>
  );
}

export function Tabs({ tabs, label }: { tabs: { to: string; text: string; count?: number }[]; label: string }) {
  const nav = useRef<HTMLElement>(null), { pathname } = useLocation();
  // Keeps the current tab visible when the row is wider than the phone.
  useEffect(() => { const el = nav.current!, tab = el.querySelector<HTMLElement>('[aria-current]'); if (tab) el.scrollLeft = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2; }, [pathname]);
  return (
  <nav ref={nav} aria-label={label} className="relative -mx-5 overflow-x-auto border-b border-rule px-5 sm:mx-0 sm:px-0 [scrollbar-width:none]">
    <div className="flex w-max gap-1">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end className={({ isActive }) => `-mb-px flex min-h-12 items-center gap-2 border-b-4 px-3 font-semibold transition-colors ${isActive ? 'border-red text-paper' : 'border-transparent text-ash hover:text-paper'}`}>
          {t.text}{t.count ? <span className="bg-red px-1.5 text-xs font-bold leading-5 text-paper">{t.count}</span> : null}
        </NavLink>
      ))}
    </div>
  </nav>
  );
}

export const Switch = ({ on, onChange, label, hint }: { on: boolean; onChange: (on: boolean) => void; label: string; hint?: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center justify-between gap-6 py-2 text-left">
    <span><span className="block font-semibold">{label}</span>{hint && <span className="block text-sm text-ash">{hint}</span>}</span>
    <span className={`flex h-7 w-12 shrink-0 border-2 p-0.5 transition-colors ${on ? 'border-red bg-red' : 'border-ash'}`}><span className={`h-full w-5 bg-paper transition-transform ${on ? 'translate-x-[1.15rem]' : ''}`} /></span>
  </button>
);

export const Empty = ({ title, children, action, icon = 'pass' }: { icon?: TileName; title: string; children: ReactNode; action?: ReactNode }) => (
  <div className="border-2 border-dashed border-rule px-6 py-12 text-center"><Tile name={icon} className="mx-auto mb-5 h-24 w-24" /><h2 className="display text-4xl">{title}</h2><p className="mx-auto mt-2 max-w-md text-ash">{children}</p>{action && <div className="mt-6">{action}</div>}</div>
);

/** Asks again in place before doing something that can't be undone. */
export function Confirm({ children, question, action, onConfirm, className = 'btn btn-line btn-small' }: { children: ReactNode; question: string; action: string; onConfirm: () => Promise<unknown>; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{children}</button>
      {open && <Modal title={question} onClose={() => setOpen(false)}><Form action={action} busyText="Working…" submit={async () => { await onConfirm(); setOpen(false); }} footer={<button type="button" className="btn btn-line" onClick={() => setOpen(false)}>Cancel</button>}>{null}</Form></Modal>}
    </>
  );
}
