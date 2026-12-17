import { Sigil } from '../Regalia';
import { DEV_TOOLS } from '../../devtools';
import React, { useEffect, useState } from 'react';
import { COMMON_SLOTS, UNCOMMON_SLOTS, BUNDLES, FINISH_NAMES, GUARANTEE_TEXT, PACK_PRICE, PACK_SIZE, RARITIES, RARITY_NAMES, packOdds } from '../../economy/odds';
import { VALOR_EARN, STARSTONE_OFFERS, buyPacks, buyStarstones, useProfile } from '../../economy/profile';
import type { Pack } from '../../economy/packs';

const seed = () => (crypto.getRandomValues(new Uint32Array(1))[0] ^ Date.now()) >>> 0;
const pct = (x: number) => (x >= 0.1 ? `${(x * 100).toFixed(0)}%` : x >= 0.01 ? `${(x * 100).toFixed(1)}%` : `${(x * 100).toFixed(2)}%`);
const oneIn = (x: number) => `1 in ${Math.round(1 / x).toLocaleString()}`;

export function Wallet() {
  const p = useProfile();
  return (
    <div className="wallet" role="group" aria-label="Balances">
      <div className="balance valor" title="Valor earned by playing">
        <ValorGem /><div><small>Valor</small><b>{p.valor.toLocaleString()}</b></div>
      </div>
      <div className="balance stones" title="Starstones · premium currency">
        <StarstoneGem /><div><small>Starstones</small><b>{p.starstones.toLocaleString()}</b></div>
      </div>
    </div>
  );
}

export const ValorGem = () => (
  <svg viewBox="0 0 44 48" aria-hidden="true">
    <path d="M22 2 40 21 22 46 4 21Z" fill="#604121" stroke="#efc278"/>
    <path d="M22 2 4 21 22 14 40 21Z" fill="#ffe5a3"/>
    <path d="M22 6 36 21 22 42 8 21Z" fill="#217ab1" stroke="#152942" strokeWidth="2"/>
    <path d="M22 6 8 21 17 19ZM22 6 27 19 36 21Z" fill="#87e8ff"/>
    <path d="M8 21 17 19 22 42Z" fill="#18447f"/>
    <path d="M36 21 27 19 22 42Z" fill="#29a8db"/>
    <path d="M22 6 17 19 22 32 27 19Z" fill="#c8ffff"/>
    <path d="M17 19 22 32 27 19Z" fill="#57cfec"/>
    <path d="M4 21 22 46 40 21 22 41Z" fill="#dda75d"/>
    <path d="M22 46 40 21 22 41Z" fill="#fff2b6"/>
  </svg>
);

export const StarstoneGem = () => (
  <svg viewBox="0 0 44 48" aria-hidden="true">
    <path d="M10 11 22 17 34 11 28 24 34 37 22 31 10 37 16 24Z" stroke="#dca765" fill="#5d398c"/>
    <path d="M22 1 28 18 43 24 28 30 22 47 16 30 1 24 16 18Z" fill="#5c2b9a" stroke="#ffdc8a" strokeLinejoin="round"/>
    <path d="M22 4 22 24 16 18ZM4 24 22 24 16 30ZM22 44 22 24 28 30ZM40 24 22 24 28 18Z" fill="#b178fc"/>
    <path d="M22 4 28 18 22 24 16 18 4 24 22 24Z" fill="#eacaff"/>
    <path d="M22 13 24 22 32 24 24 26 22 35 20 26 12 24 20 22Z" fill="white"/>
  </svg>
);

export const PackArt = ({ width = 300 }: { width?: number }) => (
  <div className="packart" style={{ width, height: Math.round(width * 1.57) }}>
    <img src={`${import.meta.env.BASE_URL}v02/shop/info.webp`} alt="" />
    <div className="pa-sub">SET 1 · {PACK_SIZE} CARDS</div>
  </div>
);

export function Shop({ onBack, onOpened }: { onBack: () => void; onOpened: (packs: Pack[]) => void }) {
  const profile = useProfile();
  const [odds, setOdds] = useState(false);
  const [pending, review] = useState<{ bundle: typeof BUNDLES[number]; currency: 'valor' | 'starstones' } | null>(null);
  const [msg, setMsg] = useState('');
  const cancel = React.useRef<HTMLButtonElement>(null);
  const origin = React.useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!pending && !odds) return;
    origin.current = document.activeElement as HTMLElement;
    cancel.current?.focus();
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { review(null); setOdds(false); }
    };
    window.addEventListener('keydown', escape);
    return () => { window.removeEventListener('keydown', escape); origin.current?.focus(); };
  }, [pending, odds]);
  const cost = pending ? pending.bundle.packs * PACK_PRICE[pending.currency] : 0;
  const funds = pending ? profile[pending.currency] : 0;
  const unit = pending?.currency === 'valor' ? 'Valor' : 'Starstones';
  const buy = () => {
    if (!pending || funds < cost) return;
    const r = buyPacks(pending.bundle.packs, pending.currency, seed());
    if ('error' in r) setMsg(r.error); else onOpened(r.packs);
  };
  return (
    <div className="screen hall market">
      <header inert={!!pending || odds} className="screen-top">
        <button className="btn shopx-back-link" onClick={onBack}>← Menu</button>
        <h2><Sigil name="shop"/>Shop</h2>
        <div className="spacer"/>
        <button className="btn" onClick={() => setOdds(true)}>See pack odds</button>
        <Wallet/>
      </header>
      <main inert={!!pending || odds}>
        <aside>
          <div className="market-cover" role="img" aria-label="The Shattered Crown"/>
          <h3>Inside each pack</h3>
          <p>{COMMON_SLOTS} Commons · {UNCOMMON_SLOTS} Uncommons<br/>1 Hero or special printing<br/>1 guaranteed foil</p>
          <small>Earn {VALOR_EARN.match} Valor per AI match, {VALOR_EARN.win} more for a win and {VALOR_EARN.firstWinOfDay} extra for your first win each day.</small>
        </aside>
        <section>
          <div className="market-heading"><div><small>Set 1 &nbsp; / &nbsp; {PACK_SIZE} cards per pack</small><h2>The Shattered Crown</h2></div>
            {profile.lastOpening ? <button className="btn gold" onClick={() => onOpened(profile.lastOpening!)}>
              Resume packs · {(profile.reveal?.index ?? 0) + 1} / {profile.lastOpening.length}
            </button> : <span>Choose a price to review your purchase.</span>}</div>
          <div className="offers">
            {BUNDLES.map(b => <article key={b.packs}>
              <h3>{b.packs} {b.packs === 1 ? 'pack' : 'packs'}</h3>
              <div className="pack-scene" style={{backgroundPosition: scenes[b.packs]}}/>
              <p>{b.guarantee ? GUARANTEE_TEXT[b.guarantee].replace('at least 1', 'Guaranteed · 1') : b.boost === 1 ? 'Standard odds' : 'Improved odds'}</p>
              <div className="pay">
                {(['valor','starstones'] as const).map(currency => {
                  const price = b.packs * PACK_PRICE[currency];
                  const name = currency === 'valor' ? 'Valor' : 'Starstones';
                  const locked = currency === 'starstones' && !DEV_TOOLS;
                  return <button disabled={locked} key={currency} className={currency} aria-label={locked ? 'Starstone packs unavailable' : `${b.packs} ${b.packs === 1 ? 'pack' : 'packs'} for ${price.toLocaleString()} ${name}`}
                    onClick={() => { setMsg(''); review({bundle:b, currency}); }}>
                    {currency === 'valor' ? <ValorGem/> : <StarstoneGem/>}{locked ? 'Unavailable' : price.toLocaleString()}
                  </button>;
                })}
              </div>
            </article>)}
          </div>
          <footer><StarstoneGem/><div><b>Starstones</b><p>Real-money purchases are unavailable. Both currencies give the same cards and odds.</p></div>
            {DEV_TOOLS && STARSTONE_OFFERS.map(o => <button className="btn" key={o.id} onClick={() => buyStarstones(o.id)}>Test +{o.stones}</button>)}
          </footer>
        </section>
      </main>
      {pending && <div className="modal-back" onClick={() => review(null)}>
        <section className="bill" role="dialog" aria-modal="true" aria-label="Review purchase" onClick={e => e.stopPropagation()}>
          <small>The Shattered Crown · Set 1</small>
          <h2>{pending.bundle.packs} {pending.bundle.packs === 1 ? 'pack' : 'packs'} · {pending.bundle.packs * PACK_SIZE} cards</h2>
          <p>{pending.bundle.guarantee ? 'Includes ' + GUARANTEE_TEXT[pending.bundle.guarantee] + '.' : 'One guaranteed foil in every pack.'}</p>
          <p>Chance of a standard Mythic per pack · {pct(packOdds(pending.bundle.boost).anyOf.mythic)} before guarantees</p>
          <dl><dt>Balance</dt><dd>{funds.toLocaleString()} {unit}</dd>
            <dt>Cost</dt><dd>{cost.toLocaleString()} {unit}</dd>
            <dt>{funds >= cost ? 'After purchase' : 'Still needed'}</dt><dd>{Math.abs(funds - cost).toLocaleString()} {unit}</dd></dl>
          {funds < cost && <p>{unit === 'Valor' ? 'Play matches to earn Valor.' : 'Starstone purchases are unavailable. You can use Valor instead.'}</p>}
          {msg && <p role="alert">{msg}</p>}
          <div><button ref={cancel} className="btn" onClick={() => review(null)}>Cancel</button>
          {funds >= cost && <button className="btn gold" onClick={buy}>Spend {cost.toLocaleString()} {unit}</button>}</div>
        </section>
      </div>}
      {odds && <OddsModal onClose={() => setOdds(false)} />}
    </div>
  );
}

// Centres of the painted bundle illustrations on the original 1536 × 1024 board.
const scenes: Record<number,string> = {
  1:'-128px -316px', 5:'-585px -316px', 10:'-1041px -316px', 25:'-1499px -316px',
  50:'-209px -659px', 100:'-808px -659px', 250:'-1415px -659px',
};

/** Published odds, computed from the same tables the pack opener uses. */
export function OddsModal({ onClose }: { onClose: () => void }) {
  const dialog = React.useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus({preventScroll:true}); }, []);
  const all = BUNDLES.map((b) => ({ b, o: packOdds(b.boost) }));
  const row = (label: string, f: (o: ReturnType<typeof packOdds>) => number, asOneIn = false) => (
    <tr key={label}><td>{label}</td>{all.map(({ b, o }) => <td key={b.packs}>{asOneIn ? oneIn(f(o)) : pct(f(o))}</td>)}</tr>
  );
  return (
    <div className="modal-back" onClick={onClose}>
      <div ref={dialog} tabIndex={-1} className="detail" style={{ flexDirection: 'column', alignItems: 'stretch', maxHeight: 820, overflow: 'auto' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Pack odds">
        <h3 style={{ fontFamily: 'var(--display)', color: '#f0c95a', margin: 0 }}>Pack odds · The Shattered Crown</h3>
        <p className="note">Per pack before guarantees. Standard cards include foils. Special printings can replace the Hero card. A guarantee may replace the last Hero card or upgrade the last foil.</p>
        <table className="odds">
          <thead><tr><th>Per pack</th>{all.map(({ b }) => <th key={b.packs}>{b.packs} {b.packs === 1 ? 'pack' : 'packs'}</th>)}</tr></thead>
          <tbody>
            {RARITIES.map((r) => row(`Standard ${RARITY_NAMES[r]}`, (o) => o.anyOf[r]))}
            {RARITIES.map((r) => row(`Foil slot · ${RARITY_NAMES[r]}`, (o) => o.foilOf[r]))}
            {row(`Foil is ${FINISH_NAMES.holo}`, (o) => o.finish.holo)}
            {row(`Foil is ${FINISH_NAMES.gilded}`, (o) => o.finish.gilded)}
            {row(`Foil is ${FINISH_NAMES.prismatic}`, (o) => o.finish.prismatic)}
            {row(`Foil is ${FINISH_NAMES.rainbow}`, (o) => o.finish.rainbow)}
            {row('Alternate Art', (o) => o.alt, true)}
            {row('Alternate Art in foil', (o) => o.altFoil, true)}
            {row('Masterwork (Gilded)', (o) => o.masterwork, true)}
            {row('Omega Masterwork (Gilded)', (o) => o.omega, true)}
            <tr><td>Bundle guarantee</td>{all.map(({ b }) => <td key={b.packs} style={{ fontSize: 12 }}>{b.guarantee ? GUARANTEE_TEXT[b.guarantee] : '—'}</td>)}</tr>
          </tbody>
        </table>
        <div style={{ textAlign: 'right' }}><button type="button" className="btn gold" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
