import { native, SITE } from './native';
/** The screens of the shared field: find one, invite friends, pay, watch it produce. */
import { play } from './chime';
import { about, short } from './land';
import { nameOf, type Name } from './neighbours';
import { COIN } from './portrait';
import * as F from './shared';

export interface Net extends Name { key: string; book?: F.Book }
export interface PartnersHost {
  net(): Net | undefined; signUp(): Promise<boolean>; money(): number; add(n: number): void; store(): void; tip(t: string): void; gain(n: number): void;
  card(html: string): Promise<number>; /** Shows a message and gives null when there is no connection. */ ask<R>(f: () => Promise<R>): Promise<R | null>; earn(missing: number): Promise<boolean>; prize(): string; close: string;
}
const $n = (n: number) => `$${short(n)}`, pct = (v: number) => `${Math.round(v * 100)}%`;
export const RIG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 42L24 4l12 38M16 30h16M19 19h10M14 36l18-6M34 36l-18-6M17 26l12-7M31 26l-12-7" fill="none" stroke="#d23c2e" stroke-width="3" stroke-linejoin="round"/><path d="M5 41h38v4H5z" fill="#46525e"/></svg>';
const WHY: Record<string, string> = { full: 'This field already has five partners.', started: 'This field already produces oil. New partners can only join before that.', 'no such field': 'There is no field with this number.', 'has field': 'You already have a shared field.', 'no field': 'You have no shared field any more.', 'too little': 'Your partners have just paid. Look again.' };
/** An invitation in the address: the number of a field. */
export const invited = () => { const m = /^#field=(\d{6})$/.exec(globalThis.location?.hash ?? ''); return m ? +m[1] : 0; };

export function makePartners(h: PartnersHost) {
  let last: F.Field | null = null, invite = invited();
  /** Moves the money that the server knows about but the phone does not. Gives back the new income. */
  function settle(f: F.Field) { const net = h.net(); if (!net) return 0; const { book, pay, get } = F.balance(net.book, f); net.book = book; if (pay || get) h.add(get - pay); h.store(); last = f; return get; }
  /** A refusal of the server is explained; only a lost connection is an error. */
  async function call(f: () => Promise<F.Field | null>): Promise<F.Field | null | 'no'> {
    let why = ''; const r = await h.ask(async () => { try { return { f: await f() }; } catch (e) { why = WHY[(e as Error).message] ?? ''; if (why) return { f: null }; throw e; } }); if (!r) return 'no';
    if (why) { await h.card(`<div class="card"><h2>That did not work</h2><p>${why}</p><button class="go" data-v="1">Go on</button></div>`); return 'no'; } if (r.f) settle(r.f); return r.f;
  }
  /** What has happened since the player last looked. */
  async function news(f: F.Field) {
    const b = h.net()?.book; if (!b || (b.stage === f.stage && b.dry === f.dry)) return; const was = b.stage, dry = f.dry - b.dry; b.stage = f.stage; b.dry = f.dry; h.store();
    const show = (title: string, text: string) => h.card(`<div class="card newsy"><div class="cut">${F.cut(f)}</div><h2>${title}</h2><p>${text}</p><button class="go" data-v="1">Go on</button></div>`);
    if (f.stage === 1 && dry > 0) { play.no(); await show('A dry well', `This well found only water. That is normal: many exploration wells are dry. The partners have learned from it, and the next well finds oil with a chance of ${pct(F.chance(f.dry))}.`); return; }
    if (f.stage === was) return; play.win(); h.gain(20);
    if (f.stage === 1) await show('A dome!', 'The survey shows a dome in the rock. Oil may be trapped under its top. Now a well must prove it.');
    else if (f.stage === 2) await show('Oil!', 'The exploration well has found oil. Nobody knows yet how much. An appraisal well will show it.');
    else if (f.stage === 3) await show(f.rocks > 1.2 ? 'A very good field' : f.rocks > 1.1 ? 'A good field' : 'A normal field', `The appraisal well shows ${f.rocks > 1.1 ? 'more oil than expected' : 'about as much oil as expected'}. Now you can plan the production wells.`);
    else if (f.stage === 4) await show('The wells are ready', 'All production wells are drilled. Only the plant and the pipeline are missing.');
    else if (f.stage === 5) await show('First oil!', `The field will pay about ${$n(about(f.whole))} in all. Each partner gets a share as large as the part they paid. The income is highest now and falls day by day.`);
    else await show('The field is empty', `You paid ${$n(f.paid)} and earned ${$n(f.earned)}. Leave this field and start the next one with your partners!`);
  }
  async function share(f: F.Field) {
    const url = `${native ? SITE : location.origin + location.pathname}#field=${f.code}`, text = `Join my oil field in Wildcat County. Field number ${f.code}`; let done = '';
    try { if (navigator.share) { await navigator.share({ title: 'Wildcat County', text, url }); return; } await navigator.clipboard.writeText(`${text}: ${url}`); done = '<p><b>The invitation is copied.</b> Paste it into a message.</p>'; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    await h.card(`<div class="card"><h2>Invite friends</h2><p>Field number</p><p class="reward">${f.code}</p>${done}<p class="ask">Your friends open Shared field on the world map and type this number. Up to five players can own a field.</p><button class="go" data-v="1">Go on</button></div>`);
  }
  async function talk(key: string) { const v = await h.card(`<div class="card"><header class="end">${h.close}</header><h2>Say something</h2><div class="gos">${F.SAY.map((t, i) => `<button class="go plain" data-v="${i + 1}">${t}</button>`).join('')}</div></div>`); if (v) await call(() => F.say(key, v - 1)); }
  async function leave(f: F.Field, key: string) {
    if (f.stage < 6 && (await h.card(`<div class="card"><h2>Leave the field?</h2><p>${f.paid ? `You have paid ${$n(f.paid)}. You lose your share, and the money does not come back.` : 'You have not paid anything yet.'}</p><button class="go" data-v="0">Stay</button><button class="go plain" data-v="1">Leave the field</button></div>`)) !== 1) return false;
    // The last income is fetched first
    if ((await call(() => F.see(key))) === 'no') return false; if ((await h.ask(async () => { await F.quit(key); return true; })) !== true) return false; delete h.net()!.book; last = null; h.store(); return true;
  }
  const people = (f: F.Field) => `<ul class="mates">${f.partners.map((p) => { const part = F.share(f, p); return `<li${p.me ? ' class="me"' : ''}><b>${p.me ? 'You' : nameOf(p)}</b><span>${p.paid ? `${+(part * 100).toFixed(1)}%, paid ${$n(p.paid)}` : 'Has not paid yet'}</span><i style="width:${part * 100}%"></i>${p.say ? `<q>${p.say}</q>` : ''}</li>`; }).join('')}</ul>`;

  /** The player's field. Stays open until the player closes it. */
  async function own(f: F.Field, key: string) {
    for (;;) {
      await news(f); const st = F.STAGES[f.stage], left = f.need - f.fund, offer = F.offers(f, h.money()), me = f.partners.find((p) => p.me), room = f.stage < 5 && f.partners.length < F.MOST_PARTNERS, least = Math.min(left, Math.ceil(f.need / 100)), rate = F.perHour(f);
      const steps = `<p class="steps">${F.STAGES.map((_, i) => `<i class="${i < f.stage ? 'on' : i === f.stage ? 'is' : ''}"></i>`).join('')}</p>`;
      const now = st ? `<p class="tag">Step ${f.stage + 1} of 5</p><h2>${st.name}</h2><p>${st.why}${f.stage === 1 ? ` The chance is ${pct(F.chance(f.dry))}.` : ''}</p><div class="bar"><i style="width:${(100 * f.fund) / Math.max(1, f.need)}%"></i></div><p class="ask">${$n(f.fund)} of ${$n(f.need)} paid. ${f.partners.length < 2 ? 'You can pay alone, but with partners the field earns more.' : 'Your share is as large as the part you pay.'}</p>`
        : f.stage === 5 ? `<h2>The field produces oil</h2><p class="reward">${$n(rate)} an hour ${COIN}</p><p class="ask">You have earned ${$n(f.earned)} and paid ${$n(f.paid)}. The money comes by itself, also while you are away. ${pct(Math.min(1, f.remaining / Math.max(1, f.whole)))} of the income is still in the ground.</p>` : `<h2>The field is empty</h2><p>You paid ${$n(f.paid)} and earned ${$n(f.earned)}.</p>`;
      const pays = !st ? '' : offer.length ? offer.map((c, i) => `<button class="go${i < offer.length - 1 ? ' plain' : ''}" data-v="${10 + i}">Pay ${$n(c)}</button>`).join('') : `<button class="go" data-v="9">Play and win ${h.prize()}</button>`;
      const v = await h.card(`<div class="card list venture own"><header><h2>${F.fieldName(f.name)}</h2>${h.close}</header><div class="cut">${F.cut(f)}</div><div class="what">${st ? steps : ''}${now}${st && !offer.length ? `<p class="short">You need at least ${$n(least)}.</p>` : ''}<div class="pays">${pays}${f.stage === 5 ? `<button class="go" data-v="3"${me?.helped ? ' disabled' : ''}>${me?.helped ? 'Wells checked today' : 'Check the wells: 4% more oil'}</button>` : ''}${f.stage === 6 ? '<button class="go" data-v="5">Look for the next field</button>' : ''}</div></div><div class="team"><h3>Partners, ${f.partners.length} of ${F.MOST_PARTNERS}</h3>${people(f)}<div class="pays">${room ? '<button class="go plain" data-v="1">Invite friends</button>' : ''}<button class="go plain" data-v="2">Say something</button>${f.stage < 6 ? '<button class="go plain" data-v="4">Leave</button>' : ''}</div></div></div>`);
      if (!v) return; let next: F.Field | null | 'no' = f;
      if (v === 1) { await share(f); next = await call(() => F.see(key)); } else if (v === 2) { await talk(key); next = last ?? f; } else if (v === 3) { next = await call(() => F.help(key)); if (next && next !== 'no') { play.pop(2); h.gain(10); } } else if (v === 4 || v === 5) { if (await leave(f, key)) return find(key); next = last ?? f; }
      else if (v === 9) { await h.earn(least - h.money()); next = await call(() => F.see(key)); } else if (v >= 10) { next = await call(() => F.pay(key, offer[v - 10])); if (next && next !== 'no') play.coin(); }
      if (next === 'no') next = await call(() => F.see(key)); if (next === 'no') return; if (!next) return find(key); f = next;
    }
  }
  /** Players without a field: join one, or start one. */
  async function find(key: string, code = 0): Promise<void> {
    for (;;) {
      if (code) { const f = await call(() => F.enter(key, code)); code = 0; if (f && f !== 'no') return own(f, key); }
      const all = await h.ask(() => F.open(key)); if (!all) return; const best = F.fitting(h.money()), sizes = [...new Set([Math.max(1, best - 1), best, Math.min(5, best + 1)])];
      const v = await h.card(`<div class="card list venture"><header><h2>Shared field</h2>${h.close}</header><p>Up to five players pay for one oil field together. Each one gets a share of the income, as large as the part they paid.</p>${all.length ? `<h3>Looking for partners</h3>${all.map((q, i) => `<article class="land"><div class="pic2">${F.cut({ stage: q.stage, dry: 0, remaining: 1, whole: 1 })}</div><div><b>${F.fieldName(q.name)}</b><p class="ask">${F.SIZES[q.size - 1][0]}, ${$n(F.SIZES[q.size - 1][1])}. ${F.STAGES[Math.min(4, q.stage)].name}. ${q.partners} of 5 partners</p></div><button class="go" data-v="${20 + i}">Join</button></article>`).join('')}` : ''}<h3>Start a new field</h3><div class="pays">${sizes.map((s) => `<button class="go${s === best ? '' : ' plain'}" data-v="${s}">${F.SIZES[s - 1][0]}<br>${$n(F.SIZES[s - 1][1])}</button>`).join('')}</div><p class="ask">Starting costs nothing. You pay step by step, and others can pay a part.</p><h3>Did a friend invite you?</h3><div class="typed"><input id="fieldcode" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="Field number" aria-label="Field number"><button class="go plain" data-v="10">Join</button></div></div>`);
      if (!v) return; if (v === 10) { code = +(document.querySelector<HTMLInputElement>('#fieldcode')?.value.replace(/\D/g, '') ?? 0); if (code < 100000) { code = 0; await h.card('<div class="card"><h2>Field number</h2><p>The number has six digits. Your friend sees it under Invite friends.</p><button class="go" data-v="1">Go on</button></div>'); } continue; }
      if (v >= 20) { code = all[v - 20].code; continue; }
      const f = await call(() => F.create(key, v)); if (f && f !== 'no') return own(f, key);
    }
  }
  async function open() {
    if (!h.net() && !(await h.signUp())) return; const key = h.net()!.key, f = await call(() => F.see(key)); if (f === 'no') return; const code = invite; invite = 0; if (code) history.replaceState(null, '', location.pathname + location.search);
    if (f && code && code !== f.code) await h.card('<div class="card"><h2>One field at a time</h2><p>You are invited to another field, but you already have one. Leave it first, or wait until it is empty.</p><button class="go" data-v="1">Go on</button></div>');
    return f ? own(f, key) : find(key, code);
  }
  return {
    open, /** An invitation waits to be answered. */ get invite() { return invite > 0; }, get field() { return last; },
    /** Fetches the income now and then. Quiet when there is no connection. */
    async sync() { const net = h.net(); if (!net?.book) return; const f = await F.see(net.key); if (!f) { delete net.book; last = null; h.store(); return; } const get = settle(f); if (net.book!.stage !== f.stage || net.book!.dry !== f.dry) h.tip(`News from ${F.fieldName(f.name)}! Open Shared field on the world map.`); else if (get > 0) h.tip(`Your shared field paid you ${$n(get)}.`); },
    /** A line for the world map. */
    line: () => (last ? `${F.fieldName(last.name)}: ${last.stage > 5 ? 'empty' : last.stage === 5 ? 'producing oil' : F.STAGES[last.stage].name.toLowerCase()}` : 'Pay for a field together and share its income'),
  };
}
