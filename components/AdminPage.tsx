import React, { useState } from 'react';
import { LockClosedIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Club, JOIN_PRICE, PAYPAL_EMAIL } from './useClub';
import { BadgePill } from './BookClub';
import { Book } from '../data/bookContent';

const money = (n: number) => (n <= 0 ? 'Free' : `$${n.toFixed(2)}`);
const COVERS = ['bg-gold-500', 'bg-red-700', 'bg-blue-600', 'bg-green-600', 'bg-purple-700', 'bg-teal-600'];
const BUILT_IN = new Set(['christ-of-atlantis', 'samurai-matrix', 'binaural-healing', 'natural-wellness']);

const field = 'w-full px-4 py-3 rounded-2xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 outline-none focus:ring-2 focus:ring-gold-500 text-[16px] md:text-sm font-serif';
const btn = 'px-6 py-3 rounded-full bg-gold-500 hover:bg-gold-600 text-black font-bold uppercase tracking-widest text-[10px]';
const ghost = 'px-5 py-3 rounded-full border border-stone-300 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-widest text-[10px]';
const row = 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl border border-stone-200 dark:border-stone-800';

const Section: React.FC<{ id: string; title: string; hint?: string; children: React.ReactNode }> = ({ id, title, hint, children }) => (
  <section id={id} className="space-y-3 scroll-mt-24 p-5 md:p-8 rounded-[32px] border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60">
    <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold-500">{title}</h3>
    {hint && <p className="text-xs font-serif text-stone-500">{hint}</p>}
    {children}
  </section>
);

const BookRow: React.FC<{ book: Book; club: Club }> = ({ book, club }) => {
  const [price, setPrice] = useState(String(club.priceOf(book.id)));
  const [url, setUrl] = useState(club.bookMetaUrl ? club.bookMetaUrl(book.id) : '');
  const [access, setAccess] = useState<'club' | 'paid'>(club.accessOf(book.id));
  const custom = !BUILT_IN.has(book.id);
  return (
    <div className="grid md:grid-cols-[1fr_150px_110px_1fr_auto] gap-3 items-center p-4 rounded-3xl border border-stone-200 dark:border-stone-800">
      <span className="font-display text-xs font-bold uppercase tracking-wide text-stone-800 dark:text-stone-200">{book.title}</span>
      <select aria-label={`Access for ${book.title}`} className={field} value={access} onChange={e => setAccess(e.target.value as 'club' | 'paid')}>
        <option value="club">Club (free for members)</option>
        <option value="paid">Paid (sold separately)</option>
      </select>
      <input aria-label={`Price for ${book.title}`} className={field} value={price} onChange={e => setPrice(e.target.value)} inputMode="decimal" placeholder="Price" />
      <input aria-label={`Buy link for ${book.title}`} className={field} value={url} onChange={e => setUrl(e.target.value)} placeholder="PayPal link (blank = auto $ link)" />
      <div className="flex gap-2">
        <button className={btn} onClick={() => club.saveBookMeta(book.id, Math.max(0, parseFloat(price) || 0), url, access)}>Save</button>
        {custom && <button aria-label="Remove book" className="p-3 text-stone-400 hover:text-red-500" onClick={() => club.removeBook(book.id)}><TrashIcon className="w-5 h-5" /></button>}
      </div>
    </div>
  );
};

export const AdminPage: React.FC<{ club: Club; onExit: () => void }> = ({ club, onExit }) => {
  const [checkout, setCheckout] = useState(club.config.checkoutUrl || '');
  const [nb, setNb] = useState({ title: '', subtitle: '', author: '', description: '', price: '9.99', buy: '', text: '', access: 'paid' as 'club' | 'paid' });

  // Not the owner or an editor: show nothing but a plain locked notice.
  if (!club.canEdit) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6 space-y-5">
        <LockClosedIcon className="w-10 h-10 text-gold-500" />
        <p className="font-serif italic text-lg text-stone-500 max-w-sm">This page is for the site owner. Open the full app signed in as the owner to use it.</p>
        <button onClick={onExit} className={btn}>Back home</button>
      </div>
    );
  }

  const preqs = Object.entries(club.purchaseReqs).flatMap(([u, v]) => Object.entries(v.books || {}).map(([b, at]) => ({ u, b, at: at as number })));
  const reqs = Object.entries(club.requests);
  const mems = Object.entries(club.members);
  const claimsTotal = Object.values(club.donations).reduce((a: number, d: any) => a + (d?.count || 0), 0);
  const reviews = [...club.reviews].sort((a, b) => (b.at || 0) - (a.at || 0));

  const add = () => {
    if (!nb.title.trim() || !nb.text.trim()) return;
    const id = nb.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || `book-${Date.now()}`;
    const chunks = nb.text.split(/\n\s*---+\s*\n/).map(s => s.trim()).filter(Boolean);
    const book: Book = {
      id, title: nb.title.trim(), subtitle: nb.subtitle.trim() || 'Club Selection', author: nb.author.trim() || 'Sovereign Press',
      description: nb.description.trim() || 'A new addition to the archive.', coverColor: COVERS[club.allBooks.length % COVERS.length],
      pages: chunks.map((c, i) => ({ page: i + 1, title: c.split('\n')[0].slice(0, 60), content: c })),
    };
    club.addBook(book, Math.max(0, parseFloat(nb.price) || 0), nb.buy, nb.access);
    setNb({ title: '', subtitle: '', author: '', description: '', price: '9.99', buy: '', text: '', access: 'paid' });
  };

  const stats: [string, number, string][] = [
    ['Members', mems.length, 'admin-members'],
    ['Join requests', reqs.length, 'admin-requests'],
    ['Purchases waiting', preqs.length, 'admin-purchases'],
    ['Prayer claims', claimsTotal, 'admin-prayers'],
    ['Reviews', reviews.length, 'admin-reviews'],
  ];

  return (
    <div className="animate-fade-in px-4 md:px-10 pt-8 md:pt-12 pb-40 md:pb-24 max-w-5xl mx-auto space-y-6 overflow-x-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gold-500/40 bg-gold-500/10">
            <LockClosedIcon className="w-3.5 h-3.5 text-gold-500" />
            <span className="font-sans font-bold uppercase text-[9px] tracking-[0.3em] text-gold-500">Owner only</span>
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-bold uppercase text-stone-900 dark:text-stone-100">Admin</h2>
          <p className="font-serif italic text-stone-500 text-[15px]">Book club, prayer donations, purchases and the library. Nobody else can see this page.</p>
        </div>
        <button onClick={onExit} className="shrink-0 inline-flex items-center gap-2 px-4 py-3 rounded-full border border-stone-300 dark:border-stone-700 text-stone-500 font-bold uppercase tracking-widest text-[9px]"><ArrowLeftIcon className="w-4 h-4" /> Exit</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {stats.map(([t, n, id]) => (
          <button key={t} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })} className="text-left p-4 rounded-3xl border border-gold-500/25 bg-white dark:bg-stone-900 active:scale-95 transition">
            <span className="block font-display text-3xl font-bold text-gold-500">{n}</span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.2em] text-stone-400 mt-1">{t}</span>
          </button>
        ))}
      </div>

      <Section id="admin-checkout" title="$1 checkout link" hint={`Members pay $${JOIN_PRICE} through PayPal to ${PAYPAL_EMAIL} by default, with a unique reference on every payment. Paste a different PayPal link here to override it.`}>
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={field} value={checkout} onChange={e => setCheckout(e.target.value)} placeholder="https://www.paypal.com/..." />
          <button className={btn} onClick={() => club.saveCheckout(checkout)}>Save link</button>
        </div>
      </Section>

      <Section id="admin-requests" title={`Pending requests (${reqs.length})`} hint="Check your payment dashboard for the $1, then approve.">
        {reqs.length === 0 && <p className="text-sm font-serif italic text-stone-400">Nobody is waiting.</p>}
        {reqs.map(([id, r]) => (
          <div key={id} className={row}>
            <div><span className="font-serif text-sm text-stone-800 dark:text-stone-200">{club.names[id] || 'Unnamed member'}</span><span className="block text-[10px] text-stone-400 uppercase tracking-widest">{new Date(r.at).toLocaleString()}{r.invoice ? ` · ref ${r.invoice}` : ''}</span></div>
            <div className="flex gap-2"><button className={btn} onClick={() => club.approve(id)}>Approve</button><button className={ghost} onClick={() => club.decline(id)}>Decline</button></div>
          </div>
        ))}
      </Section>

      <Section id="admin-prayers" title={`Prayer donations claimed (${claimsTotal})`} hint="Each claim is a person saying they sent $1 for a prayer, with a PayPal reference. Claims turn green once the matching payment is found in PayPal.">
        {Object.keys(club.donations).length === 0 && <p className="text-sm font-serif italic text-stone-400">No claims yet.</p>}
        {Object.entries(club.donations).map(([id, d]: [string, any]) => {
          const claims = Object.entries(d?.claims || {}) as [string, any][];
          const verified = Object.keys(d?.verified || {}).length;
          const last = claims.map(([, c]) => (typeof c === 'object' ? c.at : Number(c)) || 0).sort((a, b) => b - a)[0];
          return (
            <div key={id} className={row}>
              <div><span className="font-serif text-sm text-stone-800 dark:text-stone-200">{club.usernameOf(id) || club.names[id] || 'Unnamed visitor'}</span><span className="block text-[10px] text-stone-400 uppercase tracking-widest">Last claim {last ? new Date(last).toLocaleString() : ''}</span></div>
              <span className="sm:text-right"><span className="block font-display font-bold text-gold-500">{d?.count || claims.length} × $1</span><span className="block text-[10px] font-bold uppercase tracking-widest" style={{ color: verified >= (d?.count || claims.length) ? '#16a34a' : '#d97706' }}>{verified} verified in PayPal</span></span>
            </div>
          );
        })}
      </Section>

      <Section id="admin-purchases" title={`Book purchases waiting (${preqs.length})`}>
        {preqs.length === 0 && <p className="text-sm font-serif italic text-stone-400">No purchases waiting.</p>}
        {preqs.map(x => (
          <div key={x.u + x.b} className={row}>
            <div><span className="font-serif text-sm text-stone-800 dark:text-stone-200">{club.names[x.u] || 'Unnamed buyer'} bought {club.allBooks.find(b => b.id === x.b)?.title || x.b}</span><span className="block text-[10px] text-stone-400 uppercase tracking-widest">{money(club.priceOf(x.b))} · {new Date(x.at).toLocaleString()}{club.purchaseInvoices[x.u]?.[x.b] ? ` · ref ${club.purchaseInvoices[x.u][x.b]}` : ''}</span></div>
            <div className="flex gap-2"><button className={btn} onClick={() => club.approvePurchase(x.u, x.b)}>Approve</button><button className={ghost} onClick={() => club.declinePurchase(x.u, x.b)}>Decline</button></div>
          </div>
        ))}
      </Section>

      <Section id="admin-members" title={`Members (${mems.length})`}>
        {mems.length === 0 && <p className="text-sm font-serif italic text-stone-400">No members yet.</p>}
        {mems.map(([id, m]) => (
          <div key={id} className={row}>
            <div><span className="font-serif text-sm text-stone-800 dark:text-stone-200">{club.usernameOf(id) || club.names[id] || 'No username yet'}</span> {club.badgesOf(id).map(k => <BadgePill key={k} kind={k} small />)}<span className="block text-[10px] text-stone-400 uppercase tracking-widest">{club.memberNoOf(id) ? `#${String(club.memberNoOf(id)).padStart(4, '0')} · ` : ''}Joined {new Date(m.since).toLocaleDateString()}</span></div>
            <button className={`${ghost} hover:text-red-500`} onClick={() => club.revoke(id)}>Remove</button>
          </div>
        ))}
      </Section>

      <Section id="admin-books" title="Books: access and prices" hint="Choose Club or Paid for each book. Club books are free for $1 members. Paid books are bought one at a time at their own price (members do not get them free). Leave the PayPal link blank to use an automatic PayPal link for that price.">
        {club.allBooks.map(b => <BookRow key={b.id + club.priceOf(b.id) + club.accessOf(b.id)} book={b} club={club} />)}
      </Section>

      <Section id="admin-add" title="Add a book">
        <div className="grid md:grid-cols-2 gap-3">
          <input className={field} placeholder="Title" value={nb.title} onChange={e => setNb({ ...nb, title: e.target.value })} />
          <input className={field} placeholder="Subtitle" value={nb.subtitle} onChange={e => setNb({ ...nb, subtitle: e.target.value })} />
          <input className={field} placeholder="Author" value={nb.author} onChange={e => setNb({ ...nb, author: e.target.value })} />
          <input className={field} placeholder="Shelf price" inputMode="decimal" value={nb.price} onChange={e => setNb({ ...nb, price: e.target.value })} />
          <select className={field} value={nb.access} onChange={e => setNb({ ...nb, access: e.target.value as 'club' | 'paid' })}><option value="paid">Paid (sold separately)</option><option value="club">Club (free for members)</option></select>
          <input className={field} placeholder="PayPal link (optional)" value={nb.buy} onChange={e => setNb({ ...nb, buy: e.target.value })} />
          <textarea rows={2} className={`${field} md:col-span-2`} placeholder="Short description" value={nb.description} onChange={e => setNb({ ...nb, description: e.target.value })} />
          <textarea rows={8} className={`${field} md:col-span-2`} placeholder={'Full text. Put a line with --- between pages. The first line of each page becomes its chapter title.'} value={nb.text} onChange={e => setNb({ ...nb, text: e.target.value })} />
        </div>
        <button className={btn} onClick={add}>Add to library</button>
      </Section>

      <Section id="admin-reviews" title={`Reviews (${reviews.length})`} hint="Remove any review that does not belong.">
        {reviews.length === 0 && <p className="text-sm font-serif italic text-stone-400">No reviews yet.</p>}
        {reviews.map(r => (
          <div key={r.id} className={row}>
            <div className="min-w-0">
              <span className="font-serif text-sm text-stone-800 dark:text-stone-200">{club.nameOf(r.uid)} · {r.rating}/5 · {club.allBooks.find(b => b.id === r.bookId)?.title || r.bookId}</span>
              {r.text && <span className="block text-sm font-serif text-stone-500 mt-1 whitespace-pre-wrap">{r.text}</span>}
            </div>
            <button aria-label="Delete review" className="self-start sm:self-center p-3 text-stone-400 hover:text-red-500" onClick={() => club.deleteReview(r.id)}><TrashIcon className="w-5 h-5" /></button>
          </div>
        ))}
      </Section>

      {club.error && <p className="text-xs font-bold text-red-500">{club.error}</p>}
    </div>
  );
};
