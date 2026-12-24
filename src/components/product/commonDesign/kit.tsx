import type { CSSProperties } from 'react';
import { ResponsiveProductImage } from '../../common/ResponsiveProductImage';
import { isDesignPhoto, photoSource } from './photos';

/**
 * 공통 상품 디자인의 그리기 도구. 디자인 파일의 치수를 한 줄로 적는다 — `padding:100px 50px¦44px 20px`는
 * PC(860px)에서 앞 값, 휴대폰(430px)에서 뒤 값이고 ∅는 그 화면에 없는 값이다. 색·치수는 오너 디자인 값 그대로다.
 */
export interface PicProps { n: string; alt: string; className?: string; style?: CSSProperties }
export interface Kit {
    m: boolean;
    /** 스타일 한 줄 → React 스타일 */
    s: (css: string) => CSSProperties;
    /** ‘PC¦휴대폰’ 값에서 이 화면 값 */
    pick: (value: string) => string;
    Pic: (props: PicProps) => React.JSX.Element;
}

const camel = (name: string) => name.startsWith('--') ? name : name.replace(/^-/, '').replace(/^webkit/, 'Webkit').replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

function makeKit(m: boolean): Kit {
    const cache = new Map<string, CSSProperties>();
    const pick = (value: string) => {
        const at = value.indexOf('¦');
        return at < 0 ? value : m ? value.slice(at + 1) : value.slice(0, at);
    };
    const s = (css: string) => {
        const known = cache.get(css);
        if (known) return known;
        const style: Record<string, string> = {};
        for (const line of css.split(';')) {
            const at = line.indexOf(':');
            if (at < 0) continue;
            const value = pick(line.slice(at + 1).trim()).trim();
            if (value && value !== '∅') style[camel(line.slice(0, at).trim())] = value;
        }
        if (cache.size > 2000) cache.clear();
        cache.set(css, style as CSSProperties);
        return style as CSSProperties;
    };
    const Pic = ({ n, alt, className, style }: PicProps) => isDesignPhoto(n)
        ? <img {...photoSource(n)} alt={alt} className={className} style={style} sizes={`auto, ${m ? '100vw' : '720px'}`} loading="lazy" decoding="async" />
        : <ResponsiveProductImage src={n} alt={alt} className={className} style={style} />;
    return { m, s, pick, Pic };
}

export const PC_KIT = makeKit(false);
export const PHONE_KIT = makeKit(true);
