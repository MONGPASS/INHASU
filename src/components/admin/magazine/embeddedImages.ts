// 글쓰기 화면에 사진을 붙여넣거나 끌어다 놓으면 편집기가 사진을 본문 글자(data:image…base64)로 넣는다.
// 그대로 저장하면 글 하나가 몇 MB가 되므로, 사진 버튼으로 올린 것과 같은 업로드 주소로 바꾼다.
const EMBEDDED = /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/gi;

export const embeddedImageCount = (html: string): number => html.includes('data:image/') ? (html.match(EMBEDDED) || []).length : 0;

export function embeddedImageFile(dataUrl: string, name: string): File {
    const [head, body] = dataUrl.split(',', 2);
    const type = head.slice(5, head.indexOf(';')).toLowerCase();
    const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
    return new File([bytes], `${name}.${type.split('/')[1].replace('jpeg', 'jpg')}`, { type });
}

/** 본문 속 사진을 차례로 올리고 주소만 바꾼 본문을 돌려준다(글·순서·크기 속성은 그대로). 하나라도 실패하면 던지고 본문은 바꾸지 않는다. */
export async function uploadEmbeddedImages(html: string, upload: (file: File) => Promise<string>): Promise<string> {
    const urls = new Map<string, string>();
    for (const dataUrl of new Set(html.match(EMBEDDED) || [])) {
        urls.set(dataUrl, await upload(embeddedImageFile(dataUrl, `pasted-${urls.size + 1}`)));
    }
    return urls.size ? html.replace(EMBEDDED, (dataUrl) => urls.get(dataUrl) ?? dataUrl) : html;
}
