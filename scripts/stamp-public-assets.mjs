// 빌드 뒤 dist의 정적 문서(견적 도구·견적 고객 페이지)가 부르는 공용 CSS·JS 주소에 내용 버전(?v=)을 붙인다.
// Cloudflare가 .css/.js에 브라우저 캐시 4시간(max-age=14400)을 붙여, 배포 뒤에도 이전 스타일이 몇 시간 남던 문제를 막는다.
// 문서(.html)는 매번 새로 확인하므로, 문서 안 주소가 바뀌면 브라우저가 새 파일을 받는다.
// public/의 원본 문서는 바꾸지 않는다(dist 사본만). 이미 이름에 해시가 있는 파일(lodging.<hash>.js 등)과 외부 주소는 그대로 둔다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const NAME = '[A-Za-z0-9_-]+(?:\\.[A-Za-z0-9_-]+)*\\.(?:css|js)';
const HASHED = /\.[0-9a-f]{8,}\.(?:css|js)$/;
// href="…"·src="…"와 모듈 import(from "…" / import "…")의 같은 폴더 주소. 모듈 주소에도 붙여야
// 견적서처럼 <script type="module"> 안에서 부르는 JS(quote-vehicles.js 등)가 예전 캐시로 남지 않는다.
const ATTR_RE = new RegExp(`\\b(href|src)="(\\/?)(${NAME})"`, 'g');
const IMPORT_RE = new RegExp(`(\\bfrom\\s*|\\bimport\\s*\\(?\\s*)(["'])(\\/|\\.\\/)?(${NAME})\\2`, 'g');

const stampText = (text, versionOf) => text
    .replace(ATTR_RE, (match, attr, slash, name) => {
        if (HASHED.test(name)) return match;
        const v = versionOf(name);
        return v ? `${attr}="${slash}${name}?v=${v}"` : match;
    })
    .replace(IMPORT_RE, (match, head, quote, prefix = '', name) => {
        if (!prefix || HASHED.test(name)) return match;
        const v = versionOf(name);
        return v ? `${head}${quote}${prefix}${name}?v=${v}${quote}` : match;
    });

// dist 맨 위 JS는 그 안의 import도 먼저 버전을 붙인 뒤(잎부터), 붙인 내용으로 버전을 잰다.
// 그래야 아래 단계 파일만 바뀌어도 위 단계 주소가 새로 바뀐다.
const versions = new Map();
const stamped = new Map();
const version = name => {
    if (!versions.has(name)) {
        versions.set(name, null); // 서로 부르는 파일이 있어도 끝나도록
        const file = path.join(dist, name);
        if (fs.existsSync(file) && fs.statSync(file).isFile()) {
            let body = fs.readFileSync(file, 'utf8');
            if (name.endsWith('.js')) {
                const next = stampText(body, version);
                if (next !== body) { stamped.set(file, next); body = next; }
            }
            versions.set(name, crypto.createHash('sha256').update(body).digest('hex').slice(0, 10));
        }
    }
    return versions.get(name);
};

export function stampHtml(html, versionOf = version) {
    return stampText(html, versionOf);
}

export function stampModule(js, versionOf) {
    return stampText(js, versionOf);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    let changed = 0;
    for (const entry of fs.readdirSync(dist)) {
        if (!entry.endsWith('.html') || entry === 'index.html') continue;
        const file = path.join(dist, entry), before = fs.readFileSync(file, 'utf8'), after = stampHtml(before);
        if (after !== before) { fs.writeFileSync(file, after); changed++; }
    }
    for (const [file, body] of stamped) fs.writeFileSync(file, body);
    console.log(`stamp-public-assets: ${changed}개 문서와 ${stamped.size}개 JS의 공용 CSS·JS 주소에 버전을 붙였습니다.`);
}
