/** 매거진 목록을 본문(content) 없이 읽는다 — 본문에 사진이 통째로 든 글이 있으면 서버가 못 버틴다. 칸은 DB마다 달라(is_active 등) 표에서 읽는다. */
export async function readMagazineRows(db: any, orderBy = ''): Promise<Record<string, any>[]> {
    const info = await db.prepare('PRAGMA table_info(magazines)').all();
    const columns = (info.results || []).map((column: any) => String(column.name)).filter((name: string) => name !== 'content');
    if (!columns.length) throw new Error('magazines table is unavailable');
    return (await db.prepare(`SELECT ${columns.map((name: string) => `"${name}"`).join(', ')} FROM magazines${orderBy ? ` ORDER BY ${orderBy}` : ''}`).all()).results || [];
}
