import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import type { DayInfoContent } from '../../../types/product';
import { lockBodyScroll } from '../../../utils/bodyScrollLock';
import { ResponsiveProductImage } from '../../common/ResponsiveProductImage';
import { stayTags } from './itineraryDayModel';

/**
 * 일정표에서 숙소 이름을 누르면 화면 가운데에 뜨는 숙소 창 — 사진(넘겨 보기)·소개·시설·주소.
 * 일정표는 화면 폭에 맞춰 줄여 그리는 틀 안이라 body에 따로 그린다. 모양은 DesignItinerary.css의 .dit-pop.
 */
export function StayPopup({ d, onClose }: { d: DayInfoContent; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    const [index, setIndex] = useState(0);
    const photos = (d.accommodationImages ?? []).filter(Boolean);
    const tags = stayTags(d);
    const name = d.accommodation ?? '숙소';

    useLayoutEffect(() => {
        const el = dialog.current;
        if (!el) return;
        if (!el.open) el.showModal();
        const release = lockBodyScroll();
        const onNativeClose = () => closeRef.current();
        el.addEventListener('close', onNativeClose);
        return () => {
            el.removeEventListener('close', onNativeClose);
            if (el.open) el.close();
            release();
        };
    }, []);

    const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => { if (e.target === dialog.current) onClose(); };
    const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length);

    return createPortal(
        <dialog ref={dialog} className="dit-pop" aria-label={`${name} 숙소 정보`} data-mw-overlay="" onClick={onBackdrop}>
            <div className="dit-pop-body">
                {photos.length > 0 && (
                    <div className="dit-pop-photo">
                        <ResponsiveProductImage key={photos[index]} src={photos[index]} alt={`${name} 사진 ${index + 1}`} loading="eager" />
                        {photos.length > 1 && (
                            <>
                                <button type="button" className="dit-pop-nav is-prev" aria-label="이전 사진" onClick={() => move(-1)}><Icon d="M15 6l-6 6 6 6" /></button>
                                <button type="button" className="dit-pop-nav is-next" aria-label="다음 사진" onClick={() => move(1)}><Icon d="M9 6l6 6-6 6" /></button>
                                <span className="dit-pop-count">{index + 1} / {photos.length}</span>
                            </>
                        )}
                    </div>
                )}
                <div className={photos.length > 0 ? 'dit-pop-text' : 'dit-pop-text is-plain'}>
                    <h3>{name}</h3>
                    {d.accommodationSubtitle && <p className="dit-pop-sub">{d.accommodationSubtitle}</p>}
                    {d.accommodationDescription && <p className="dit-pop-desc">{d.accommodationDescription}</p>}
                    {tags.length > 0 && (
                        <ul className="dit-pop-tags">
                            {tags.map(tag => <li key={tag.label} className={tag.on ? 'is-on' : undefined}>{tag.on && <Icon d="M5 12l5 5 9-10" size={13} />}{tag.label}</li>)}
                        </ul>
                    )}
                    {d.accommodationAddress && <p className="dit-pop-sub">{d.accommodationAddress}</p>}
                </div>
            </div>
            <button type="button" className="dit-pop-close" aria-label="닫기" onClick={onClose}><Icon d="M6 6l12 12M18 6L6 18" /></button>
        </dialog>,
        document.body,
    );
}

function Icon({ d, size = 18 }: { d: string; size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}
