/**
 * 매거진 본문 정리(2026-12-01). 관리자 글쓰기(Quill)에서 블로그처럼 한 줄씩 ‘제목 3’(h3)로 쓰고
 * 빈 줄로 문단을 나누는 글이 많다. 그대로 그리면 줄마다 소제목 점(●)과 큰 간격이 붙어 보기 흉하다.
 *
 * - ‘한 줄씩 쓰는 글’(본문 h3가 6줄 이상이고 일반 문단보다 많음)은 h3·p 줄을 본문 줄로 보고,
 *   빈 줄 사이의 줄들을 한 문단(`.mw-para` 안의 `.mw-line`)으로 묶는다. 빈 줄은 문단 사이 간격이 된다.
 * - 어느 글이든 비어 있는 문단·제목(공백만)은 빼고, h1은 h2(번호 붙는 구역 제목)로 그린다
 *   — 그래야 목차에 구역 제목만 남는다.
 * - 사진·슬라이더·위치 카드 같은 블록은 손대지 않는다.
 * 저장된 글은 바꾸지 않고 고객 화면에 그릴 때만 바꾼다.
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
}

const LINE_TAGS = new Set(['p', 'h3', 'h4']);
const TEXT_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const blank = (text: string) => text.replace(/ /g, ' ').trim() === '';
const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export const isEmptyBlock = (b: ArticleBlock) => TEXT_TAGS.has(b.tag) && !b.media && blank(b.text);

/** 본문 h3가 6줄 이상이고 일반 문단보다 많으면 ‘한 줄씩 쓰는 글’ */
export function isLineStyle(blocks: ArticleBlock[]): boolean {
    const filled = (tag: string) => blocks.filter((b) => b.tag === tag && !b.media && !blank(b.text)).length;
    const h3 = filled('h3');
    return h3 >= 6 && h3 > filled('p');
}

/** 블록 목록을 고객 화면용 HTML로. 순수 함수(테스트는 이 함수를 쓴다). */
export function layoutBlocks(blocks: ArticleBlock[]): string {
    const lineStyle = isLineStyle(blocks);
    let out = '';
    let group: ArticleBlock[] = [];
    const flush = () => {
        if (!group.length) return;
        const aligns = new Set(group.map((b) => (b.cls.match(/ql-align-\w+/) || [''])[0]));
        const shared = aligns.size === 1 ? [...aligns][0] : '';
        out += `<div class="mw-para${shared ? ` ${shared}` : ''}">`
            + group.map((b) => `<span class="mw-line${b.cls ? ` ${escapeAttr(b.cls)}` : ''}">${b.html}</span>`).join('')
            + '</div>';
        group = [];
    };
    for (const b of blocks) {
        if (b.tag === '#text') { if (!blank(b.text)) { flush(); out += b.outer; } continue; }
        if (isEmptyBlock(b)) { flush(); continue; }
        if (b.tag === 'h1') { flush(); out += `<h2${b.cls ? ` class="${escapeAttr(b.cls)}"` : ''}>${b.html}</h2>`; continue; }
        if (lineStyle && LINE_TAGS.has(b.tag)) {
            if (b.media) { flush(); out += `<p${b.cls ? ` class="${escapeAttr(b.cls)}"` : ''}>${b.html}</p>`; continue; }
            group.push(b);
            continue;
        }
        flush();
        out += b.outer;
    }
    flush();
    return out;
}

const MEDIA = 'img, iframe, video, picture, svg, .magazine-slider, .magazine-location';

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
            return {
                tag: el.tagName.toLowerCase(),
                cls: el.getAttribute('class') || '',
                html: el.innerHTML,
                outer: el.outerHTML,
                text: el.textContent || '',
                media: el.matches(MEDIA) || !!el.querySelector(MEDIA),
            };
        });
        return layoutBlocks(blocks);
    } catch {
        return content;
    }
}
