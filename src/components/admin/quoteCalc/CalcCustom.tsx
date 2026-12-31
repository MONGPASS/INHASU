import React, { useMemo, useState } from 'react';
import { AdminBadge, AdminButton, AdminCheckbox, AdminDialog, AdminEmpty, AdminField, AdminIconButton, AdminMenu, AdminMessage, AdminPickCard, AdminSearch, AdminSegmented, AdminSelect, AdminTable, AdminTbody, AdminTd, AdminTextButton, AdminTextInput, AdminTh, AdminThead, AdminTr, IconArrowDown, IconArrowUp, IconChevronDown, IconChevronLeft, IconChevronUp, IconMinus, IconMoreHorizontal, IconPlus } from '../ui';
import { adminConfirm } from '../ui/adminFeedback';
import type { CourseLibrary } from '../courseLibrary';
import { NumberInput, PriceCell, comma } from './CalcParts';
import { PAX, TIERS, lineAmount, man, nameWithDays, todayInKorea, type CalcRow, type CostLine, type CustomDay, type CustomQuote, type QuoteCalcData, type Tier } from './quoteCalc';
import { MAX_DAYS, addDays, addRest, customNotes, customPrices, customSteps, dayItems, dayTitle, dropCustom, endOf, guessKm, isAirport, itemKey, itemLibrary, lengthText, moveDay, placeDay, putCustom, removeDay, resize, setDay, setEnd, setStart, startCustom } from './customQuote';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const shortDate = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일 (${WEEK[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
const CATS = ['입장', '활동', '식사', '이동'];

/** 다른 상품에서 하루를 고르는 창 */
const DayPicker: React.FC<{ data: QuoteCalcData; courses: CourseLibrary; rows: CalcRow[]; first: string; title: string; onPick: (course: string, d: number) => void; onClose: () => void }> = ({ data, courses, rows, first, title, onPick, onClose }) => {
    const [course, setCourse] = useState(first);
    const [picked, setPicked] = useState(0);
    const sheet = data.products[course]?.sheet ? data.sheets[data.products[course].sheet!] : undefined;
    return (
        <AdminDialog open onClose={onClose} title={title} description="상품과 며칠째인지를 고르면 그날의 일정과 원가가 들어와요." submitLabel="이 하루 넣기" submitDisabled={!picked} onSubmit={() => onPick(course, picked)}>
            <AdminField label="상품">{(id: string) => <AdminSelect id={id} value={course} options={rows.filter((row) => row.product?.sheet).map((row) => ({ value: row.name, label: nameWithDays(row.name, row.course) }))} onChange={(value) => { setCourse(value); setPicked(0); }} />}</AdminField>
            <div className="qc-daypick">
                {Array.from({ length: sheet?.days ?? 0 }, (_, i) => i + 1).map((d) => {
                    const lines = sheet!.lines.filter((line) => line.d === d && !isAirport(line));
                    return <AdminPickCard key={d} variant="row" selected={picked === d} onClick={() => setPicked(d)}><span><b>{d}일차 {dayTitle(data, courses, { id: '', course, d })}</b><small>{[...new Set(lines.map((line) => line.name))].join(', ') || '원가 없음'}</small></span></AdminPickCard>;
                })}
            </div>
        </AdminDialog>
    );
};

/** 하루 한 칸 */
const DayCard: React.FC<{
    data: QuoteCalcData; courses: CourseLibrary; quote: CustomQuote; at: number; tier: Tier; pax: number; library: Map<string, CostLine>;
    onChange: (quote: CustomQuote) => void; onPick: (at: number, replace: boolean) => void;
}> = ({ data, courses, quote, at, tier, pax, library, onChange, onPick }) => {
    const [open, setOpen] = useState(false);
    const day = quote.days[at], last = at === quote.days.length - 1, index = PAX.indexOf(pax as (typeof PAX)[number]);
    const items = dayItems(data, quote, at, library).filter(({ line }) => line[tier] || (!line.economy !== !line.full && data.products[day.course]?.fullOnly));
    const live = items.filter((item) => !item.off), amount = live.reduce((sum, { line }) => sum + lineAmount(line, line[tier] ? tier : 'full', index), 0);
    const stay = live.find(({ line }) => line.cat === '숙박'), stayNow = day.stay ?? (stay ? itemKey(stay.line) : '');
    const title = dayTitle(data, courses, day), patch = (value: Partial<CustomDay>) => onChange(setDay(quote, at, value));
    const toggle = (key: string, on: boolean, added?: boolean) => patch(added ? { add: (day.add ?? []).filter((other) => other !== key) } : { off: on ? (day.off ?? []).filter((other) => other !== key) : [...(day.off ?? []), key] });
    const options = [...library.entries()].filter(([, line]) => line[tier]);
    const byRegion = (list: typeof options) => list.sort((a, b) => a[1].region.localeCompare(b[1].region, 'ko') || a[1].place.localeCompare(b[1].place, 'ko')).map(([key, line]) => ({ value: key, label: `${line.place} ${line.name}`, group: line.region }));
    const moved = day.course === quote.course && !day.rest && day.d !== at + 1;
    return (
        <section className="qc-card qc-cday" aria-label={`${at + 1}일차`}>
            <header>
                <div className="qc-cday-no"><b>{at + 1}일차</b>{quote.start && <small>{shortDate(addDays(quote.start, at))}</small>}</div>
                <div className="qc-cday-title"><b>{title}</b>
                    <small>{live.length ? live.map(({ line }) => line.name).join(', ') : last ? '비용 없음' : '넣은 항목이 없어요'}</small>
                    {(day.rest || moved || day.course !== quote.course) && <span>{day.rest && <AdminBadge outlined>연박</AdminBadge>}{moved && <AdminBadge outlined>원래 {day.d}일차</AdminBadge>}{day.course !== quote.course && <AdminBadge outlined>{day.course} {day.d}일차</AdminBadge>}</span>}</div>
                <em>{comma(amount)}₮</em>
                <div className="qc-cday-do">
                    <AdminIconButton size="sm" label={`${at + 1}일차를 앞으로`} disabled={at === 0} onClick={() => onChange(moveDay(quote, at, at - 1))}><IconArrowUp /></AdminIconButton>
                    <AdminIconButton size="sm" label={`${at + 1}일차를 뒤로`} disabled={last} onClick={() => onChange(moveDay(quote, at, at + 1))}><IconArrowDown /></AdminIconButton>
                    <AdminMenu label={`${at + 1}일차 메뉴`} trigger={<AdminIconButton size="sm" label={`${at + 1}일차 더 보기`}><IconMoreHorizontal /></AdminIconButton>} items={[
                        { key: 'swap', label: '다른 하루로 바꾸기', onSelect: () => onPick(at, true) },
                        { key: 'before', label: '이 앞에 하루 넣기', disabled: quote.days.length >= MAX_DAYS, onSelect: () => onPick(at, false) },
                        { key: 'rest', label: '이곳에서 하루 더 묵기', disabled: last || quote.days.length >= MAX_DAYS, onSelect: () => onChange(addRest(quote, at + 1)) },
                        { key: 'drop', label: '이 하루 빼기', disabled: quote.days.length < 2, onSelect: () => onChange(removeDay(quote, at)) },
                    ]} />
                    <AdminIconButton size="sm" label={open ? `${at + 1}일차 항목 접기` : `${at + 1}일차 항목 고치기`} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <IconChevronUp /> : <IconChevronDown />}</AdminIconButton>
                </div>
            </header>
            {open && <div className="qc-cday-body">
                {items.length > 0 && <ul>{items.map(({ key, line, off, added }, i) => <li key={`${key}${i}`}><AdminCheckbox size="sm" checked={!off} onChange={(on) => toggle(key, on, added)} label={`${line.name} (${line.place})`} /><em>{comma(lineAmount(line, line[tier] ? tier : 'full', index))}₮</em></li>)}</ul>}
                <div className="qc-form-row">
                    {last ? <p className="qc-help">마지막 날에는 묵지 않아서 숙박비가 들어가지 않아요.</p>
                        : <AdminField label="숙소">{(id: string) => <AdminSelect id={id} value={stayNow} placeholder="숙소 고르기" options={byRegion(options.filter(([, line]) => line.cat === '숙박'))} onChange={(value) => patch({ stay: value, off: (day.off ?? []).filter((key) => !key.startsWith('숙박|')) })} />}</AdminField>}
                    <AdminField label="항목 더하기">{(id: string) => <AdminSelect id={id} value="" placeholder="입장, 활동, 식사" options={byRegion(options.filter(([key, line]) => CATS.includes(line.cat) && !day.add?.includes(key)))} onChange={(value) => patch({ add: [...(day.add ?? []), value] })} />}</AdminField>
                </div>
            </div>}
        </section>
    );
};

/** 맞춤 견적 — 상품 하나를 바탕으로 일차와 시작·종료일을 바꾸며 금액을 바로 본다 */
export const CalcCustom: React.FC<{
    data: QuoteCalcData; rows: CalcRow[]; courses: CourseLibrary; draft: CustomQuote | null; changed: boolean; onDraft: (quote: CustomQuote | null) => void; saving: boolean;
    onSave: (next: QuoteCalcData, message: string) => Promise<boolean>; onSend: (quote: CustomQuote) => void; tier: Tier; onTier: (tier: Tier) => void; pax: number; onPax: (pax: number) => void;
}> = ({ data, rows, courses, draft, changed, onDraft, saving, onSave, onSend, tier, onTier, pax, onPax }) => {
    const [query, setQuery] = useState('');
    const [picking, setPicking] = useState<{ at: number; replace: boolean } | null>(null);
    const library = useMemo(() => itemLibrary(data), [data]);
    const saved = data.customs ?? [];
    if (!draft) {
        const shown = rows.filter((row) => row.product?.sheet && `${row.name} ${row.course.destination ?? ''}`.replace(/\s/g, '').includes(query.replace(/\s/g, '')));
        return <>
            {saved.length > 0 && <section className="qc-card">
                <h3 className="qc-h3">저장한 맞춤 견적</h3>
                <AdminTable label="저장한 맞춤 견적">
                    <AdminThead><AdminTr><AdminTh>이름</AdminTh><AdminTh>기간</AdminTh><AdminTh align="right">4인 실속</AdminTh><AdminTh align="right">4인 풀패키지</AdminTh><AdminTh align="right"><span className="adm-ui-sr">지우기</span></AdminTh></AdminTr></AdminThead>
                    <AdminTbody>{saved.map((quote) => <AdminTr key={quote.id} className="is-clickable" onClick={(event) => { if (!(event.target as Element).closest('button')) onDraft(quote); }}>
                        <AdminTd className="qc-c-name"><AdminTextButton onClick={() => onDraft(quote)}>{quote.title}</AdminTextButton><small>{quote.course}에서 시작{quote.savedOn ? ` · ${shortDate(quote.savedOn)} 저장` : ''}</small></AdminTd>
                        <AdminTd nowrap>{lengthText(quote.days.length)}{quote.start ? ` · ${shortDate(quote.start)}부터` : ''}</AdminTd>
                        {TIERS.map(({ id }) => { const price = customPrices(data, quote, id)[2]; return <AdminTd key={id} align="right" nowrap>{price ? `${man(price)}만원` : '·'}</AdminTd>; })}
                        <AdminTd align="right"><AdminTextButton size="sm" tone="assistive" disabled={saving} onClick={async () => { if (await adminConfirm({ title: '이 맞춤 견적을 지울까요?', message: `${quote.title}을(를) 지우면 되돌릴 수 없어요.`, confirmLabel: '지우기' })) await onSave(dropCustom(data, quote.id), '맞춤 견적을 지웠어요.'); }}>지우기</AdminTextButton></AdminTd>
                    </AdminTr>)}</AdminTbody>
                </AdminTable>
            </section>}
            <section className="qc-card">
                <div className="qc-tools"><div className="qc-lead"><b>어느 상품에서 시작할까요?</b> 고른 상품의 일정과 원가를 가져와서 고쳐요. 원래 상품은 바뀌지 않아요.</div><AdminSearch className="qc-search" value={query} onChange={setQuery} placeholder="상품 이름, 지역" aria-label="기준 상품 찾기" /></div>
                {shown.length ? <div className="qc-starts">{shown.map((row) => { const low = row.next.economy[2] ?? row.next.full[2]; return <AdminPickCard key={row.name} onClick={() => onDraft(startCustom(data, row.name, `c${Date.now()}`))}><b>{row.name}</b><small>{[row.course.destination, lengthText(data.sheets[row.product!.sheet!].days)].filter(Boolean).join(' · ')}</small><span>4인 {low ? `${man(low)}만원` : '·'}{row.next.economy[2] ? '부터' : ''}</span></AdminPickCard>; })}</div>
                    : <AdminEmpty title="맞는 상품이 없어요" description="다른 낱말로 찾아 보세요." />}
            </section>
        </>;
    }

    const steps = customSteps(data, draft, tier), index = PAX.indexOf(pax as (typeof PAX)[number]), step = steps?.[index];
    const length = draft.days.length, from = data.products[draft.course]?.sheet ? data.sheets[data.products[draft.course].sheet!].days : length;
    const notes = customNotes(data, draft), km = guessKm(data, draft);
    const won = (value: number) => value / data.rules.rate / pax;
    const why = step && step.base ? (() => {
        const list = step.parts.map((part, i) => ({ label: part.cat === '이동' ? '공항 픽업, 샌딩' : part.cat, value: won(part.amount - step.from.parts[i].amount) }));
        list.push({ label: '인건비, 유류비 등', value: won(step.ops - step.from.ops) });
        list.push({ label: '마진, 만원 단위 맞춤', value: step.price - step.base! - list.reduce((sum, item) => sum + item.value, 0) });
        return list.filter((item) => Math.abs(item.value) >= 500);
    })() : [];
    const back = async () => { if (!changed || await adminConfirm({ title: '저장하지 않고 나갈까요?', message: '고친 맞춤 견적이 사라져요.', confirmLabel: '나가기' })) onDraft(null); };
    const save = async () => { const next = { ...draft, title: draft.title.trim() || `${draft.course} 맞춤`, savedOn: todayInKorea() }; if (await onSave(putCustom(data, next), '맞춤 견적을 저장했어요.')) onDraft(next); };
    return (
        <>
            <header className="qc-dhead">
                <AdminTextButton tone="assistive" size="sm" leading={<IconChevronLeft />} onClick={back}>맞춤 견적 목록</AdminTextButton>
                <div className="qc-dhead-row">
                    <div className="qc-cname"><AdminTextInput large aria-label="맞춤 견적 이름" value={draft.title} maxLength={60} onChange={(event) => onDraft({ ...draft, title: event.target.value })} /><p>기준 상품 {draft.course} ({lengthText(from)})</p></div>
                    <div className="qc-dhead-tools">
                        <AdminButton variant="secondary" loading={saving} disabled={!changed} onClick={save}>{changed ? '저장' : '저장됨'}</AdminButton>
                        <AdminButton variant="primary" disabled={!steps || saving} onClick={() => onSend(draft)}>견적서 만들기</AdminButton>
                    </div>
                </div>
            </header>
            <div className="qc-two qc-custom">
                <div className="qc-stack">
                    <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">투어 시작과 종료 <small>종료일을 바꾸면 마지막 날 앞에서 하루씩 늘거나 줄어요.</small></h3>
                        <div className="qc-term">
                            <AdminField label="시작일">{(id: string) => <AdminTextInput id={id} type="date" value={draft.start ?? ''} onChange={(event) => onDraft(setStart(draft, event.target.value))} />}</AdminField>
                            <AdminField label="종료일">{(id: string) => <AdminTextInput id={id} type="date" min={draft.start} value={endOf(draft)} onChange={(event) => onDraft(setEnd(draft, event.target.value))} />}</AdminField>
                            <AdminField label="여행 일수">{() => <div className="qc-length">
                                <AdminIconButton variant="outlined" size="md" label="하루 줄이기" disabled={length <= 1} onClick={() => onDraft(resize(draft, length - 1))}><IconMinus /></AdminIconButton><b>{lengthText(length)}</b>
                                <AdminIconButton variant="outlined" size="md" label="하루 늘리기" disabled={length >= MAX_DAYS} onClick={() => onDraft(resize(draft, length + 1))}><IconPlus /></AdminIconButton></div>}</AdminField>
                        </div>
                        <div className="qc-ends">
                            <AdminCheckbox checked={!draft.noPickup} onChange={(on) => onDraft({ ...draft, noPickup: on ? undefined : true })} label="첫날 공항 픽업" />
                            <AdminCheckbox checked={!draft.noDropoff} onChange={(on) => onDraft({ ...draft, noDropoff: on ? undefined : true })} label="마지막 날 공항 샌딩" />
                        </div>
                    </section>
                    {draft.days.map((day, at) => <DayCard key={day.id} data={data} courses={courses} quote={draft} at={at} tier={tier} pax={pax} library={library} onChange={onDraft} onPick={(i, replace) => setPicking({ at: i, replace })} />)}
                </div>
                <aside className="qc-stack qc-side">
                    <section className="qc-card">
                        <div className="qc-side-head"><h3 className="qc-h3 is-bare">1인 견적 <small>만원, 괄호 안은 팀 전체</small></h3>
                            <AdminSegmented label="등급" size="md" items={TIERS.map((t) => ({ value: t.id, label: t.label }))} value={tier} onChange={onTier} /></div>
                        {steps ? <div className="qc-paxes">{steps.map((s) => <AdminPickCard key={s.pax} variant="nav" selected={s.pax === pax} aria-label={`${s.pax}인 ${man(s.price)}만원`} onClick={() => onPax(s.pax)}><span>{s.pax}인</span><small>({comma(s.price * s.pax / 10000)}만)</small><PriceCell now={s.base} next={s.price} /></AdminPickCard>)}</div>
                            : <p className="qc-note">풀패키지 전용 상품이라 실속은 계산하지 않아요.</p>}
                        {step && <p className="qc-note">{pax}인 마진율 {Math.round(step.rate * 1000) / 10}% · {step.solo ? '가이드가 기사를 겸해요' : '가이드와 기사가 따로 가요'}</p>}
                    </section>
                    {why.length > 0 && <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">{pax}인 금액이 달라진 이유 <small>1인, 만원</small></h3>
                        <dl className="qc-facts">{why.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value > 0 ? '+' : '−'}{man(Math.round(Math.abs(item.value) / 1000) * 1000)}</dd></div>)}</dl>
                    </section>}
                    {notes.length > 0 && <AdminMessage tone="cautionary" title="확인해 주세요">{notes.map((note) => <div key={note}>{note}</div>)}</AdminMessage>}
                    <section className="qc-card qc-pad">
                        <h3 className="qc-h3 is-bare">이동거리 <small>공항에서 공항까지</small></h3>
                        <NumberInput label="맞춤 이동거리" value={draft.km ?? km ?? 0} unit="km" decimal max={20000} placeholder="거리" changed={draft.km !== undefined} onCommit={(value) => onDraft({ ...draft, km: value })} />
                        <p className="qc-help">{draft.km !== undefined ? <>직접 적은 거리로 유류비를 계산해요. <AdminTextButton size="sm" onClick={() => onDraft({ ...draft, km: undefined })}>어림한 거리 쓰기</AdminTextButton></> : km === null ? '거리를 모르는 날이 있어서 유류비는 여행 일수에 맞춰 늘리거나 줄였어요.' : '상품의 하루 평균 거리로 어림했어요. 순서를 바꾸면 길이 달라지니 실제 거리를 적어 주세요.'}</p>
                    </section>
                </aside>
            </div>
            {picking && <DayPicker data={data} courses={courses} rows={rows} first={draft.days[picking.at].course} title={picking.replace ? `${picking.at + 1}일차를 다른 하루로 바꾸기` : `${picking.at + 1}일차 앞에 하루 넣기`} onClose={() => setPicking(null)}
                onPick={(course, d) => { onDraft(placeDay(draft, picking.at, course, d, picking.replace)); setPicking(null); }} />}
        </>
    );
};
