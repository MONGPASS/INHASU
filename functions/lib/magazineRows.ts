/** magazines 표의 칸 이름. 표 모양은 바뀌지 않으므로 서버 인스턴스마다 한 번만 물어본다(목록을 읽을 때마다 DB를 두 번 다녀오지 않게). */
const known = new WeakMap<object, string[]>();
export async function magazineColumns(db: any): Promise<string[]> {
    const saved = known.get(db);
    if (saved) return saved;
    const info = await db.prepare('PRAGMA table_info(magazines)').all();
    const columns: string[] = (info.results || []).map((column: any) => String(column.name));
    if (columns.length) known.set(db, columns);
    return columns;
}

/** 매거진 목록을 본문(content) 없이 읽는다 — 본문에 사진이 통째로 든 글이 있으면 서버가 못 버틴다. 칸은 DB마다 달라(is_active 등) 표에서 읽는다. */
export async function readMagazineRows(db: any, orderBy = ''): Promise<Record<string, any>[]> {
    const columns = (await magazineColumns(db)).filter(name => name !== 'content');
    if (!columns.length) throw new Error('magazines table is unavailable');
    return (await db.prepare(`SELECT ${columns.map((name: string) => `"${name}"`).join(', ')} FROM magazines${orderBy ? ` ORDER BY ${orderBy}` : ''}`).all()).results || [];
}
