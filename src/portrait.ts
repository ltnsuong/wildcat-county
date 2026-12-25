import type { Who } from './content';
/** Hand-drawn style character busts, as SVG. */
export function portrait(who: Who): string {
  const c = {
    priya: { skin: '#b57a50', shade: '#965f3a', hair: '#2b1a17', coat: '#2f8f6b', shirt: '#fff6e3', brow: '#22130f', hat: '' },
    omar: { skin: '#a06a46', shade: '#825233', hair: '#1f1a1a', coat: '#f07a2b', shirt: '#33414f', brow: '#1f1a1a', hat: '#ffcf33' },
    marta: { skin: '#f3cba9', shade: '#dea781', hair: '#e7c26a', coat: '#7a3f8c', shirt: '#fdf4ff', brow: '#a57d2e', hat: '' },
    anton: { skin: '#dba27a', shade: '#bf8159', hair: '#d9d9d6', coat: '#2c4a78', shirt: '#ffffff', brow: '#b6b6b0', hat: '' },
    linh: { skin: '#f0c49c', shade: '#d79f74', hair: '#1d1a22', coat: '#1f7fc4', shirt: '#ffffff', brow: '#1d1a22', hat: '' }, kaito: { skin: '#e6b48a', shade: '#c98f62', hair: '#3a3a40', coat: '#18253f', shirt: '#ffffff', brow: '#2a2a30', hat: '#ffffff' }, rosa: { skin: '#8a5636', shade: '#6f4228', hair: '#2a1a18', coat: '#e0567a', shirt: '#fff1c9', brow: '#1f1212', hat: '' },
  }[who];
  const hairBack = { priya: `<path d="M52 92c-14-60 20-82 50-80s58 26 46 82c-2 26-8 44-16 52l-64-2c-10-12-14-30-16-52z" fill="${c.hair}"/>`, omar: '', marta: `<path d="M50 88c-10-52 20-76 50-76s62 24 50 76c2 22 0 34-14 38H64c-14-6-16-20-14-38z" fill="${c.hair}"/>`, anton: `<path d="M56 86c-6-44 16-64 44-64s50 20 44 64z" fill="${c.hair}"/>`, linh: `<path d="M54 90c-12-54 16-72 46-72s58 18 46 72c0 12-2 20-6 26H60c-4-6-6-14-6-26z" fill="${c.hair}"/>`, kaito: '', rosa: `<circle cx="100" cy="58" r="50" fill="${c.hair}"/><circle cx="58" cy="76" r="22" fill="${c.hair}"/><circle cx="142" cy="76" r="22" fill="${c.hair}"/>` }[who];
  const hairFront = {
    priya: `<path d="M60 78c0-34 18-48 42-48 26 0 40 18 39 48-14-4-24-14-30-26-10 14-28 24-51 26z" fill="${c.hair}"/><circle cx="144" cy="104" r="4" fill="#ffd76a"/><circle cx="57" cy="104" r="4" fill="#ffd76a"/>`,
    omar: `<path d="M56 72h88c2-30-16-46-44-46S54 42 56 72z" fill="${c.hat}"/><path d="M94 26h12v44H94z" fill="#fff" opacity=".45"/><path d="M46 72c18-7 90-7 108 0 2 5 0 8-4 8-24-5-76-5-100 0-4 0-6-3-4-8z" fill="#f0b81f"/><path d="M66 122c4 24 20 32 34 32s30-8 34-32c-6 10-20 12-34 12s-28-2-34-12z" fill="${c.hair}"/>`,
    marta: `<path d="M58 80c-2-36 18-52 44-52s42 18 40 50c-8-18-22-26-34-28-14 10-34 14-50 30z" fill="${c.hair}"/><g fill="none" stroke="#3a2b4a" stroke-width="3.5"><circle cx="82" cy="94" r="13"/><circle cx="118" cy="94" r="13"/><path d="M95 93q5-4 10 0"/></g>`,
    anton: `<path d="M58 78c-2-30 12-44 42-44s46 14 42 44c-4-14-10-20-18-24-16 6-34 6-50 0-8 6-12 12-16 24z" fill="${c.hair}"/><path d="M78 116c8-8 16-7 22-2 6-5 14-6 22 2-6 8-16 8-22 3-6 5-16 5-22-3z" fill="${c.hair}"/>`,
    linh: `<path d="M58 82c-2-36 16-52 42-52s44 16 42 52c-6-12-12-20-20-24-14 4-44 4-46 0-8 6-14 12-18 24z" fill="${c.hair}"/><path d="M76 146l24 10 24-10-6 18-18-8-18 8z" fill="#ffb52e"/>`,
    rosa: `<path d="M58 80c0-32 18-46 42-46s42 14 42 46c-10-12-22-20-42-20s-32 8-42 20z" fill="${c.hair}"/><path d="M52 62c20-26 76-26 96 0l-5 11c-22-20-64-20-86 0z" fill="#ffd23c"/><circle cx="57" cy="112" r="5" fill="#ffd23c"/><circle cx="143" cy="112" r="5" fill="#ffd23c"/>`,
    kaito: `<path d="M58 66h84c4-24-14-38-42-38S54 42 58 66z" fill="#fff"/><path d="M56 64c14-6 74-6 88 0l-2 12c-22-6-62-6-84 0z" fill="#18253f"/><path d="M60 76c18-5 62-5 80 0-6 7-74 7-80 0z" fill="#0c1424"/><circle cx="100" cy="66" r="7" fill="#ffc928"/><path d="M62 116c2 26 18 32 38 32s36-6 38-32c-8 8-20 9-38 9s-30-1-38-9z" fill="${c.hair}"/>`,
  }[who];
  const mouth = who === 'anton' ? '<path d="M92 126q8 6 16 0" stroke="#8c3b2e" stroke-width="3" fill="none" stroke-linecap="round"/>' : `<path d="M84 118q16 18 32 0z" fill="#8c2f2b"/><path d="M87 119q13 6 26 0z" fill="#fff"/>`;
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${hairBack}<path d="M18 200c2-40 26-54 54-58h56c28 4 52 18 54 58z" fill="${c.coat}"/><path d="M76 140h48l-24 44z" fill="${c.shirt}"/><path d="M84 124h32v24q-16 16-32 0z" fill="${c.shade}"/>
  <path d="M76 140l24 42-14 16-28-50zM124 140l-24 42 14 16 28-50z" fill="#000" opacity=".14"/><ellipse cx="57" cy="96" rx="8" ry="12" fill="${c.shade}"/><ellipse cx="143" cy="96" rx="8" ry="12" fill="${c.shade}"/><path d="M58 84c0-34 18-48 42-48s42 14 42 48c0 38-20 58-42 58S58 122 58 84z" fill="${c.skin}"/>
  <ellipse cx="72" cy="110" rx="9" ry="6" fill="#ff7a5c" opacity=".28"/><ellipse cx="128" cy="110" rx="9" ry="6" fill="#ff7a5c" opacity=".28"/>
  <g class="eyes"><ellipse cx="82" cy="94" rx="7" ry="8.5" fill="#fff"/><ellipse cx="118" cy="94" rx="7" ry="8.5" fill="#fff"/><circle cx="83" cy="95" r="4.8" fill="#2b2320"/><circle cx="117" cy="95" r="4.8" fill="#2b2320"/><circle cx="85" cy="93" r="1.6" fill="#fff"/><circle cx="119" cy="93" r="1.6" fill="#fff"/></g>
  <path d="M72 80q9-7 19-2M109 78q10-5 19 2" stroke="${c.brow}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M99 98q-5 10 2 12" stroke="${c.shade}" stroke-width="3.5" fill="none" stroke-linecap="round"/>${mouth}${hairFront}</svg>`;
}
/** Puzzle pieces: each has its own shape and colour. */
const G = (id: string, a: string, b: string) => `<radialGradient id="${id}" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
export const PIECE_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${G('p0', '#6b5a7e', '#17121f')}${G('p1', '#8fe3ff', '#1573d6')}${G('p2', '#ffe2a6', '#d98a2b')}${G('p3', '#ffef8a', '#f0a800')}${G('p4', '#ff9a86', '#c9211a')}${G('pc', '#ffffff', '#8a5cf0')}</defs></svg>`;
export const PIECE_ART = [
  '<path d="M50 6c14 22 32 36 32 56a32 32 0 01-64 0C18 42 36 28 50 6z" fill="url(#p0)"/><path d="M32 60c0-10 6-18 12-26-2 14-6 20-4 32 0 6-8 4-8-6z" fill="#fff" opacity=".55"/><path d="M58 84c10-2 16-9 17-18" stroke="#f3a53a" stroke-width="5" fill="none" stroke-linecap="round"/>',
  '<path d="M52 5c4 16 28 26 28 54a30 30 0 01-60 2c0-14 8-20 12-32 5 5 8 9 9 14C50 34 54 20 52 5z" fill="url(#p1)"/><path d="M50 52c4 8 14 12 14 24a14 14 0 01-28 0c0-9 10-13 14-24z" fill="#fff" opacity=".85"/>',
  '<path d="M14 40L38 12l34 4 16 30-12 34-40 8L12 68z" fill="url(#p2)"/><path d="M14 40l30 4 28-28M44 44l-8 44M44 44l44 2" stroke="#a8641a" stroke-width="3" fill="none" opacity=".5"/><g fill="#8a4f12" opacity=".5"><circle cx="58" cy="62" r="4"/><circle cx="28" cy="58" r="3.5"/><circle cx="66" cy="32" r="3"/><circle cx="36" cy="28" r="3"/></g>',
  '<path d="M14 64c0-28 14-44 36-44s36 16 36 44z" fill="url(#p3)"/><path d="M43 20h14v42H43z" fill="#fff" opacity=".5"/><path d="M6 62h88c3 10-2 16-10 16H16C8 78 3 72 6 62z" fill="#f0a800"/><path d="M10 64h80" stroke="#fff" stroke-width="3" opacity=".6"/>',
  '<g stroke="url(#p4)" fill="none"><circle cx="50" cy="50" r="34" stroke-width="13"/></g><path d="M50 18v64M18 50h64" stroke="#d6362a" stroke-width="11"/><circle cx="50" cy="50" r="13" fill="#ffe0da"/><circle cx="50" cy="50" r="6" fill="#a81912"/><path d="M26 32a32 32 0 0118-13" stroke="#fff" stroke-width="5" opacity=".7" fill="none" stroke-linecap="round"/>',
];
export const SHOT_ART = '<circle cx="50" cy="50" r="38" fill="url(#pc)"/><g fill="none" stroke="#fff" stroke-width="5"><circle cx="50" cy="50" r="9"/><circle cx="50" cy="50" r="20" opacity=".8"/><circle cx="50" cy="50" r="31" opacity=".5"/></g>';
export const SPECIAL_ART: Record<string, string> = {
  h: '<g fill="#fff" stroke="#17323f" stroke-width="3"><path d="M4 50l18-14v9h56v-9l18 14-18 14v-9H22v9z"/></g>', v: '<g fill="#fff" stroke="#17323f" stroke-width="3" transform="rotate(90 50 50)"><path d="M4 50l18-14v9h56v-9l18 14-18 14v-9H22v9z"/></g>',
  b: '<g><rect x="30" y="34" width="12" height="36" rx="4" fill="#e8372a" stroke="#fff" stroke-width="3"/><rect x="44" y="34" width="12" height="36" rx="4" fill="#e8372a" stroke="#fff" stroke-width="3"/><rect x="58" y="34" width="12" height="36" rx="4" fill="#e8372a" stroke="#fff" stroke-width="3"/><path d="M50 34c0-10 10-8 12-18" stroke="#17323f" stroke-width="4" fill="none"/><circle cx="63" cy="14" r="6" fill="#ffd23c"/></g>', '': '', c: '',
};
export const STAR = '<svg viewBox="0 0 24 24" class="ico star"><path d="M12 1.8l3.1 6.4 7 .9-5.1 4.9 1.3 7L12 17.6 5.7 21l1.3-7L1.9 9.1l7-.9z" fill="#ffc928" stroke="#c98200" stroke-width="1.3" stroke-linejoin="round"/></svg>';
export const COIN = '<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="12" r="10" fill="#ffd34d" stroke="#c98200" stroke-width="1.5"/><path d="M12 5.5c2.5 3.6 4.6 5.4 4.6 8a4.6 4.6 0 01-9.2 0c0-2.6 2.1-4.4 4.6-8z" fill="#8a5a00"/></svg>';
