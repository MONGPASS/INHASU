import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { lockBodyScroll } from '../../utils/bodyScrollLock';
import { DayDetail } from './DayDetail';
import { MonthExtrasSections } from './MonthExtras';
import { MoonIcon } from './MoonIcon';
import { EN, MN, MOON_KEY, defaultNight, hm, monthInfo, phaseName, recommended, type Night } from './calendarData';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/**
 * 한 달 자세히 보기 창(브라우저 dialog). 열려 있는 동안 뒤 페이지 스크롤을 잠그고,
 * 닫기 단추·바깥 누르기·Esc·안드로이드 뒤로 가기(dialog의 close) 어느 쪽으로 닫혀도 onClose를 한 번 부른다.
 * ←/→ 키와 ‹ › 단추로 달을 넘기면 그달의 처음 고르는 날로 돌아간다.
 */
export function MonthSheet({ month, onMonth, onClose }: { month: number; onMonth: (m: number) => void; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const sheet = useRef<HTMLDivElement>(null);
    const closed = useRef(false);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const [picked, setPicked] = useState<{ month: number; night: Night } | null>(null);
    const night = picked && picked.month === month ? picked.night : defaultNight(month);

    useLayoutEffect(() => {
        const d = dialog.current;
        if (!d) return;
        closed.current = false;
        if (!d.open) d.showModal();
        const release = lockBodyScroll();
        sheet.current?.focus();
        const onNativeClose = () => finish();
        function finish() {
            if (closed.current) return;
            closed.current = true;
            closeRef.current();
        }
        d.addEventListener('close', onNativeClose);
        return () => {
            d.removeEventListener('close', onNativeClose);
            if (d.open) d.close();
            release();
        };
    }, []);

    const close = () => {
        if (closed.current) return;
        closed.current = true;
        onClose();
    };
    const prev = () => onMonth((month + 11) % 12);
    const next = () => onMonth((month + 1) % 12);
    const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
    };
    const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => { if (e.target === dialog.current) close(); };

    const m = monthInfo(month), n = m.nmNight;
    const first = new Date(2027, month, 1).getDay();
    return (
        <dialog ref={dialog} className="scrim" aria-labelledby="mwc27-sheet-title" onKeyDown={onKeyDown} onClick={onBackdrop}>
            <div className="sheet" tabIndex={-1} ref={sheet}>
                <div className="sh-top">
                    <div><div className="eyebrow">{EN[month]} 2027</div><h3 id="mwc27-sheet-title">{MN[month]}의 밤하늘</h3></div>
                    <div className="nav">
                        <button type="button" className="icon-btn" aria-label="이전 달" onClick={prev}>‹</button>
                        <button type="button" className="icon-btn" aria-label="다음 달" onClick={next}>›</button>
                        <button type="button" className="icon-btn" aria-label="닫기" onClick={close}>✕</button>
                    </div>
                </div>
                <p className="summary">달빛이 적어 은하수와 별을 살피기 좋은 밤에 별표를 표시했어요. 은하수 중심부가 보이는 시간은 날짜별로 따로 확인할 수 있어요.</p>
                <div className="tiles two">
                    <div className="tile"><div className="lab">밤이 깊어지는 시간</div><div className="val">{n.dusk}</div><div className="sub">그믐밤 기준 · 일몰 {n.set}</div></div>
                    <div className="tile"><div className="lab">은하수 중심부</div><div className="val">{n.cs ? `${n.cs}–${n.ce}` : '—'}</div><div className="sub">{n.cs ? `그믐밤 ${hm(n.core)}` : '그믐밤 중심부 관측 시간 없음'}</div></div>
                </div>
                <div className="cal-head"><h4>날짜별 밤하늘</h4><span className="legend legend-sm"><b className="cal-star-key">★ 관측 추천일</b></span></div>
                <p className="cal-star-note">달 밝기 25% 이하이고 달 없는 어둠이 3시간 이상인 밤이에요. 달란자드가드 기준이며 실제 관측은 구름과 주변 불빛에 따라 달라요.</p>
                <div className="cal">
                    {WEEK.map(w => <div key={w} className="wd">{w}</div>)}
                    {Array.from({ length: first }, (_, k) => <div key={`blank-${k}`} />)}
                    {m.ns.map(d => {
                        const rec = recommended(d), day = +d.md.slice(3);
                        return <button key={d.md} type="button" className={rec ? 'day recommended' : 'day'} aria-pressed={d === night ? 'true' : 'false'}
                            aria-label={`${MN[month]} ${day}일 밤, ${phaseName(d.age, d.illum)} ${d.illum}%${rec ? ', 관측 추천일' : ''}`}
                            onClick={() => setPicked({ month, night: d })}>
                            <span className="dn">{day}</span>
                            {rec && <span className="day-star" aria-hidden="true">★</span>}
                            <MoonIcon k={d.illum} age={d.age} size={20} />
                            <small>{d.core ? `${Math.round(d.core / 6) / 10}h` : ' '}</small>
                        </button>;
                    })}
                </div>
                <div className="moonkey">
                    {MOON_KEY.map(([k, a, t]) => <span key={t}><MoonIcon k={k} age={a} size={14} />{t}</span>)}
                    <span>숫자 h = 은하수 중심부 시간</span>
                </div>
                <DayDetail night={night} />
                <p className="src">출처: 그믐 날짜 미국 해군천문대(USNO) · 밤 시간·달 모양·은하수 중심부 남고비 달란자드가드 기준 천문 계산(PyEphem)</p>
                <MonthExtrasSections month={month} />
                <p className="calendar-note">시간은 그날 저녁부터 다음 날 새벽까지 이어지는 밤 기준이에요. 날씨와 구름은 반영하지 않았어요.</p>
            </div>
        </dialog>
    );
}
