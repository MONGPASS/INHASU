import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { AdminLayout } from '../components/admin/AdminLayout';
import { AdminButton, AdminDialog, AdminEmpty, AdminError, AdminFileButton, AdminLoading, AdminMessage, AdminTabs, adminConfirmLeave } from '../components/admin/ui';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import { quoteDeskHref, quoteDeskPageId } from '../components/admin/quoteDesk';
import { loadFallbackCourses } from '../components/admin/quoteLibrary';
import { useQuoteLibrary } from '../components/admin/useQuoteLibrary';
import { readCourses, type CourseLibrary } from '../components/admin/courseLibrary';
import { TIERS, PAX, applyPrices, calcChecks, calcRows, diffs, man, nameWithDays, setProduct, setSheet, validQuoteCalc, type CustomQuote, type QuoteCalcData, type Tier } from '../components/admin/quoteCalc/quoteCalc';
import { readQuoteCalc, saveQuoteCalc } from '../components/admin/quoteCalc/quoteCalcStore';
import { readShop, readShopProduct, saveShopPrice } from '../components/admin/quoteCalc/shopStore';
import { lowestPrice, shopOptions, withShop, type ShopProduct } from '../components/admin/quoteCalc/shopPrices';
import { ShopLinkDialog } from '../components/admin/quoteCalc/ShopLinkDialog';
import { CalcProducts } from '../components/admin/quoteCalc/CalcProducts';
import { CalcDetail } from '../components/admin/quoteCalc/CalcDetail';
import { CalcCustom } from '../components/admin/quoteCalc/CalcCustom';
import { customCourse, endOf, putCustom } from '../components/admin/quoteCalc/customQuote';
import { CalcRules } from '../components/admin/quoteCalc/CalcRules';
import { CalcFuel } from '../components/admin/quoteCalc/CalcFuel';
import { CalcUnits } from '../components/admin/quoteCalc/CalcUnits';
import { CalcMarket } from '../components/admin/quoteCalc/CalcMarket';
import { CalcChecks } from '../components/admin/quoteCalc/CalcChecks';
import './AdminQuoteCalc.css';

type View = 'products' | 'custom' | 'rules' | 'units' | 'fuel' | 'market' | 'checks';

/**
 * 견적산출(/admin/quote-desk/calc) — 코스 관리의 모든 상품 견적을 한 규칙(환율·마진율·인건비·지역 단가)으로 계산해 지금 금액과 비교하고, 고른 상품만 코스 관리와 연결한 상품 관리 상품에 함께 반영한다.
 * 원가 자료는 관리자 세션으로만 읽는다(/api/admin/quote-calc). ‘저장’은 규칙·원가만, 판매가는 ‘견적 반영하기’를 눌러야 바뀐다. 이미 보낸 견적서는 바뀌지 않는다.
 */
export const AdminQuoteCalc: React.FC = () => {
    const { phase, loadError, map: courses, saving: applying, load, persist } = useQuoteLibrary<CourseLibrary>({ mapKey: 'courses', readMap: readCourses, fallback: loadFallbackCourses });
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [error, setError] = useState('');
    const [data, setData] = useState<QuoteCalcData | null>(null);
    const [saved, setSaved] = useState<{ data: QuoteCalcData | null; version: string }>({ data: null, version: '' });
    const [saving, setSaving] = useState(false);
    const [view, setView] = useState<View>('rules');
    const [tier, setTier] = useState<Tier>('full');
    const [pax, setPax] = useState(4);
    const [opened, setOpened] = useState<string | null>(null);
    const [picked, setPicked] = useState<string[]>([]);
    const [applyNames, setApplyNames] = useState<string[] | null>(null);
    const [shop, setShop] = useState<ShopProduct[]>([]);
    const [linking, setLinking] = useState(false);
    const [pricing, setPricing] = useState(false);
    /** 고치고 있는 맞춤 견적. 저장한 것과 같은 객체면 고친 것이 없다 */
    const [custom, setCustom] = useState<CustomQuote | null>(null);
    const leaving = useRef(false), navigate = useNavigate();
    const dirty = data !== saved.data;
    const customChanged = !!custom && !(saved.data?.customs ?? []).includes(custom);

    const read = useCallback(async () => {
        setState('loading');
        try { const [record, products] = await Promise.all([readQuoteCalc(), readShop()]); setShop(products); setSaved(record); setData(record.data); setState('ready'); }
        catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); setState('error'); }
    }, []);
    useEffect(() => { void read(); }, [read]);

    const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }) => (dirty || customChanged) && !leaving.current && currentLocation.pathname !== nextLocation.pathname, [dirty, customChanged]));
    useEffect(() => { if (blocker.state === 'blocked') adminConfirmLeave(blocker, dirty ? '저장하지 않은 규칙·원가가 있어요. 나가면 사라집니다.' : '저장하지 않은 맞춤 견적이 있어요. 나가면 사라집니다.'); }, [blocker, dirty]);
    useEffect(() => {
        if (!dirty && !customChanged) return;
        const stop = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', stop);
        return () => window.removeEventListener('beforeunload', stop);
    }, [dirty, customChanged]);

    const rows = useMemo(() => (data ? withShop(data, calcRows(data, courses), shop) : []), [data, courses, shop]);
    const checks = useMemo(() => (data ? calcChecks(data, rows) : []), [data, rows]);
    const row = opened ? rows.find((entry) => entry.name === opened) : undefined;

    /** 저장에 성공한 값만 화면에 남긴다 */
    const saveData = async (next: QuoteCalcData) => {
        if (saving) return false;
        setSaving(true);
        try { const record = await saveQuoteCalc(next, saved.version); setSaved({ data: next, version: record.version }); setData(next); return true; }
        catch (reason) { adminNotify(reason instanceof Error ? reason.message : '저장하지 못했습니다.', 'error'); return false; }
        finally { setSaving(false); }
    };
    const save = async () => { if (data && await saveData(data)) adminNotify('규칙과 원가를 저장했어요. 판매가는 아직 그대로예요.'); };
    const undo = async () => { if (await adminConfirm({ title: '되돌릴까요?', message: '저장하지 않은 규칙·원가를 마지막으로 저장한 값으로 되돌려요.', confirmLabel: '되돌리기' })) setData(saved.data); };
    const importFile = async ([file]: File[]) => {
        try {
            const value: unknown = JSON.parse(await file.text());
            if (!validQuoteCalc(value)) throw new Error();
            setData(value); adminNotify('자료를 불러왔어요. 저장을 눌러야 남아요.');
        } catch { adminNotify('견적산출 자료 파일이 아니거나 형식이 잘못됐습니다.', 'error'); }
    };
    const open = (name: string) => { setOpened(name); setView('products'); window.scrollTo({ top: 0 }); };
    const applyRows = (applyNames ?? []).map((name) => rows.find((entry) => entry.name === name)!).filter(Boolean);
    const apply = async () => {
        if (!data || pricing) return;
        const next = { ...courses }, names = applyRows.map((entry) => entry.name);
        const targets = applyRows.flatMap((entry) => (entry.shop ?? []).filter((change) => change.changes > 0));
        applyRows.forEach((entry) => { next[entry.name] = applyPrices(entry.course, entry.next.economy, entry.next.full); });
        setPricing(true);
        try {
            if (applyRows.some((entry) => entry.changes > 0) && !await persist({ map: next })) return;
            // 상품은 하나씩, 저장 직전에 다시 읽은 가격에 넣는다. 실패한 상품은 ‘바뀜’으로 남아 다시 반영할 수 있다
            const failed: string[] = [];
            for (const { product, next: prices } of targets) {
                try {
                    const fresh = await readShopProduct(product.id), { options } = shopOptions(fresh.pricingOptions ?? [], prices, data.rules.deposit);
                    await saveShopPrice(product.id, { pricingOptions: options, price: lowestPrice(options, fresh.price) });
                } catch { failed.push(product.name.trim()); }
            }
            if (targets.length) setShop(await readShop().catch(() => shop));
            setPicked((list) => list.filter((name) => !names.includes(name)));
            setApplyNames(null);
            if (failed.length) adminNotify(`코스 관리는 바꿨지만 상품 관리 ${failed.length}개는 바꾸지 못했어요: ${failed.join(', ')}. 다시 골라 반영해 주세요.`, 'error');
            else adminNotify(`코스 ${applyRows.length}개와 상품 관리 ${targets.length}개의 금액을 바꿨어요.`);
        } finally { setPricing(false); }
    };

    /** 맞춤 견적은 규칙·원가와 한 자료라, 저장하지 않은 규칙이 있으면 먼저 저장하게 한다 */
    const saveCustom = async (next: QuoteCalcData, message: string) => {
        if (dirty) { adminNotify('고친 규칙·원가를 먼저 저장하거나 되돌려 주세요.', 'error'); return false; }
        const done = await saveData(next);
        if (done) adminNotify(message);
        return done;
    };
    /** 일정과 새 금액을 견적서 만들기에 채운다. 코스 관리와 상품 관리는 바뀌지 않는다 */
    const sendCustom = async (quote: CustomQuote) => {
        if (!data || (customChanged && !await saveCustom(putCustom(data, quote), '맞춤 견적을 저장했어요.'))) return;
        try { window.sessionStorage.setItem('leaders_course_share', JSON.stringify({ course: quote.title, custom: customCourse(data, courses, quote), depart: quote.start ?? '', return_: endOf(quote), pax })); }
        catch { adminNotify('이 브라우저에서는 견적서 만들기로 넘길 수 없어요.', 'error'); return; }
        leaving.current = true;
        navigate(quoteDeskHref('builder'));
    };

    const removeCourse = async (name: string) => {
        if (!await adminConfirm({ title: '코스 관리에서 지울까요?', message: `${name} 코스를 지워요. 이미 보낸 견적서와 상품 관리는 그대로예요.`, confirmLabel: '지우기' })) return;
        const { [name]: _removed, ...rest } = courses;
        if (await persist({ map: rest })) adminNotify('코스 관리에서 지웠어요.');
    };

    const ready = phase === 'ready' && state === 'ready';
    const failed = phase === 'error' || phase === 'unset' || state === 'error';
    return (
        <AdminLayout activePage={quoteDeskPageId('calc')} title="견적산출" eyebrow={null}
            titleAside={ready && data ? <AdminTabs size="lg" label="견적산출 화면" value={view} onChange={(value) => { setView(value); setOpened(null); }} items={[
                { value: 'rules', label: '계산 규칙' }, { value: 'units', label: '단가표' }, { value: 'products', label: '상품별 견적' }, { value: 'custom', label: '맞춤 견적' }, { value: 'fuel', label: '유류비' }, { value: 'market', label: '타사 비교' }, { value: 'checks', label: '확인할 것', count: checks.length },
            ]} /> : undefined}
            actions={data && ready ? <>
                {dirty && <AdminButton variant="weak" onClick={undo}>되돌리기</AdminButton>}
                <AdminButton variant={dirty ? 'primary' : 'secondary'} disabled={!dirty} loading={saving} onClick={save}>{dirty ? '규칙·원가 저장' : '저장됨'}</AdminButton>
            </> : undefined}>
            <div className="qc-page">
                {failed ? <AdminError reason={error || loadError || '견적 관리자 연결을 확인해 주세요.'} onRetry={() => { void read(); void load(); }} />
                    : !ready ? <AdminLoading label="견적 자료를 불러오는 중…" />
                        : !data ? <section className="qc-card qc-pad"><AdminEmpty title="아직 견적산출 자료가 없어요" description="규칙과 원가가 든 자료 파일을 한 번 불러오면 바로 쓸 수 있어요." action={<AdminFileButton variant="primary" accept="application/json,.json" onFiles={importFile}>자료 파일 불러오기</AdminFileButton>} /></section>
                            : view === 'rules' ? <CalcRules data={data} onChange={setData} onImport={importFile} />
                                : view === 'units' ? <CalcUnits data={data} saving={saving} onSave={saveData} onChange={(next, message) => { setData(next); adminNotify(message); }} />
                                    : view === 'fuel' ? <CalcFuel data={data} rows={rows} onChange={setData} onOpen={open} />
                                    : view === 'custom' ? <CalcCustom data={data} rows={rows} courses={courses} draft={custom} changed={customChanged} onDraft={setCustom} saving={saving} onSave={saveCustom} onSend={sendCustom} tier={tier} onTier={setTier} pax={pax} onPax={setPax} />
                                    : view === 'market' ? <CalcMarket calc={data} rows={rows} onOpen={open} />
                                    : view === 'checks' ? <CalcChecks data={data} rows={rows} checks={checks} saving={saving} onSave={saveData} onOpen={open} />
                                        : row ? <CalcDetail data={data} row={row} rows={rows} tier={tier} onTier={setTier} pax={pax} onPax={setPax} onBack={() => setOpened(null)} onApply={() => setApplyNames([row.name])}
                                            onSheet={(key, sheet) => setData((current) => setSheet(current!, key, sheet))} onProduct={(patch) => setData((current) => setProduct(current!, row.name, patch))} />
                                            : <CalcProducts data={data} rows={rows} tier={tier} onTier={setTier} picked={picked} onPicked={setPicked} onOpen={open} onApply={() => setApplyNames(picked)} onRules={() => setView('rules')}
                                                linked={[shop.length, shop.filter((product) => rows.some((entry) => entry.name === data.links?.[product.id])).length]} onLinks={() => setLinking(true)}
                                                gone={Object.keys(courses).filter((name) => data.products[name]?.gone).map((name): [string, string] => [name, nameWithDays(name, courses[name])])} onRemove={removeCourse} onShow={(name) => setData((current) => setProduct(current!, name, { gone: undefined }))} />}
            </div>
            <AdminDialog open={!!applyNames} onClose={() => setApplyNames(null)} size="lg" title="견적 반영하기" description="1인 금액, 만원이에요. 코스 관리와 연결한 상품 관리 금액이 함께 바뀌고, 홈페이지에도 바로 보여요. 이미 보낸 견적서는 그대로예요."
                submitLabel={`${applyRows.length}개 견적 반영하기`} submitting={applying || pricing} onSubmit={apply}>
                {applyRows.some((entry) => entry.product?.hold) && <AdminMessage tone="cautionary" title="원가를 확인해야 하는 상품이 들어 있어요">{applyRows.filter((entry) => entry.product?.hold).map((entry) => entry.name).join(', ')}</AdminMessage>}
                <div className="qc-apply">
                    {applyRows.map((entry) => <div key={entry.name}><b>{entry.name}</b>
                        {TIERS.map(({ id, label }) => {
                            const changes = diffs(entry.now[id], entry.next[id]);
                            if (!changes.some(Boolean)) return null;
                            return <p key={id}><span>{label}</span>{PAX.map((n, i) => (changes[i] ? <em key={n}>{n}인 <s>{entry.now[id][i] ? man(entry.now[id][i]!) : '없음'}</s> <strong>{man(entry.next[id][i]!)}</strong></em> : null))}</p>;
                        })}
                        {(entry.shop ?? []).filter((change) => change.changes > 0).map(({ product, tier: level, price }) => <p key={product.id} className="is-shop"><span>상품 관리</span><em>{product.name.trim()} · {level === 'full' ? '풀패키지' : '실속'}, 최저 {product.price === price ? <strong>{man(price)}</strong> : <><s>{man(product.price)}</s> <strong>{man(price)}</strong></>}</em></p>)}
                        {!entry.shop?.length && <p className="is-shop"><span>상품 관리</span><em>연결한 상품이 없어 코스만 바뀌어요</em></p>}</div>)}
                </div>
            </AdminDialog>
            {linking && data && <ShopLinkDialog data={data} rows={rows} products={shop} saving={saving} onSave={saveData} onClose={() => setLinking(false)} />}
        </AdminLayout>
    );
};
