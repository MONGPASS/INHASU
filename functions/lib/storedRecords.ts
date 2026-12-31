/**
 * 이미 저장된 기록을 새 저장 방식에 맞춘다 — `/api/migrate-db/contacts`·`/api/migrate-db/passport-numbers`에서만 쓴다.
 * 값은 돌려주지 않고 건수만 알려 준다. 여러 번 실행해도 같고, 읽은 뒤 다른 화면이 저장한 기록은 건너뛰어 다음 실행 때 맞춘다.
 */
import { CONTACT_COLUMNS, storedDatabase, type ContactVault } from './contactVault.ts';

type Change = { column: string; before: string; after: string };
/** 한 번에 바꾸는 기록 수. 남은 것이 있으면 다시 실행한다. */
const BATCH = 100;

async function hasTable(db: any, table: string) {
    return !!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(table).first();
}
async function saveChanges(db: any, table: string, id: string, changes: Change[]) {
    const result = await db.prepare(`UPDATE ${table} SET ${changes.map(change => `${change.column}=?`).join(',')} WHERE id=? AND ${changes.map(change => `${change.column}=?`).join(' AND ')}`)
        .bind(...changes.map(change => change.after), id, ...changes.map(change => change.before)).run();
    return Number(result?.meta?.changes ?? result?.changes ?? 0) === 1;
}

/** 연락처가 아직 암호화되지 않은 기록 수를 세고, apply면 암호화한다. */
export async function sealStoredContacts(wrapped: any, vault: ContactVault, apply: boolean) {
    const db = storedDatabase(wrapped), tables: Record<string, { total: number; waiting: number; changed: number }> = {};
    let room = BATCH;
    for (const [table, columns] of Object.entries(CONTACT_COLUMNS)) {
        if (!await hasTable(db, table)) continue;
        const names = Object.keys(columns), rows = (await db.prepare(`SELECT id,${names.join(',')} FROM ${table}`).all()).results || [];
        const count = tables[table] = { total: rows.length, waiting: 0, changed: 0 };
        for (const row of rows) {
            const changes: Change[] = [];
            for (const column of names) {
                const before = row[column];
                if (typeof before !== 'string' || !before) continue;
                const after = columns[column] === 'json' ? await vault.sealJson(before) : await vault.seal(before);
                if (after !== before) changes.push({ column, before, after });
            }
            if (!changes.length) continue;
            if (apply && room > 0 && await saveChanges(db, table, String(row.id), changes)) { room--; count.changed++; } else count.waiting++;
        }
    }
    return tables;
}

const isObject = (value: any) => value && typeof value === 'object' && !Array.isArray(value);
/** 여행자 목록에서 여권번호 칸만 뺀다. 뺀 번호의 수(빈 칸은 세지 않음)를 돌려준다. */
function dropNumbers(travelers: any) {
    let numbers = 0, touched = false;
    if (Array.isArray(travelers)) for (const person of travelers) {
        if (!isObject(person) || !Object.hasOwn(person, 'passportNo')) continue;
        if (String(person.passportNo ?? '').trim()) numbers++;
        delete person.passportNo; touched = true;
    }
    return { numbers, touched };
}

/**
 * 저장된 여권번호를 세고, apply면 지운다. 여행자 정보와 서명된 계약 사본의 여권번호 값만 지우고
 * 이름·생년월일·연락처·서명·서명 시각·약관 버전·금액은 건드리지 않는다.
 * upcoming = 여행이 아직 끝나지 않은 예약 중 여권번호가 남아 있는 건수.
 */
export async function removeStoredPassportNumbers(wrapped: any, apply: boolean, today: string) {
    const db = storedDatabase(wrapped);
    const count = { total: 0, records: 0, travelerNumbers: 0, contractRecords: 0, contractNumbers: 0, upcoming: 0, changed: 0, waiting: 0, unreadable: 0 };
    const rows = (await db.prepare('SELECT id,data FROM requests').all()).results || [];
    count.total = rows.length;
    for (const row of rows) {
        if (typeof row.data !== 'string' || !row.data.includes('passportNo')) continue;
        let record: any;
        try { record = JSON.parse(row.data); } catch { count.unreadable++; continue; }
        const booking = record?.booking, live = dropNumbers(booking?.travelers), signed = dropNumbers(booking?.contract?.snapshot?.travelers);
        if (!live.touched && !signed.touched) continue;
        if (live.numbers || signed.numbers) {
            count.records++; count.travelerNumbers += live.numbers; count.contractNumbers += signed.numbers;
            if (signed.numbers) count.contractRecords++;
            if (String(record.return_ || record.depart || '') >= today) count.upcoming++;
        }
        if (!apply) { count.waiting++; continue; }
        if (await saveChanges(db, 'requests', String(row.id), [{ column: 'data', before: row.data, after: JSON.stringify(record) }])) count.changed++;
        else count.waiting++;
    }
    return count;
}
