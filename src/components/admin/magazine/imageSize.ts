/** 매거진 글쓰기 사진 크기 계산(MagazineImageSizer·테스트가 함께 쓴다) */
/** 본문 폭 대비 사진 폭(%)의 최소·최대 */
export const MIN = 10, MAX = 100;
export const PRESETS = [25, 50, 75, 100];
export const clamp = (n: number) => Math.max(MIN, Math.min(MAX, Math.round(n)));

/** 사진의 지금 폭(본문 폭 대비 %). width 속성이 %면 그 값, px면 본문 폭으로 나눈 값, 없으면 화면에 보이는 폭으로 계산한다. */
export function imageWidthPercent(width: string | null, renderedPx: number, contentPx: number): number {
    const raw = (width || '').trim();
    if (/^\d+(\.\d+)?%$/.test(raw)) return clamp(parseFloat(raw));
    if (/^\d+(\.\d+)?(px)?$/.test(raw) && contentPx > 0) return clamp((parseFloat(raw) / contentPx) * 100);
    return contentPx > 0 ? clamp((renderedPx / contentPx) * 100) : MAX;
}

