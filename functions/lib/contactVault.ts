/**
 * 고객 연락처(전화번호·이메일·카카오톡 ID)를 암호화해 저장하고, 읽을 때 원래 값으로 돌려준다.
 *
 * - `functions/_middleware.js`가 요청마다 `env.DB`를 `contactDatabase`로 감싼다. 그래서 화면·API 코드는
 *   예전처럼 평범한 값을 읽고 쓰면 된다. 새 SQL도 따로 할 일이 없다(아래 표에 있는 칸이면 저절로 처리).
 * - 열쇠는 Cloudflare 환경 변수(Secret) `CONTACT_DATA_KEY`에만 있다. 저장소·DB·문서에 적지 말 것.
 *   열쇠가 없으면 값을 바꾸지 않고 그대로 저장하고, 이미 암호화된 값은 건드리지 않는다.
 * - 저장된 값은 `enc1.<찾기 값>.<암호문>` 모양이고 같은 값은 늘 같은 글자가 된다(같은 번호 찾기·동시 저장 확인용).
 * - JSON 칸은 글자 그대로 바꿔 끼운다: `open(seal(글)) === 글`, `seal(open(글)) === 글`이라 `data = ?` 비교가 유지된다.
 * - 암호화 전에 저장된 값도 그대로 읽힌다. 한꺼번에 바꾸는 일은 `/api/migrate-db/contacts`가 한다.
 *
 * ⚠ SQL 안에서 연락처를 직접 비교할 때(`lower(email)=?` 등)는 `contactLookup`을 함께 쓴다.
 */

type Env = { CONTACT_DATA_KEY?: string; [key: string]: any };
export type ContactVault = {
    /** 값 하나(전화번호·이메일 칸) */
    seal(value: string): Promise<string>;
    /** JSON 글 안의 연락처 값 */
    sealJson(text: string): Promise<string>;
    /** 글 안의 암호문을 모두 원래 값으로. 풀 수 없는 것은 그대로 둔다. */
    open(text: string): Promise<string>;
    /** 같은 연락처를 SQL로 찾을 때 쓰는 앞부분(LOOKUP_LENGTH 글자) */
    lookup(value: string): Promise<string>;
};

const MIN_KEY_LENGTH = 40;
const PREFIX = 'enc1.';
const TOKEN = /enc1\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{38,}/g;
const WHOLE_TOKEN = /^enc1\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{38,}$/;
export const LOOKUP_LENGTH = PREFIX.length + 22 + 1;

/** 표마다 연락처가 든 칸. value = 값 하나, json = JSON 글. 표·칸을 더하면 여기에 적는다. */
export const CONTACT_COLUMNS: Record<string, Record<string, 'value' | 'json'>> = {
    requests: { phone: 'value', data: 'json' },
    reservations: { customer_phone: 'value', customer_email: 'value', contract_data: 'json', document_content: 'json' },
    quotes: { phone: 'value', email: 'value', document_content: 'json' },
    inquiries: { email: 'value' },
};
/** JSON 안에서 연락처로 보는 이름. 글 안의 글(한 번 더 감싼 JSON)도 같은 이름이면 처리한다. */
const JSON_VALUE = /(\\?)"(phone|email|kakaoId)\1"(\s*:\s*)\1"((?:[^"\\]|\\.)*?)\1"/g;

const encoder = new TextEncoder(), decoder = new TextDecoder();
const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBytes = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
const normalized = (value: string) => value.includes('@') ? value.trim().toLowerCase()
    : /^[\d\s()+.-]+$/.test(value) ? value.replace(/\D/g, '') : value.trim().toLowerCase();

async function replaceAsync(text: string, pattern: RegExp, change: (match: RegExpMatchArray) => Promise<string>) {
    const matches = [...text.matchAll(pattern)];
    if (!matches.length) return text;
    const parts = await Promise.all(matches.map(change));
    let out = '', at = 0;
    matches.forEach((match, i) => { out += text.slice(at, match.index) + parts[i]; at = match.index! + match[0].length; });
    return out + text.slice(at);
}

async function createVault(secret: string): Promise<ContactVault> {
    const root = await crypto.subtle.importKey('raw', encoder.encode(secret), 'HKDF', false, ['deriveKey']);
    const derive = (info: string, algorithm: any, usages: KeyUsage[]) => crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('contact-data'), info: encoder.encode(info) }, root, algorithm, false, usages);
    const mac = { name: 'HMAC', hash: 'SHA-256', length: 256 };
    const [cipher, nonce, index] = await Promise.all([
        derive('cipher:v1', { name: 'AES-GCM', length: 256 }, ['encrypt', 'decrypt']),
        derive('nonce:v1', mac, ['sign']), derive('index:v1', mac, ['sign']),
    ]);
    const sign = async (key: CryptoKey, value: string) => new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
    // 한 요청에서 같은 번호가 여러 번 나온다(목록 칸·JSON·계약 사본). 최근 값만 기억한다.
    const opened = new Map<string, Promise<string>>();
    const openToken = (token: string) => {
        let task = opened.get(token);
        if (!task) {
            task = (async () => {
                try {
                    const bytes = toBytes(token.slice(LOOKUP_LENGTH));
                    return decoder.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, cipher, bytes.subarray(12)));
                } catch { return token; }
            })();
            if (opened.size >= 2000) opened.delete(opened.keys().next().value!);
            opened.set(token, task);
        }
        return task;
    };
    const lookup = async (value: string) => `${PREFIX}${toText((await sign(index, normalized(value))).subarray(0, 16))}.`;
    const seal = async (value: string) => {
        if (!value.trim() || WHOLE_TOKEN.test(value)) return value;
        const iv = (await sign(nonce, value)).subarray(0, 12);
        const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cipher, encoder.encode(value)));
        const bytes = new Uint8Array(12 + body.length); bytes.set(iv); bytes.set(body, 12);
        return await lookup(value) + toText(bytes);
    };
    return {
        seal, lookup,
        sealJson: text => replaceAsync(text, JSON_VALUE, async ([, quote, name, colon, value]) =>
            `${quote}"${name}${quote}"${colon}${quote}"${await seal(value)}${quote}"`),
        open: text => text.includes(PREFIX) ? replaceAsync(text, TOKEN, ([token]) => openToken(token)) : Promise.resolve(text),
    };
}

const vaults = new Map<string, Promise<ContactVault>>();
/** 열쇠가 설정돼 있으면 암호화 도구, 없거나 너무 짧으면 null. */
export function contactVault(env: Env | null | undefined): Promise<ContactVault> | null {
    const secret = typeof env?.CONTACT_DATA_KEY === 'string' ? env.CONTACT_DATA_KEY.trim() : '';
    if (secret.length < MIN_KEY_LENGTH) return null;
    let vault = vaults.get(secret);
    if (!vault) { vault = createVault(secret); vaults.set(secret, vault); }
    return vault;
}

/** SQL로 같은 연락처를 찾을 때: `(원래 비교) OR substr(칸,1,LOOKUP_LENGTH)=?`의 두 번째 값. 열쇠가 없으면 아무것도 맞지 않는 값. */
export async function contactLookup(env: Env, value: string): Promise<string> {
    const vault = await contactVault(env);
    return vault && value.trim() ? vault.lookup(value) : '-';
}

// ── SQL 읽기: `?`마다 어느 칸의 값인지 찾는다 ─────────────────────────

type Slot = { kind: 'value' | 'json'; compare?: { from: number; to: number } } | null;
const plans = new Map<string, Slot[]>();

/** 작은따옴표 글을 같은 길이의 빈칸으로 가려, 글 속의 `?`·쉼표·괄호를 문법으로 읽지 않게 한다. */
const masked = (sql: string) => sql.replace(/'(?:[^']|'')*'/g, text => `'${' '.repeat(text.length - 2)}'`);
function splitTop(text: string, from: number, to: number) {
    const parts: { from: number; to: number }[] = [];
    let depth = 0, start = from;
    for (let i = from; i < to; i++) {
        if (text[i] === '(') depth++; else if (text[i] === ')') depth--;
        else if (text[i] === ',' && depth === 0) { parts.push({ from: start, to: i }); start = i + 1; }
    }
    parts.push({ from: start, to });
    return parts;
}
function closing(text: string, open: number) {
    let depth = 0;
    for (let i = open; i < text.length; i++) { if (text[i] === '(') depth++; else if (text[i] === ')' && --depth === 0) return i; }
    return text.length;
}
const lastName = (text: string) => text.replace(/"/g, '').trim().split('.').pop()!.trim().toLowerCase();

export function contactSlots(sql: string): Slot[] {
    const cached = plans.get(sql);
    if (cached) return cached;
    const text = masked(sql), slots: Slot[] = [], at: number[] = [];
    for (let i = 0; i < text.length; i++) if (text[i] === '?') { at.push(i); slots.push(null); }
    const assign = (range: { from: number; to: number }, kind: 'value' | 'json' | undefined) => {
        if (kind) at.forEach((position, i) => { if (position >= range.from && position < range.to) slots[i] = { kind }; });
    };
    let written = 0; // 여기까지는 저장할 값, 그 뒤는 조건
    const insert = /^\s*(?:insert|replace)\s+(?:or\s+\w+\s+)?into\s+"?(\w+)"?\s*\(/i.exec(text);
    const update = /^\s*update\s+"?(\w+)"?\s+set\s/i.exec(text);
    if (insert) {
        const columns = CONTACT_COLUMNS[insert[1].toLowerCase()] || {};
        const open = insert[0].length - 1, close = closing(text, open);
        const names = splitTop(text, open + 1, close).map(part => lastName(text.slice(part.from, part.to)));
        const values = /^\s*values\s*/i.exec(text.slice(close + 1));
        if (values) {
            let next = close + 1 + values[0].length;
            while (text[next] === '(') {
                const end = closing(text, next);
                splitTop(text, next + 1, end).forEach((part, i) => assign(part, columns[names[i]]));
                written = end;
                const comma = /^\s*,\s*/.exec(text.slice(end + 1));
                if (!comma) break;
                next = end + 1 + comma[0].length;
            }
        }
    } else if (update) {
        const columns = CONTACT_COLUMNS[update[1].toLowerCase()] || {};
        let depth = 0, end = text.length;
        for (let i = update[0].length; i < text.length; i++) {
            if (text[i] === '(') depth++; else if (text[i] === ')') depth--;
            else if (depth === 0 && /^\swhere\s/i.test(text.slice(i, i + 7))) { end = i; break; }
        }
        for (const part of splitTop(text, update[0].length, end)) {
            const equals = text.indexOf('=', part.from);
            if (equals > 0 && equals < part.to) assign(part, columns[lastName(text.slice(part.from, equals))]);
        }
        written = end;
    }
    // 조건의 `칸 = ?`·`칸 IS ?`·`COALESCE(칸,'')=?`: 암호화 전 값과 암호화한 값 둘 다 맞게 한다.
    const used = Object.entries(CONTACT_COLUMNS).filter(([table]) => new RegExp(`\\b(?:from|join|update|into)\\s+"?${table}\\b`, 'i').test(text)).map(([, columns]) => columns);
    at.forEach((position, i) => {
        if (slots[i] || position < written) return;
        const before = /(?:^|[\s(.,])"?(\w+)"?\s*(?:,\s*'\s*'\s*\))?\s*(=|\bis\b)\s*$/i.exec(text.slice(0, position));
        const kind = before && used.map(columns => columns[before[1].toLowerCase()]).find(Boolean);
        if (before && kind) slots[i] = { kind, compare: { from: position - (before[0].length - before[0].toLowerCase().lastIndexOf(before[2].toLowerCase())), to: position + 1 } };
    });
    if (plans.size >= 1000) plans.clear();
    plans.set(sql, slots);
    return slots;
}

async function sealedStatement(vault: ContactVault, sql: string, values: any[]) {
    const slots = contactSlots(sql), params: any[] = [];
    let text = '', from = 0;
    for (let i = 0; i < values.length; i++) {
        const slot = slots[i], value = values[i];
        if (!slot || typeof value !== 'string') { params.push(value); continue; }
        const sealed = slot.kind === 'json' ? await vault.sealJson(value) : await vault.seal(value);
        if (!slot.compare) { params.push(sealed); continue; }
        params.push(value);
        if (sealed === value) continue;
        params.push(sealed);
        text += sql.slice(from, slot.compare.from) + ' IN (?, ?)';
        from = slot.compare.to;
    }
    return { sql: text + sql.slice(from), params };
}

async function openValue(vault: ContactVault, value: any): Promise<any> {
    if (typeof value === 'string') return value.includes(PREFIX) ? vault.open(value) : value;
    if (Array.isArray(value)) return Promise.all(value.map(item => openValue(vault, item)));
    if (!value || typeof value !== 'object' || ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value;
    for (const key of Object.keys(value)) {
        const cell = value[key];
        if (typeof cell === 'string' && cell.includes(PREFIX)) value[key] = await vault.open(cell);
    }
    return value;
}

const WRAPPED = Symbol.for('contactDatabase');

/** D1을 감싸 연락처 칸만 저절로 암호화·복호화한다. 열쇠가 없으면 받은 DB를 그대로 돌려준다. */
export function contactDatabase(db: any, env: Env): any {
    const pending = contactVault(env);
    if (!db || !pending || db[WRAPPED]) return db;
    const statement = (sql: string, params: any[]): any => {
        const real = async () => {
            const next = await sealedStatement(await pending, sql, params);
            const prepared = db.prepare(next.sql);
            return next.params.length ? prepared.bind(...next.params) : prepared;
        };
        const opened = async (result: any) => {
            if (Array.isArray(result?.results)) await openValue(await pending, result.results);
            return result;
        };
        return {
            [WRAPPED]: { real, opened },
            bind: (...values: any[]) => statement(sql, values),
            first: async (...column: any[]) => openValue(await pending, await (await real()).first(...column)),
            all: async () => opened(await (await real()).all()),
            run: async () => opened(await (await real()).run()),
            raw: async (...options: any[]) => openValue(await pending, await (await real()).raw(...options)),
        };
    };
    return {
        [WRAPPED]: { db },
        prepare: (sql: string) => statement(sql, []),
        batch: async (statements: any[]) => {
            const real = await Promise.all(statements.map(item => item?.[WRAPPED]?.real ? item[WRAPPED].real() : item));
            const results = await db.batch(real);
            return Promise.all(results.map(async (result: any) => {
                if (Array.isArray(result?.results)) await openValue(await pending, result.results);
                return result;
            }));
        },
        exec: (sql: string) => db.exec(sql),
    };
}

/** 감싸기 전의 D1 — 저장된 글자 그대로 봐야 하는 `/api/migrate-db`에서만 쓴다. */
export const storedDatabase = (db: any) => db?.[WRAPPED]?.db || db;
