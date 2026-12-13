/**
 * 매거진 본문을 고객 화면에 그리기 전 정리(2026-12-13). 글을 다시 짜지 않고, 글쓰기 화면에서 보이던 모양 그대로 두는 것이 목적이다.
 *
 * 관리자 글쓰기(Quill 2)는 글을 저장할 때 모든 띄어쓰기를 줄바꿈 안 되는 공백(&nbsp;)으로 바꾼다.
 * 그대로 그리면 고객 화면에서는 단어 사이에서 줄이 바뀌지 않고 글자 중간에서 끊긴다.
 * 그래서 공백만 보통 띄어쓰기로 되돌린다(연달아 친 공백은 개수를 지킨다). 빈 줄도 빈 줄로 남긴다.
 * 서식(글씨 크기·굵기·정렬·색)은 손대지 않고, 모양은 편집기와 함께 쓰는 `styles/magazineBody.css`가 정한다.
 */

const NBSP = / +/g;

/** 줄바꿈 안 되는 공백 줄을 보통 띄어쓰기로: 한 칸은 띄어쓰기, 여러 칸은 앞쪽을 &nbsp;로 남겨 개수를 지킨다 */
export const normalizeSpaces = (text: string) => text.replace(NBSP, (run) => ' '.repeat(run.length - 1) + ' ');

const LINE_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE']);

/** 저장된 본문 HTML → 고객 화면용 HTML(브라우저 DOMParser 사용). 실패하면 원본 그대로. */
export function prepareArticleHtml(content: string): string {
    if (!content || typeof DOMParser === 'undefined') return content || '';
    try {
        const doc = new DOMParser().parseFromString(content, 'text/html');
        const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if ((node.parentElement?.closest('pre'))) continue;
            const text = node.nodeValue || '';
            if (text.includes(' ')) node.nodeValue = normalizeSpaces(text);
        }
        // 비어 있는 줄(<p></p>)도 편집기처럼 한 줄 높이를 차지하게
        doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
            if (LINE_TAGS.has(el.tagName) && el.childNodes.length === 0) el.appendChild(doc.createElement('br'));
        });
        return doc.body.innerHTML;
    } catch {
        return content;
    }
}
