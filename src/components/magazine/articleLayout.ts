/**
 * 매거진 본문 정리(2026-12-01). 관리자 글쓰기(Quill)에서 블로그처럼 한 줄씩, 가운데 정렬·큰 글자로 쓰고
 * 빈 줄로 문단을 나누는 글이 많다. 그대로 그리면 줄마다 끊기고, 목록·체크리스트도 그냥 글줄로 보인다.
 * 그래서 ‘한 줄씩 쓰는 글’은 고객 화면에 그릴 때 잡지 글처럼 다시 짠다(저장된 글은 바꾸지 않는다).
 *
 * - 빈 줄 사이의 줄들 → 왼쪽 정렬 문단 하나(첫 문단은 굵은 도입 문단)
 * - 구역 제목(h1·h2) → 번호 붙는 구역 제목(앞 이모지는 뺀다). 느낌표·마침표로 끝나는 ‘제목’은 강조 문단
 * - 굵은 한 줄(문장이 아닌 짧은 줄) → 소제목. 글에 구역 제목이 없으면 번호 붙는 구역 제목
 * - ‘☐ 항목’ → 체크리스트 상자(바로 위 굵은 줄은 상자 안 묶음 이름)
 * - 굵은 ‘01 …’·‘꿀팁 1. …’ 줄 + 아래 설명 → 번호 목록
 * - ‘이름 : 설명’ / ‘이름 · 설명’ 줄 2개 이상 → 이름·설명 표
 * - 이모지로 시작하는 줄 3개 이상 → 아이콘 목록,  ‘⚠️ …’ → 주의 상자
 * - 따옴표로 감싼 한 줄 → 인용,  ‘📷 …’ → 바로 옆 사진의 설명,  ‘출처’ 아래 → 출처 상자
 * 일반 글(문단마다 한 단락)은 빈 문단만 빼고 h1을 h2로 바꾸는 것 말고는 그대로 둔다.
 * 사진·슬라이더·위치 카드·목록·표 같은 블록은 손대지 않는다(사진은 figure로 감싼다).
 */
export interface ArticleBlock {
    /** 소문자 태그 이름. 글자 조각(텍스트 노드)은 '#text' */
    tag: string;
    /** class 속성 그대로(정렬 ql-align-center 등) */
    cls: string;
    /** 안쪽 HTML */
    html: string;
    /** 바깥 HTML(그대로 둘 때) */
    outer: string;
    /** 글자만 */
    text: string;
    /** 사진·영상·지도 같은 내용이 들어 있는지 */
    media: boolean;
    /** 사진만 든 줄인지(슬라이더·위치 카드·영상이 아닌 img) */
    image?: boolean;
}

const LINE_TAGS = new Set(['p', 'h3', 'h4']);
const TEXT_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const norm = (text: string) => text.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const blank = (text: string) => norm(text) === '';
const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (value: string) => escapeHtml(value).replace(/"/g, '&quot;');

const EMOJI = '(?:[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}][\\u{FE0F}\\u{200D}\\u{20E3}\\u{1F3FB}-\\u{1F3FF}\\p{Extended_Pictographic}]*)';
const LEAD_EMOJI = new RegExp(`^(?:${EMOJI}|\\s)+`, 'u');
const TRAIL_EMOJI = new RegExp(`(?:${EMOJI}|\\s)+$`, 'u');
const CHECK = /^[☐□▢☑✅]\s*/u;
const CHECK_STRICT = /^[☐□▢☑]/u;
const STEP = /^(?:[가-힣A-Za-z]{1,6}\s*)?0?\d{1,2}(?:[.)]\s*|\s+)(?=\S)/u;
const KV_COLON = /^(.{1,25}?)\s+[:：]\s+(.+)$/u;
const KV_DOT = /^(.{1,25}?)\s+·\s+(.+)$/u;
/** ‘이름 : 설명’을 먼저, 없으면 ‘이름 · 설명’ */
const splitKv = (text: string) => text.match(KV_COLON) || text.match(KV_DOT);
const WARN = /^⚠/u;
const CAPTION = /^\[?\s*(?:📷|📎)/u;
const QUOTE = /^["“'‘].{2,80}["”'’]$/u;
const SOURCE = /^(출처|참고|참고 자료|자료 출처|sources?)\s*:?$/iu;

export const isEmptyBlock = (b: ArticleBlock) => TEXT_TAGS.has(b.tag) && !b.media && blank(b.text);

/** 앞쪽 태그는 남기고, 앞에 붙은 `junk`(이모지·번호·체크 표시 등)만 뺀다 */
function stripLead(html: string, junk: RegExp, once = false): string {
    const tag = /<[^>]+>/y;
    const re = new RegExp(junk.source.replace(/^\^/, ''), `${junk.flags.replace(/[gy]/g, '')}y`);
    const space = /(?:\s|&nbsp;)+/y;
    let i = 0, keep = '', removed = false;
    while (i < html.length) {
        tag.lastIndex = i;
        const t = tag.exec(html);
        if (t) { keep += t[0]; i = tag.lastIndex; continue; }
        space.lastIndex = i;
        if (space.exec(html)) { i = space.lastIndex; continue; }
        if (once && removed) break;
        re.lastIndex = i;
        const m = re.exec(html);
        if (m && m[0]) { i = re.lastIndex; removed = true; continue; }
        break;
    }
    return keep + html.slice(i);
}
const cleanHtml = (html: string) => html
    .replace(/&nbsp;/g, ' ')
    // 글쓴이가 칠한 글자색·배경색은 빼고 잡지 글 색으로(사진 태그는 그대로)
    .replace(/<(?!img\b)([a-z0-9]+)([^>]*?)\sstyle="[^"]*"/gi, '<$1$2')
    .replace(/\s?class="ql-size-(?:small|large|huge)"/g, '')
    .replace(/\s?class="ql-align-(?:center|right|justify)"/g, '');
const leadEmoji = (text: string) => (text.match(LEAD_EMOJI) || [''])[0].trim();
const noEmoji = (text: string) => norm(text).replace(LEAD_EMOJI, '').replace(TRAIL_EMOJI, '').trim();

/** 줄 전체가 굵은 글씨인지(이모지·공백만 남으면 굵음) */
function boldWhole(html: string): boolean {
    if (!/<(strong|b)[\s>]/.test(html)) return false;
    const rest = html.replace(/<(strong|b)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    return noEmoji(rest) === '' && !/\p{L}|\d/u.test(rest.replace(new RegExp(EMOJI, 'gu'), ''));
}
/** 문장으로 끝나는 줄(느낌표·마침표·물결, 또는 ‘…요/…다’) */
const sentence = (text: string) => /[.!?~。]$|[요다]$/u.test(noEmoji(text));
const exclaim = (text: string) => /[.!~。]$/u.test(noEmoji(text));

type Kind = 'check' | 'numbered' | 'kv' | 'warn' | 'caption' | 'quote' | 'source' | 'emo' | 'link' | 'prose';
interface Line { b: ArticleBlock; text: string; kind: Kind; bold: boolean }

function classify(b: ArticleBlock): Line {
    const text = norm(b.text);
    const bold = boldWhole(b.html);
    const bare = text.replace(LEAD_EMOJI, '');
    let kind: Kind = 'prose';
    if (/<a\s/i.test(b.html) || /https?:\/\//.test(text)) kind = 'link';
    else if (CHECK_STRICT.test(text)) kind = 'check';
    else if (SOURCE.test(text)) kind = 'source';
    else if (CAPTION.test(text)) kind = 'caption';
    else if (WARN.test(text)) kind = 'warn';
    else if (bold && STEP.test(bare)) kind = 'numbered';
    else if (splitKv(bare) && !/https?:/.test(text)) kind = 'kv';
    else if (QUOTE.test(text.replace(TRAIL_EMOJI, ''))) kind = 'quote';
    else if (leadEmoji(text) && bare) kind = 'emo';
    return { b, text, kind, bold };
}

/** 한 줄씩 쓰는 글인지: 본문 h3가 6줄 이상이고 문단보다 많거나, 가운데 정렬 줄이 대부분인 긴 글 */
export function isLineStyle(blocks: ArticleBlock[]): boolean {
    const filled = blocks.filter((b) => TEXT_TAGS.has(b.tag) && !b.media && !blank(b.text));
    const count = (tag: string) => filled.filter((b) => b.tag === tag).length;
    const h3 = count('h3');
    if (h3 >= 6 && h3 > count('p')) return true;
    const lines = filled.filter((b) => LINE_TAGS.has(b.tag));
    const centered = lines.filter((b) => /ql-align-center/.test(b.cls)).length;
    const blanks = blocks.filter(isEmptyBlock).length;
    return lines.length >= 10 && centered / lines.length >= 0.6 && blanks >= 3;
}

/** 일반 글: 빈 문단만 빼고 h1은 h2로 */
function layoutPlain(blocks: ArticleBlock[]): string {
    let out = '';
    for (const b of blocks) {
        if (b.tag === '#text') { if (!blank(b.text)) out += b.outer; continue; }
        if (isEmptyBlock(b)) continue;
        if (b.tag === 'h1') { out += `<h2${b.cls ? ` class="${escapeAttr(b.cls)}"` : ''}>${b.html}</h2>`; continue; }
        out += b.outer;
    }
    return out;
}

type Unit =
    | { t: 'blank' }
    | { t: 'heading'; b: ArticleBlock }
    | { t: 'image'; b: ArticleBlock }
    | { t: 'raw'; html: string }
    | { t: 'line'; line: Line };

/** 블록 목록을 고객 화면용 HTML로. 순수 함수(테스트는 이 함수를 쓴다). */
export function layoutBlocks(blocks: ArticleBlock[]): string {
    if (!isLineStyle(blocks)) return layoutPlain(blocks);

    const units: Unit[] = [];
    for (const b of blocks) {
        if (b.tag === '#text') { if (!blank(b.text)) units.push({ t: 'line', line: classify({ ...b, html: escapeHtml(norm(b.text)) }) }); continue; }
        if (isEmptyBlock(b)) { units.push({ t: 'blank' }); continue; }
        if (b.tag === 'h1' || b.tag === 'h2') { units.push({ t: 'heading', b }); continue; }
        if (b.media && b.image && TEXT_TAGS.has(b.tag)) { units.push({ t: 'image', b }); continue; }
        if (LINE_TAGS.has(b.tag) && !b.media) { units.push({ t: 'line', line: classify(b) }); continue; }
        units.push({ t: 'raw', html: b.outer });
    }

    const hasSections = units.some((u) => u.t === 'heading' && !exclaim(u.b.text));
    const out: string[] = [];
    let leadDone = false;
    let lastFigure = -1; // out 안에서 설명이 아직 없는 마지막 사진 자리
    let pendingCaption = '';

    const lineAt = (i: number) => (units[i]?.t === 'line' ? (units[i] as { line: Line }).line : null);
    /** i 다음의 빈 줄을 건너뛴 첫 자리 */
    const nextFilled = (i: number) => { let j = i; while (units[j]?.t === 'blank') j++; return j; };
    const isAlone = (i: number) => {
        const prev = units[i - 1], next = units[i + 1];
        const nextLine = lineAt(i + 1);
        const prevOk = !prev || prev.t !== 'line';
        const nextOk = !next || next.t !== 'line' || (!!nextLine && ['check', 'kv', 'emo', 'warn', 'numbered'].includes(nextLine.kind));
        return prevOk && nextOk;
    };
    const subhead = (l: Line) => l.bold && l.kind !== 'quote' && l.text.length <= 40 && !sentence(l.text);
    const heading = (html: string, level: 2 | 3) => `<h${level}>${stripLead(cleanHtml(html), LEAD_EMOJI)}</h${level}>`;

    /** 같은 종류 줄을 모은다(빈 줄을 사이에 두고 이어져도 같은 목록) */
    const run = (i: number, kind: Kind) => {
        const items: Line[] = [];
        let j = i;
        while (true) {
            const l = lineAt(j);
            if (l && l.kind === kind) { items.push(l); j++; continue; }
            const k = nextFilled(j);
            if (k > j && lineAt(k)?.kind === kind) { j = k; continue; }
            break;
        }
        return { items, end: j };
    };

    /** out 자리마다 일반 문단인지(이어진 문단은 마지막에 한 묶음으로 감싸 문단 사이를 좁힌다) */
    const proseAt = new Set<number>();
    const prose = (lines: Line[]) => {
        if (!lines.length) return;
        const html = lines.map((l) => stripLead(cleanHtml(l.b.html), /^$/u)).join(' ');
        if (leadDone) proseAt.add(out.length);
        out.push(`<p${leadDone ? '' : ' class="mw-lead"'}>${html}</p>`);
        leadDone = true;
    };
    const figure = (b: ArticleBlock) => {
        out.push(`<figure class="mw-figure">${cleanHtml(b.html).replace(/<br\s*\/?>/g, '')}</figure>`);
        lastFigure = out.length - 1;
        if (pendingCaption) { addCaption(pendingCaption); pendingCaption = ''; }
    };
    const addCaption = (html: string) => {
        out[lastFigure] = out[lastFigure].replace(/<\/figure>$/, `<figcaption>${html}</figcaption></figure>`);
        lastFigure = -1;
    };

    let i = 0;
    let para: Line[] = [];
    const flush = () => { prose(para); para = []; };
    while (i < units.length) {
        const u = units[i];
        if (u.t === 'blank') { flush(); i++; continue; }
        if (u.t === 'heading') {
            flush(); lastFigure = -1;
            if (exclaim(u.b.text)) out.push(`<p class="mw-emph">${stripLead(cleanHtml(u.b.html), LEAD_EMOJI)}</p>`);
            else { out.push(heading(u.b.html, 2)); leadDone = true; }
            i++; continue;
        }
        if (u.t === 'image') { flush(); figure(u.b); i++; continue; }
        if (u.t === 'raw') { flush(); lastFigure = -1; out.push(u.html); i++; continue; }

        const l = u.line;
        if (l.kind === 'caption') {
            flush();
            let html = stripLead(cleanHtml(l.b.html), /^\[?\s*(?:📷|📎)\s*/u);
            if (l.text.startsWith('[')) html = html.replace(/\]((?:\s|<\/[^>]+>)*)$/, '$1');
            if (lastFigure >= 0 && units.slice(0, i).reverse().find((x) => x.t !== 'blank')?.t === 'image') addCaption(html);
            else if (units[nextFilled(i + 1)]?.t === 'image') pendingCaption = html;
            else out.push(`<p class="mw-caption">${html}</p>`);
            i++; continue;
        }
        if (l.kind === 'source') {
            flush();
            const items: string[] = [];
            let j = i + 1;
            for (; j < units.length; j++) {
                const x = units[j];
                if (x.t === 'heading') break;
                if (x.t === 'line') items.push(`<li>${cleanHtml(x.line.b.html)}</li>`);
            }
            out.push(`<div class="mw-sources"><p class="mw-sources-t">${escapeHtml(l.text)}</p><ul>${items.join('')}</ul></div>`);
            i = j; continue;
        }
        if (l.kind === 'quote') {
            flush();
            out.push(`<blockquote class="mw-quote"><p>${escapeHtml(l.text.replace(TRAIL_EMOJI, ''))}</p></blockquote>`);
            i++; continue;
        }
        if (l.kind === 'link') {
            flush();
            let html = cleanHtml(l.b.html);
            // 글자로만 쓴 주소는 누를 수 있게
            if (!/<a\s/i.test(html)) html = html.replace(/https?:\/\/[^\s<"']+/g, (url) => `<a href="${escapeAttr(url)}" rel="noopener">${url}</a>`);
            out.push(`<p class="mw-link">${html}</p>`);
            i++; continue;
        }

        // 체크리스트: 굵은 묶음 이름 + ☐ 항목들(여러 묶음이 이어지면 한 상자)
        if (l.kind === 'check' || (subhead(l) && lineAt(i + 1)?.kind === 'check')) {
            flush();
            const parts: string[] = [];
            let j = i;
            while (true) {
                const head = lineAt(j);
                let title = '';
                if (head && head.kind !== 'check' && subhead(head) && lineAt(j + 1)?.kind === 'check') { title = noEmoji(head.text); j++; }
                if (lineAt(j)?.kind !== 'check') break;
                const r = run(j, 'check');
                parts.push(`${title ? `<p class="mw-check-t">${escapeHtml(title)}</p>` : ''}<ul>${r.items.map((x) => `<li>${stripLead(cleanHtml(x.b.html), CHECK)}</li>`).join('')}</ul>`);
                j = r.end;
                const k = nextFilled(j);
                const nh = lineAt(k);
                if (nh && (nh.kind === 'check' || (subhead(nh) && lineAt(k + 1)?.kind === 'check'))) { j = k; continue; }
                break;
            }
            out.push(`<div class="mw-check">${parts.join('')}</div>`);
            i = j; continue;
        }

        if (l.kind === 'numbered') {
            // 번호 줄 + 그 아래 설명 줄(빈 줄·다음 번호 줄 전까지)
            const items: { title: string; desc: string[] }[] = [];
            let j = i;
            while (lineAt(j)?.kind === 'numbered') {
                const head = lineAt(j)!;
                const item = { title: stripLead(stripLead(cleanHtml(head.b.html), LEAD_EMOJI), STEP, true), desc: [] as string[] };
                j++;
                while (lineAt(j) && lineAt(j)!.kind !== 'numbered' && ['prose', 'emo', 'kv'].includes(lineAt(j)!.kind)) { item.desc.push(cleanHtml(lineAt(j)!.b.html)); j++; }
                items.push(item);
                const k = nextFilled(j);
                if (lineAt(k)?.kind === 'numbered') j = k; else break;
            }
            if (items.length >= 2) {
                flush();
                out.push(`<ol class="mw-steps">${items.map((it) => `<li><p class="mw-step-t">${it.title}</p>${it.desc.length ? `<p class="mw-step-d">${it.desc.join(' ')}</p>` : ''}</li>`).join('')}</ol>`);
                i = j; continue;
            }
        }

        if (l.kind === 'kv' || l.kind === 'emo' || l.kind === 'warn') {
            const r = run(i, l.kind);
            const min = l.kind === 'kv' ? 2 : l.kind === 'emo' ? 3 : 1;
            if (r.items.length >= min) {
                flush();
                if (l.kind === 'kv') {
                    out.push(`<ul class="mw-kv">${r.items.map((x) => {
                        const m = splitKv(x.text.replace(LEAD_EMOJI, ''))!;
                        return `<li><span class="mw-kv-k">${escapeHtml(m[1].trim())}</span><span class="mw-kv-v">${escapeHtml(m[2].trim())}</span></li>`;
                    }).join('')}</ul>`);
                } else if (l.kind === 'emo') {
                    // 맨 앞 굵은 짧은 줄(‘🍯 … 꿀팁’)은 목록의 제목
                    if (subhead(r.items[0]) && r.items.length > min && !subhead(r.items[1])) {
                        out.push(heading(r.items.shift()!.b.html, hasSections ? 3 : 2));
                        leadDone = true;
                    }
                    out.push(`<ul class="mw-icons">${r.items.map((x) => `<li><span class="mw-ico" aria-hidden="true">${escapeHtml(leadEmoji(x.text))}</span><span>${stripLead(cleanHtml(x.b.html), LEAD_EMOJI)}</span></li>`).join('')}</ul>`);
                } else {
                    out.push(`<ul class="mw-warn">${r.items.map((x) => `<li>${stripLead(cleanHtml(x.b.html), LEAD_EMOJI)}</li>`).join('')}</ul>`);
                }
                i = r.end; continue;
            }
        }

        if (subhead(l) && isAlone(i)) {
            flush();
            out.push(heading(l.b.html, hasSections ? 3 : 2));
            leadDone = true;
            i++; continue;
        }

        para.push(l);
        i++;
    }
    flush();
    // 도입 문단이 인사 한 줄처럼 짧으면 다음 문단까지 도입 문단으로
    const lead = out.findIndex((x) => x.startsWith('<p class="mw-lead">'));
    if (lead >= 0 && proseAt.has(lead + 1) && norm(out[lead].replace(/<[^>]+>/g, '')).length < 40) {
        out[lead] = out[lead].replace(/<\/p>$/, ` ${out[lead + 1].replace(/^<p>|<\/p>$/g, '')}</p>`);
        out[lead + 1] = '';
        proseAt.delete(lead + 1);
    }
    let html = '';
    for (let k = 0; k < out.length; k++) {
        if (!proseAt.has(k)) { html += out[k]; continue; }
        let group = '';
        while (proseAt.has(k)) group += out[k++];
        k--;
        html += `<div class="mw-prose">${group}</div>`;
    }
    return html;
}

const MEDIA = 'img, iframe, video, picture, svg, .magazine-slider, .magazine-location';
const NOT_IMAGE = 'iframe, video, svg, .magazine-slider, .magazine-location';

/** 저장된 본문 HTML → 고객 화면용 HTML(브라우저 DOMParser 사용). 실패하면 원본 그대로. */
export function layoutArticleHtml(content: string): string {
    if (!content || typeof DOMParser === 'undefined') return content || '';
    try {
        const doc = new DOMParser().parseFromString(content, 'text/html');
        const blocks: ArticleBlock[] = Array.from(doc.body.childNodes).map((node) => {
            if (node.nodeType !== 1) {
                const text = node.textContent || '';
                return { tag: '#text', cls: '', html: text, outer: node.nodeType === 3 ? text.replace(/</g, '&lt;') : '', text, media: false };
            }
            const el = node as Element;
            const media = el.matches(MEDIA) || !!el.querySelector(MEDIA);
            return {
                tag: el.tagName.toLowerCase(),
                cls: el.getAttribute('class') || '',
                html: el.innerHTML,
                outer: el.outerHTML,
                text: el.textContent || '',
                media,
                image: media && !!el.querySelector('img') && !el.matches(NOT_IMAGE) && !el.querySelector(NOT_IMAGE) && blank(el.textContent || ''),
            };
        });
        return layoutBlocks(blocks);
    } catch {
        return content;
    }
}
