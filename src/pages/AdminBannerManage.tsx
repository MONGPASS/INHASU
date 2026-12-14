import React, { useRef, useEffect, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
// 관리자가 고른 바로가기·이벤트 아이콘은 고객 화면과 같은 Material 글꼴로 보여 준다(CLAUDE.md 5.0 예외).
import { MaterialIcon } from '../components/admin/console/Icon';
import {
    AdminBadge, AdminButton, AdminChip, AdminEmpty, AdminField, AdminFileButton, AdminIconButton, AdminMessage, AdminPickCard, AdminSegmented, AdminSelect, AdminTextArea, AdminTextButton, AdminTextInput,
    IconApps, IconArrowDown, IconArrowUp, IconChevronDown, IconChevronLeft, IconChevronRight, IconImage, IconLaptop, IconMegaphone, IconMobile, IconPlus, IconTrash, IconUpload,
} from '../components/admin/ui';
import { api } from '../lib/api';
import { uploadImage } from '../utils/upload';
import { useAdminContentGuard } from '../hooks/useAdminContentGuard';
import { createAdminContentTask, withUploadedImage, moveAdminRow } from '../utils/adminContentWorkflow';
import { HomeBandsEditor, bandLinkBad } from '../components/admin/home/HomeBandsEditor';
import { durationLabel } from '../components/tours-mobile/tourListFilters';
import { HomeThemeSlotsEditor, rowPosition, slotStatus, type SlotCategory, type SlotProduct } from '../components/admin/home/HomeThemeSlotsEditor';
import { HomeVideosEditor, videoStatus } from '../components/admin/home/HomeVideosEditor';
import { BAND_MAX, VIDEO_MAX, THEME_MAX, PICK_MAX, HOME_SETTING_KEY, rowFallback, themeRowImage, defaultHomeSettings, parseHomeSettings, serializeHomeSettings, videoThumb, type HomeBand, type HomeSettings, type HomeVideo } from '../components/home/homeSettings';
import { BandColorBlock } from '../components/home/bandColors';
import './AdminBannerManage.css';
import './AdminHomeManage.css';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';

interface Banner {
    id: string;
    image: string;
    pcImage?: string;   // PC-only wide-aspect image. Falls back to `image` when empty.
    tag: string;
    title: string;
    subtitle: string;
    link?: string;
    // PC-only text overrides. When blank, PC reuses the mobile equivalents
    // above. Lets the admin write a shorter headline for PC's 60px font.
    pcTitle?: string;
    pcSubtitle?: string;
    pcTag?: string;
}

interface QuickLink {
    id: string;
    icon: string; // Material Symbol name
    image?: string; // Custom uploaded image (Base64)
    label: string;
    path: string;
}

interface EventBanner {
    id: string;
    image?: string; // Optional custom background image
    backgroundColor: string; // Default background color if no image
    tag: string;
    title: string;
    icon: string; // Material symbol
    link: string;
    location?: 'home' | 'products' | 'all'; // New field
}

interface CategoryTab {
    id: string; // 'central', 'gobi', 'khuvsgul', etc.
    name: string; // The category key (e.g. '중앙몽골') used for filtering
    title: string;
    subtitle: string;
    bannerImage: string;
}

interface HomeContent { banners: Banner[]; quickLinks: QuickLink[]; eventBanners: EventBanner[]; categoryTabs: CategoryTab[]; }

// Predefined Links for easy selection
const PREDEFINED_LINKS = [
    { label: '직접 입력', value: '' },
    { label: '홈 화면', value: '/' },
    { label: '여행상품 목록', value: '/products' },
    { label: '맞춤견적', value: '/custom-estimate' },
    { label: '동행찾기', value: '/travel-mates' },
    { label: '마이페이지', value: '/profile' },

    { label: '여행가이드', value: '/travel-guide' },
];

const DEFAULT_BANNERS: Banner[] = [
    {
        id: 'banner-1',
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCa-lOI8hWg7jkEPE6aLpgULy46wN1zu_SdVj-gwNCoVza2ioMGm0cfT7njLma7CYQJ7YOCcomwafa5fKhJc9eO0hKtIafFHLoS9Vw_f3fyxGnxJkpkfUIBcpBSK8kb0onNzfKU-ImdlsG7T9ipvcqEVeiv0IkkaRjkNX43p7iWB42lYEVlHp-virwWcrmYH0R2SNXPmyNr-nNF55R-vs8rATJH09lIQgi22C3kyFBnx7gHhz_pjfvaFOI5i-SonHUBrrbuY_hnNQ",
        tag: "Premium Trip",
        title: "지평선 끝에서 만나는\n태초의 대자연, 몽골",
        subtitle: "지금 가장 인기 있는 테를지 힐링 코스",
        link: "/products/1"
    },
    {
        id: 'banner-2',
        image: "https://lh3.googleusercontent.com/aida-public/AB6AXuB4K20GMVq8yGSfTci46S9biO_u2LDuxENlWBxUuJ0nn-vXp0HxEwZMChpGwntz2L5VISAaVTO0C3Jwe-ONgJLNcItHgdmG8Zb9pp-1uACHde5HETQBqmxnKmhs57ApVVkSCA6Kd-ta5q_h0ExQ84FYSY6vbGnDKD5yCJn-muLZnWDQCVEXnPd4YHvkNxzeRZmK1PN9XDNxQ1qdNDHGzJNqUkknzlI6FflIQG7Tnf1tHDg5TqEB8Gp1IlcZiBunTStiUDAFZDa0zQ",
        tag: "Gobi Adventure",
        title: "밤하늘을 수놓은\n쏟아지는 별빛 탐험",
        subtitle: "고비 사막 은하수 투어 얼리버드",
        link: "/products/2"
    }
];

const DEFAULT_LINKS: QuickLink[] = [
    { id: 'link-1', icon: 'grid_view', label: '여행상품', path: '/products' },
    { id: 'link-2', icon: 'receipt_long', label: '맞춤견적', path: '/custom-estimate' },
    { id: 'link-3', icon: 'groups', label: '동행찾기', path: '/travel-mates' },

    { id: 'link-5', icon: 'auto_stories', label: '여행가이드', path: '/travel-guide' },
];

const DEFAULT_EVENT_BANNERS: EventBanner[] = [
    {
        id: 'event-1',
        backgroundColor: '#0F766E', // teal-700 (고객 화면 기본 이벤트 색)
        tag: 'EVENT',
        title: '친구와 함께하면\n10만원 할인!',
        icon: 'redeem',
        link: '#',
        location: 'all'
    }
];

const DEFAULT_CATEGORY_TABS: CategoryTab[] = [
    {
        id: 'central',
        name: '중앙몽골',
        title: '중앙몽골의 대초원',
        subtitle: '테를지 국립공원부터 \n카라코룸 옛 수도까지',
        bannerImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCViCzrsaryy2z22sZJjJC2yPok7E9fmP1eXTz5wxd0B9jW3b8ccHatM2GhE_PpfKvS4v62VtA9hKyqw0dGAuFEsBQax20AoO8MdCUXLg00zA8ODyeJZh-S9i4BUVoD3jx3bueEDMJeAJknjXRv9dg0xSf2FnfAZjPTTIHQoJm77_1r5C4ZlTxJWlzEkoI1s2BhdWPaYC11Q17j9_gAO2hS0gUFXxzfVl469Mp7kJGlkuZc39udLK16lJgqurk2l1VXHODjPbZ5gA'
    },
    {
        id: 'gobi',
        name: '고비사막',
        title: '쏟아지는 은하수',
        subtitle: '끝없이 펼쳐진 모래사막과 \n밤하늘의 별을 만나다',
        bannerImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB4K20GMVq8yGSfTci46S9biO_u2LDuxENlWBxUuJ0nn-vXp0HxEwZMChpGwntz2L5VISAaVTO0C3Jwe-ONgJLNcItHgdmG8Zb9pp-1uACHde5HETQBqmxnKmhs57ApVVkSCA6Kd-ta5q_h0ExQ84FYSY6vbGnDKD5yCJn-muLZnWDQCVEXnPd4YHvkNxzeRZmK1PN9XDNxQ1qdNDHGzJNqUkknzlI6FflIQG7Tnf1tHDg5TqEB8Gp1IlcZiBunTStiUDAFZDa0zQ'
    },
    {
        id: 'khuvsgul',
        name: '홉스굴',
        title: '몽골의 푸른 진주',
        subtitle: '지상 낙원 홉스굴 호수에서 \n즐기는 진정한 힐링',
        bannerImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC2c-W88eNfAuepIIez8D142m0RaAu5IIVeT9H7JHKMdO_hBpKiaj9qahcrzlVZlKjJqxXoq0VzO-Aw0A7EN_sDU5pp1smnpRkWy6O3lt4E4KuNi4L3q95jN8U_VmB_8uMcgoSNcE8b0HtZVflsg_87AOF659W686DmWlQPYRdZW0HyVcje7MtAmXT-KDvgPboK9HujomSiuwF7EPAIP4cC_s0405X2ZaWONxKLKPMLHrNtX-m2362SM10q9c7aC5w_afAeRLJU2w'
    },
];

const EVENT_COLORS = ['#0F766E', '#12b28c', '#6D28D9', '#E11D48', '#1A1B1E'];
const EVENT_PLACES: { value: NonNullable<EventBanner['location']>; label: string; summary: string }[] = [
    { value: 'all', label: '전체 (홈 + 상품)', summary: '홈 + 여행상품' }, { value: 'home', label: '홈만', summary: '홈 화면만' }, { value: 'products', label: '여행상품만', summary: '여행상품 페이지만' },
];
const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value || '');

/** 홈 구역 탭(2026-11-30 디자인 ‘관리자 — 홈 화면 관리’) */
type Sec = 'banner' | 'theme' | 'benefit' | 'video';
const SECS: { key: Sec; label: string; desc: string }[] = [
    { key: 'banner', label: '메인 배너', desc: '홈 맨 위 슬라이드예요. 위에서부터 순서대로 넘어가요.' },
    { key: 'theme', label: '테마 줄 · PICK', desc: '줄과 탭을 원하는 만큼 더하고, 자리마다 보여 줄 투어를 직접 고르거나 카테고리를 정해요.' },
    { key: 'benefit', label: '혜택 배너', desc: '홈 가운데 띠에서 넘겨 보는 배너예요. 모두 지우면 이 띠가 빠져요.' },
    { key: 'video', label: '영상', desc: '유튜브 링크만 붙여 넣으면 썸네일이 들어가요. 모두 지우면 이 구역이 빠져요.' },
];
const firstLine = (text: string | undefined) => (text || '').split('\n')[0].trim();
/** 목록 줄 하나 */
interface ListItem { key: string; title: string; meta: string; strong?: boolean; thumb: React.ReactNode; move?: { label: string; first: boolean; last: boolean; up: () => void; down: () => void } }
const nowLabel = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

export const AdminBannerManage: React.FC = () => {
    // Buffering state (changes applied here first)
    const [banners, setBanners] = useState<Banner[]>([]);
    const [links, setLinks] = useState<QuickLink[]>([]);
    const [eventBanners, setEventBanners] = useState<EventBanner[]>([]);
    const [categoryTabs, setCategoryTabs] = useState<CategoryTab[]>([]);
    // 새 홈의 테마 줄·추천 PICK 탭·혜택 배너·영상(설정 표 home_v2). 배너 표와 따로 저장하지만 같은 ‘변경사항 저장’ 버튼을 쓴다.
    const [extras, setExtras] = useState<HomeSettings>(defaultHomeSettings);
    const [slotProducts, setSlotProducts] = useState<SlotProduct[]>([]);
    const [slotCategories, setSlotCategories] = useState<SlotCategory[]>([]);
    const extrasRef = useRef(extras); extrasRef.current = extras;
    const savedExtrasRef = useRef<HomeSettings | null>(null);
    // 바뀐 쪽만 저장한다: contentDirty = 배너 표(메인 배너·아이콘·이벤트·여행지 테마), extrasDirty = 테마 줄·PICK 탭·혜택 배너
    const contentDirty = useRef(false), extrasDirty = useRef(false);
    const [isLoading, setIsLoading] = useState(true);

    // UI state
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const task = useRef(createAdminContentTask());
    const mounted = useRef(true), dirty = useRef(false);
    const [busy, setBusy] = useState<'upload' | 'save' | null>(null);
    const [notice, setNotice] = useState(''), [loadError, setLoadError] = useState(''), [loadAttempt, setLoadAttempt] = useState(0);
    const dataRef = useRef<HomeContent>({ banners, quickLinks: links, eventBanners, categoryTabs });
    dataRef.current = { banners, quickLinks: links, eventBanners, categoryTabs };
    // Last loaded/saved content for 되돌리기. Rows are replaced immutably, so references stay intact.
    const savedRef = useRef<HomeContent | null>(null);
    const [savedAt, setSavedAt] = useState('');
    // Screen-only open/closed state; never sent with the save payload.
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
    // 메인 배너의 ‘PC에서 다른 문구 쓰기’를 켰지만 아직 비어 있는 배너(화면 상태, 저장하지 않는다)
    const [pcOwn, setPcOwn] = useState<Record<string, boolean>>({});
    // 지금 보는 구역과 구역마다 고른 줄
    const [sec, setSec] = useState<Sec>('banner');
    const [picked, setPicked] = useState<Record<Sec, number>>({ banner: 0, theme: 0, benefit: 0, video: 0 });
    const pick = (key: Sec, index: number) => setPicked(previous => ({ ...previous, [key]: Math.max(0, index) }));
    // 새 홈(2026-11-25)에 보이지 않는 예전 구역(바로가기 아이콘·이벤트 배너·여행지 테마)은 접어 둔다. 저장된 자료는 그대로 두고 저장할 때도 함께 보낸다.
    const [legacyOpen, setLegacyOpen] = useState(false);
    useAdminContentGuard(() => ({ busy: task.current.busy(), dirty: dirty.current }), setNotice);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

    // Initial Load from API
    useEffect(() => {
        let current = true;
        setIsLoading(true); setLoadError('');
        const fetchData = async () => {
            try {
                // 설정을 못 읽은 채로 편집하면 저장된 테마 줄·혜택 배너를 기본값으로 덮어쓸 수 있어 함께 읽는다(하나라도 실패하면 편집을 막는다).
                const [data, setting, productRows, categoryRows] = await Promise.all([api.banners.get(), api.settings.get(HOME_SETTING_KEY), api.products.list(), api.categories.list()]);
                if (!current) return;
                if (!Array.isArray(productRows)) throw new Error('상품 목록의 형식을 확인해 주세요.');
                if (!data || ['banners', 'quickLinks', 'eventBanners', 'categoryTabs'].some(key => !Array.isArray((data as any)[key]))) throw new Error('홈 화면 자료의 형식을 확인해 주세요.');
                const loaded: HomeContent = {
                    banners: data.banners.map((b: any) => ({
                        id: b.id, image: b.image, pcImage: b.pc_image || b.pcImage || '',
                        tag: b.tag || 'Premium Trip',
                        title: b.title, subtitle: b.subtitle, link: b.link,
                        pcTitle: b.pc_title || b.pcTitle || '',
                        pcSubtitle: b.pc_subtitle || b.pcSubtitle || '',
                        pcTag: b.pc_tag || b.pcTag || '',
                    })),
                    quickLinks: data.quickLinks.map((l: any) => ({
                        id: l.id, icon: l.icon, image: l.image, label: l.label, path: l.path
                    })),
                    eventBanners: data.eventBanners.map((e: any) => ({
                        id: e.id, image: e.image, backgroundColor: e.background_color,
                        tag: e.tag, title: e.title, icon: e.icon, link: e.link, location: e.location
                    })),
                    categoryTabs: data.categoryTabs.map((c: any) => ({
                        id: c.id, name: c.name, title: c.title, subtitle: c.subtitle, bannerImage: c.banner_image
                    })),
                };
                setBanners(loaded.banners); setLinks(loaded.quickLinks); setEventBanners(loaded.eventBanners); setCategoryTabs(loaded.categoryTabs);
                savedRef.current = loaded;
                const loadedExtras = parseHomeSettings(setting?.value);
                setExtras(loadedExtras); savedExtrasRef.current = loadedExtras; contentDirty.current = false; extrasDirty.current = false;
                // 판매 중 상품(자리마다 몇 개가 보이는지 세는 데만 쓴다)과 상품 카테고리(홈과 같은 거르기)
                setSlotProducts(productRows.filter((p: any) => !p.status || p.status === 'active')
                    .map((p: any) => {
                        const type = p.packageType ?? p.package_type;
                        return { id: String(p.id), name: (p.name || '').trim(), category: p.category || '', tags: Array.isArray(p.tags) ? p.tags : [], packageType: type === 'full' || type === 'value' ? type : null, duration: durationLabel(p.duration) };
                    }));
                setSlotCategories((Array.isArray(categoryRows) ? categoryRows : [])
                    .filter((c: any) => c.is_active !== false && c.is_active !== 0 && c.id !== 'all' && (!c.type || c.type === 'product'))
                    .sort((a: any, b: any) => (a.sort_order ?? a.order ?? 0) - (b.sort_order ?? b.order ?? 0))
                    .map((c: any) => ({ id: c.id, name: c.name || c.id })));
            } catch (error) {
                if (current) setLoadError('홈 화면 자료를 불러오지 못했습니다. 다시 불러온 뒤 편집해 주세요.');
            } finally {
                if (current) setIsLoading(false);
            }
        };
        fetchData();
        return () => { current = false; };
    }, [loadAttempt]);

    // Change Detection
    const markUnsaved = () => { contentDirty.current = true; dirty.current = true; setHasUnsavedChanges(true); setNotice(''); };
    const changeExtras = (update: (previous: HomeSettings) => HomeSettings) => { setExtras(update); extrasDirty.current = true; dirty.current = true; setHasUnsavedChanges(true); setNotice(''); };

    // 테마 줄 · PICK 탭 · 혜택 배너
    const changeRow = (index: number, field: 'title' | 'sub' | 'categoryId', value: string) => changeExtras(previous => ({ ...previous, themeRows: previous.themeRows.map((row, i) => i === index ? { ...row, [field]: value } : row) }));
    const changeRowIds = (index: number, ids: string[]) => changeExtras(previous => ({ ...previous, themeRows: previous.themeRows.map((row, i) => i === index ? { ...row, productIds: ids } : row) }));
    const addRow = () => {
        if (extras.themeRows.length >= THEME_MAX) return;
        pick('theme', extras.themeRows.length);
        changeExtras(previous => ({ ...previous, themeRows: [...previous.themeRows, { title: '', sub: '', image: themeRowImage(previous.themeRows.length), categoryId: '', productIds: [] }] }));
    };
    const moveRow = (index: number, step: number) => { if (task.current.busy()) return; changeExtras(previous => ({ ...previous, themeRows: moveAdminRow(previous.themeRows, index, step) })); followMove('theme', index, step); };
    const deleteRow = async (index: number) => {
        if (await adminConfirm('이 테마 줄을 홈에서 삭제할까요?')) changeExtras(previous => ({ ...previous, themeRows: previous.themeRows.filter((_, i) => i !== index) }));
    };
    const changeTabIds = (index: number, ids: string[]) => changeExtras(previous => ({ ...previous, pickTabs: previous.pickTabs.map((tab, i) => i === index ? { ...tab, productIds: ids } : tab) }));
    const addTab = () => changeExtras(previous => (previous.pickTabs.length >= PICK_MAX ? previous : { ...previous, pickTabs: [...previous.pickTabs, { label: '', categoryId: '', productIds: [] }] }));
    const moveTab = (index: number, step: number) => changeExtras(previous => ({ ...previous, pickTabs: moveAdminRow(previous.pickTabs, index, step) }));
    const deleteTab = async (index: number) => {
        if (await adminConfirm('이 PICK 탭을 삭제할까요?')) changeExtras(previous => ({ ...previous, pickTabs: previous.pickTabs.filter((_, i) => i !== index) }));
    };
    const addVideo = () => { pick('video', extras.videos.length); changeExtras(previous => ({ ...previous, videos: [...previous.videos, { id: `video-${Date.now()}`, title: '', tags: '', url: '', image: '' }] })); };
    const changeVideo = (id: string, field: keyof HomeVideo, value: string) => changeExtras(previous => ({ ...previous, videos: previous.videos.map(v => v.id === id ? { ...v, [field]: value } : v) }));
    const moveVideo = (index: number, step: number) => { if (task.current.busy()) return; changeExtras(previous => ({ ...previous, videos: moveAdminRow(previous.videos, index, step) })); followMove('video', index, step); };
    const deleteVideo = async (id: string) => {
        if (await adminConfirm('이 영상을 목록에서 삭제할까요?')) changeExtras(previous => ({ ...previous, videos: previous.videos.filter(v => v.id !== id) }));
    };
    const changeTab = (index: number, field: 'label' | 'categoryId', value: string) => changeExtras(previous => ({ ...previous, pickTabs: previous.pickTabs.map((tab, i) => i === index ? { ...tab, [field]: value } : tab) }));
    const addBand = () => { pick('benefit', extras.bands.length); changeExtras(previous => ({ ...previous, bands: [...previous.bands, { id: `band-${Date.now()}`, title: '', titleShort: '', tags: '', image: '', image2: '', alt: '', link: '', bg: '' }] })); };
    const changeBand = (id: string, field: keyof HomeBand, value: string) => changeExtras(previous => ({ ...previous, bands: previous.bands.map(b => b.id === id ? { ...b, [field]: value } : b) }));
    const moveBand = (index: number, step: number) => { if (task.current.busy()) return; changeExtras(previous => ({ ...previous, bands: moveAdminRow(previous.bands, index, step) })); followMove('benefit', index, step); };
    const deleteBand = async (id: string) => {
        if (await adminConfirm('이 혜택 배너를 삭제할까요?')) changeExtras(previous => ({ ...previous, bands: previous.bands.filter(b => b.id !== id) }));
    };

    const locked = !!busy || isLoading || !!loadError;
    /** 고른 줄을 옮기면 고른 표시도 함께 옮긴다 */
    const followMove = (key: Sec, index: number, step: number) => setPicked(previous => (previous[key] === index ? { ...previous, [key]: index + step } : previous[key] === index + step ? { ...previous, [key]: index } : previous));

    // CRUD - Banners
    const addBanner = () => {
        const newId = `banner-${Date.now()}`;
        setBanners(previous => [...previous, {
            id: newId, image: "", pcImage: "",
            tag: "", title: "", subtitle: "", link: "",
            pcTitle: "", pcSubtitle: "", pcTag: "",
        }]);
        pick('banner', banners.length);
        markUnsaved();
    };

    const deleteBanner = async (id: string) => {
        if (await adminConfirm('정말 삭제하시겠습니까?')) {
            setBanners(previous => previous.filter(b => b.id !== id));
            markUnsaved();
        }
    };

    const handleBannerChange = (id: string, field: keyof Banner, value: string) => {
        setBanners(previous => previous.map(b => b.id === id ? { ...b, [field]: value } : b));
        markUnsaved();
    };

    // CRUD - Links
    const addLink = (preset?: QuickLink) => {
        const newId = `link-${Date.now()}`;
        setLinks(previous => [...previous, preset ? { ...preset, id: newId } : { id: newId, icon: 'star', label: '새 메뉴', path: '#' }]);
        markUnsaved();
    };

    const deleteLink = async (id: string) => {
        if (await adminConfirm('정말 삭제하시겠습니까?')) {
            setLinks(previous => previous.filter(l => l.id !== id));
            markUnsaved();
        }
    };

    const moveLink = (index: number, direction: 'left' | 'right') => {
        const newLinks = [...links];
        if (direction === 'left') {
            if (index === 0) return;
            [newLinks[index - 1], newLinks[index]] = [newLinks[index], newLinks[index - 1]];
        } else {
            if (index === newLinks.length - 1) return;
            [newLinks[index], newLinks[index + 1]] = [newLinks[index + 1], newLinks[index]];
        }
        setLinks(newLinks);
        markUnsaved();
    };

    const handleLinkChange = (id: string, field: keyof QuickLink, value: string) => {
        setLinks(previous => previous.map(l => l.id === id ? { ...l, [field]: value } : l));
        markUnsaved();
    };

    // CRUD - Event Banners
    const addEventBanner = () => {
        const newId = `event-${Date.now()}`;
        setEventBanners(previous => [...previous, {
            id: newId, backgroundColor: EVENT_COLORS[0], tag: 'NEW', title: '새로운 이벤트', icon: 'campaign', link: '#', location: 'all'
        }]);
        setCollapsed(previous => ({ ...previous, ...Object.fromEntries(eventBanners.map(e => [e.id, true])), [newId]: false }));
        markUnsaved();
    };
    const deleteEventBanner = async (id: string) => {
        if (await adminConfirm('정말 삭제하시겠습니까?')) {
            setEventBanners(previous => previous.filter(e => e.id !== id));
            markUnsaved();
        }
    };
    const moveEventBanner = (index: number, direction: 'left' | 'right') => {
        const newEvents = [...eventBanners];
        if (direction === 'left') { if (index === 0) return;[newEvents[index - 1], newEvents[index]] = [newEvents[index], newEvents[index - 1]]; }
        else { if (index === newEvents.length - 1) return;[newEvents[index], newEvents[index + 1]] = [newEvents[index + 1], newEvents[index]]; }
        setEventBanners(newEvents); markUnsaved();
    };
    const handleEventChange = (id: string, field: keyof EventBanner, value: string) => {
        setEventBanners(previous => previous.map(e => e.id === id ? { ...e, [field]: value } : e));
        markUnsaved();
    };

    // CRUD - Category Tabs
    const handleCategoryChange = (id: string, field: keyof CategoryTab, value: string) => {
        setCategoryTabs(previous => previous.map(c => c.id === id ? { ...c, [field]: value } : c));
        markUnsaved();
    };

    const moveBanner = (index: number, step: number) => {
        if (task.current.busy()) return;
        setBanners(previous => moveAdminRow(previous, index, step)); followMove('banner', index, step); markUnsaved();
    };
    // Capture the target once and apply only its image to the latest form state.
    type UploadType = 'banner' | 'pcBanner' | 'icon' | 'event' | 'category' | 'band' | 'band2' | 'row' | 'video';
    const handleUpload = async (file: File | undefined, type: UploadType, id: string) => {
        if (!file || !id || isLoading || loadError) return;
        const release = task.current.begin('upload'); if (!release) return;
        setBusy('upload'); setNotice('');
        try {
            const folder = type === 'icon' ? 'icons' : type === 'event' ? 'events' : type === 'category' ? 'categories' : 'banners';
            const url = await uploadImage(file, folder);
            if (!mounted.current) return;
            if (type === 'banner' || type === 'pcBanner') setBanners(previous => withUploadedImage(previous, id, type === 'banner' ? 'image' : 'pcImage', url));
            if (type === 'icon') setLinks(previous => withUploadedImage(previous, id, 'image', url));
            if (type === 'event') setEventBanners(previous => withUploadedImage(previous, id, 'image', url));
            if (type === 'category') setCategoryTabs(previous => withUploadedImage(previous, id, 'bannerImage', url));
            if (type === 'video') changeExtras(previous => ({ ...previous, videos: withUploadedImage(previous.videos, id, 'image', url) }));
            else if (type === 'row') changeExtras(previous => ({ ...previous, themeRows: previous.themeRows.map((row, i) => String(i) === id ? { ...row, image: url } : row) }));
            else if (type === 'band' || type === 'band2') changeExtras(previous => ({ ...previous, bands: withUploadedImage(previous.bands, id, type === 'band' ? 'image' : 'image2', url) }));
            else markUnsaved();
        } catch (error: any) { if (mounted.current) setNotice(error?.message || '이미지를 업로드하지 못했습니다. 입력한 내용은 유지됩니다. 다시 선택해 주세요.'); }
        finally { release(); if (mounted.current) setBusy(null); }
    };

    const clearPcImage = (id: string) => {
        setBanners(previous => previous.map(b => b.id === id ? { ...b, pcImage: '' } : b));
        markUnsaved();
    };

    const clearEventImage = (id: string) => {
        setEventBanners(previous => previous.map(e => e.id === id ? { ...e, image: '' } : e));
        markUnsaved();
    };

    // Save Action via API
    const saveAll = async () => {
        if (isLoading || loadError || !dirty.current) return;
        // 제목이 없는 혜택 배너는 홈에 그릴 수 없다 — 저장 전에 알려 준다.
        if (extrasRef.current.bands.some(b => !b.title.trim())) { setNotice('혜택 배너의 제목을 입력해 주세요. 쓰지 않는 배너는 삭제해 주세요.'); return; }
        if (extrasRef.current.bands.some(b => b.bg.trim() && !/^#[0-9a-fA-F]{6}$/.test(b.bg.trim()))) { setNotice('혜택 배너 바탕색은 #RRGGBB 형식으로 적어 주세요.'); return; }
        if (extrasRef.current.themeRows.some(r => !r.title.trim())) { setNotice('테마 줄의 제목을 입력해 주세요. 쓰지 않는 줄은 삭제해 주세요.'); return; }
        if (extrasRef.current.pickTabs.some(t => !t.label.trim())) { setNotice('PICK 탭 이름을 입력해 주세요. 쓰지 않는 탭은 삭제해 주세요.'); return; }
        if (extrasRef.current.videos.some(v => !v.title.trim())) { setNotice('영상의 제목을 입력해 주세요. 쓰지 않는 영상은 삭제해 주세요.'); return; }
        if (extrasRef.current.videos.some(v => v.url.trim() && !/^https:\/\//.test(v.url.trim()))) { setNotice('영상 링크는 https:// 로 시작하는 주소를 적어 주세요.'); return; }
        const release = task.current.begin('save'); if (!release) return;
        setBusy('save'); setNotice('');
        const snapshot = dataRef.current, extrasSnapshot = extrasRef.current;
        try {
            if (contentDirty.current) { await api.banners.save(snapshot); contentDirty.current = false; savedRef.current = snapshot; }
            if (extrasDirty.current) { await api.settings.save(HOME_SETTING_KEY, serializeHomeSettings(extrasSnapshot)); extrasDirty.current = false; savedExtrasRef.current = extrasSnapshot; }
            if (!mounted.current) return;
            setSavedAt(nowLabel());
            dirty.current = false; setHasUnsavedChanges(false); adminNotify('저장되었습니다!', 'success');
        } catch (error: any) { if (mounted.current) setNotice('저장하지 못했습니다. 입력한 내용은 유지됩니다. ' + (error?.message || '다시 시도해 주세요.')); }
        finally { release(); if (mounted.current) setBusy(null); }
    };

    // Discard local edits back to the last loaded/saved content. Nothing is sent to the server.
    const revertAll = async () => {
        const saved = savedRef.current;
        if (!saved || task.current.busy() || !dirty.current) return;
        if (!await adminConfirm('저장하지 않은 변경사항을 모두 되돌릴까요?')) return;
        setBanners(saved.banners); setLinks(saved.quickLinks); setEventBanners(saved.eventBanners); setCategoryTabs(saved.categoryTabs);
        if (savedExtrasRef.current) setExtras(savedExtrasRef.current);
        contentDirty.current = false; extrasDirty.current = false;
        dirty.current = false; setHasUnsavedChanges(false); setNotice('');
    };

    const isOpen = (id: string) => !collapsed[id];
    const toggleOpen = (id: string) => setCollapsed(previous => ({ ...previous, [id]: !previous[id] }));
    const setAllOpen = (ids: string[], open: boolean) => setCollapsed(previous => ({ ...previous, ...Object.fromEntries(ids.map(id => [id, !open])) }));

    const canSave = hasUnsavedChanges && !locked;
    const statusText = isLoading ? '홈 화면 자료를 불러오는 중…'
        : loadError ? '자료를 불러오지 못했어요'
        : busy === 'upload' ? '이미지 업로드 중… 완료 후 변경사항을 저장해 주세요.'
        : busy === 'save' ? '홈 화면 저장 중…'
        : hasUnsavedChanges ? '저장하지 않은 변경이 있어요'
        : savedAt ? `${savedAt} 저장됨 · 홈에 공개 중` : '홈에 공개된 내용과 같아요';
    const statusTone = loadError ? 'is-error' : busy || isLoading ? 'is-busy' : hasUnsavedChanges ? 'is-dirty' : 'is-clean';
    const anyEventOpen = eventBanners.some(e => isOpen(e.id));
    const linkSuggestions = DEFAULT_LINKS.filter(s => !links.some(l => l.path === s.path));

    const sectionHead = (id: string, title: string, count: number, description: string, add?: { label: string; onClick: () => void }) => (
        <div id={id} className="hm-sec-head">
            <div className="hm-sec-text">
                <div className="hm-sec-title"><h3>{title}</h3><AdminBadge>{count}</AdminBadge></div>
                <p>{description}</p>
            </div>
            {add && <AdminButton variant="secondary" leading={<IconPlus />} onClick={add.onClick}>{add.label}</AdminButton>}
        </div>
    );

    const preview = (url: string | undefined, className: string) => url ? <img className={className} src={url} alt="" loading="lazy" /> : null;

    /** 메인 배너 편집판: 위 모바일(16:10)·PC(21:9) 미리보기 → 태그·링크 → 제목·부제목 → ‘PC에서 다른 문구 쓰기’ */
    const renderBanner = (banner: Banner) => {
        const pcUsed = !!(banner.pcTag || banner.pcTitle || banner.pcSubtitle);
        const pcOn = pcUsed || !!pcOwn[banner.id];
        const togglePc = () => {
            if (pcOn) {
                setBanners(previous => previous.map(b => b.id === banner.id ? { ...b, pcTag: '', pcTitle: '', pcSubtitle: '' } : b));
                if (pcUsed) markUnsaved();
                setPcOwn(previous => ({ ...previous, [banner.id]: false }));
            } else setPcOwn(previous => ({ ...previous, [banner.id]: true }));
        };
        const pcImage = banner.pcImage || banner.image;
        return (
            <div className="hmx-banner">
                <div className="hmx-media">
                    <div className="hmx-shot is-m">
                        <span className="hmx-shot-label"><span><IconMobile />모바일 · 16:10</span><em>필수</em></span>
                        <div className="hmx-img is-m">
                            {preview(banner.image, '')}
                            <span className="hmx-shade is-bottom" />
                            <span className="hmx-mtext">{banner.tag && <span>{banner.tag}</span>}<b>{banner.title || '제목을 입력하세요'}</b>{banner.subtitle && <span>{banner.subtitle}</span>}</span>
                            <span className="hmx-img-tools">
                                <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label="모바일 이미지 변경" leading={<IconUpload />} onFiles={(files) => handleUpload(files[0], 'banner', banner.id)}>{banner.image ? '바꾸기' : '올리기'}</AdminFileButton>
                            </span>
                        </div>
                    </div>
                    <div className="hmx-shot is-p">
                        <span className="hmx-shot-label"><span><IconLaptop />PC · 21:9</span><em>선택 · 비우면 모바일 이미지를 써요</em></span>
                        <div className="hmx-img is-p">
                            {preview(pcImage, '')}
                            <span className="hmx-shade is-left" />
                            <span className="hmx-ptext">
                                {(pcOn && banner.pcTag) || banner.tag ? <span>{(pcOn && banner.pcTag) || banner.tag}</span> : null}
                                <b>{(pcOn && banner.pcTitle) || banner.title || '제목을 입력하세요'}</b>
                                {(pcOn && banner.pcSubtitle) || banner.subtitle ? <span>{(pcOn && banner.pcSubtitle) || banner.subtitle}</span> : null}
                            </span>
                            <span className="hmx-img-tools">
                                {banner.pcImage && <button type="button" className="adm-hmx-pill" onClick={() => clearPcImage(banner.id)}>제거</button>}
                                <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label="PC 와이드 이미지 변경" leading={<IconUpload />} onFiles={(files) => handleUpload(files[0], 'pcBanner', banner.id)}>{banner.pcImage ? '바꾸기' : 'PC 이미지 올리기'}</AdminFileButton>
                            </span>
                        </div>
                    </div>
                </div>
                <div className="hmx-rule" />
                <div className="hmx-cols is-tag">
                    <label className="hmx-field"><span className="hmx-label"><span>태그</span></span>
                        <AdminTextInput className="hmx-input" value={banner.tag} placeholder="예: Premium Trip" onChange={(e) => handleBannerChange(banner.id, 'tag', e.target.value)} /></label>
                    <label className="hmx-field"><span className="hmx-label"><span>링크</span></span>
                        <AdminTextInput className="hmx-input" value={banner.link || ''} placeholder="/products/..." onChange={(e) => handleBannerChange(banner.id, 'link', e.target.value)} />
                        {!banner.link && <span className="hmx-help">비우면 눌러도 이동하지 않아요.</span>}</label>
                </div>
                <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수)</em></span><small>줄바꿈은 Enter</small></span>
                    <AdminTextArea className="hmx-area" aria-label="제목" minRows={2} value={banner.title} placeholder="예: 은하수 아래 게르에서 보내는 3박 4일" onChange={(e) => handleBannerChange(banner.id, 'title', e.target.value)} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>부제목</span></span>
                    <AdminTextInput className="hmx-input" value={banner.subtitle} placeholder="예: 소규모 단독 투어 · 한국어 가이드" onChange={(e) => handleBannerChange(banner.id, 'subtitle', e.target.value)} /></label>
                <div className="hmx-pcbox">
                    <div className="hmx-pcbox-row">
                        <IconLaptop />
                        <span className="hmx-pcbox-text"><b>PC에서 다른 문구 쓰기</b><small>{pcOn ? 'PC 배너에는 아래 문구가 보여요' : '끄면 위의 기본 문구를 PC에도 그대로 써요'}</small></span>
                        <button type="button" className="adm-hmx-switch" aria-pressed={pcOn} aria-label="PC에서 다른 문구 쓰기" onClick={togglePc}><span /></button>
                    </div>
                    {pcOn && (
                        <div className="hmx-pcbox-body">
                            <label className="hmx-field"><span className="hmx-label"><span>PC 태그</span></span>
                                <AdminTextInput className="hmx-input" value={banner.pcTag || ''} placeholder="비우면 기본 태그" onChange={(e) => handleBannerChange(banner.id, 'pcTag', e.target.value)} /></label>
                            <label className="hmx-field"><span className="hmx-label"><span>PC 제목</span></span>
                                <AdminTextArea className="hmx-area" aria-label="PC 제목" minRows={2} value={banner.pcTitle || ''} placeholder="비우면 기본 제목" onChange={(e) => handleBannerChange(banner.id, 'pcTitle', e.target.value)} /></label>
                            <label className="hmx-field"><span className="hmx-label"><span>PC 부제목</span></span>
                                <AdminTextInput className="hmx-input" value={banner.pcSubtitle || ''} placeholder="비우면 기본 부제목" onChange={(e) => handleBannerChange(banner.id, 'pcSubtitle', e.target.value)} /></label>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderLink = (link: QuickLink, index: number) => (
        <div className="hm-icon-card" key={link.id}>
            <div className="hm-icon-top">
                <span className={`hm-icon-img${link.image ? ' has-image' : ''}`}>{link.image ? <img src={link.image} alt="" /> : <MaterialIcon name={link.icon} />}</span>
                <span className="hm-icon-meta"><span className="hm-icon-num">#{index + 1}</span><span className={`hm-name${link.label ? '' : ' is-empty'}`}>{link.label || '이름 없음'}</span></span>
                <AdminFileButton size="sm" accept="image/*" aria-label={`바로가기 #${index + 1} 이미지 변경`} leading={<IconUpload />} onFiles={(files) => handleUpload(files[0], 'icon', link.id)}>이미지</AdminFileButton>
            </div>
            <AdminTextInput aria-label="라벨" value={link.label} placeholder="이름 (예: 여행상품)" onChange={(e) => handleLinkChange(link.id, 'label', e.target.value)} />
            <AdminTextInput aria-label="링크" value={link.path} placeholder="링크 (예: /products)" onChange={(e) => handleLinkChange(link.id, 'path', e.target.value)} />
            <div className="hm-icon-tools">
                <AdminIconButton size="sm" variant="outlined" label="바로가기 앞으로" disabled={index === 0} onClick={() => moveLink(index, 'left')}><IconChevronLeft /></AdminIconButton>
                <AdminIconButton size="sm" variant="outlined" label="바로가기 뒤로" disabled={index === links.length - 1} onClick={() => moveLink(index, 'right')}><IconChevronRight /></AdminIconButton>
                <AdminIconButton size="sm" variant="outlined" className="hm-push" label="바로가기 삭제" onClick={() => void deleteLink(link.id)}><IconTrash /></AdminIconButton>
            </div>
        </div>
    );

    const renderEvent = (banner: EventBanner, index: number) => {
        const open = isOpen(banner.id), color = isHex(banner.backgroundColor) ? banner.backgroundColor : EVENT_COLORS[0];
        const place = EVENT_PLACES.find(p => p.value === (banner.location || 'all')) || EVENT_PLACES[0];
        const summary = [banner.tag || '태그 없음', place.summary, banner.link || '링크 없음'].join(' · ');
        const name = (banner.title || '').split('\n')[0];
        return (
            <section className="hm-card" key={banner.id}>
                <div className="hm-card-head">
                    <AdminPickCard className="hm-card-toggle" expanded={open} aria-label={`이벤트 배너 #${index + 1} ${open ? '접기' : '펼치기'}`} onClick={() => toggleOpen(banner.id)}>
                        <span className={`hm-chev${open ? ' is-open' : ''}`}><IconChevronDown /></span>
                        {/* 배경색은 고객 화면에 그대로 쓰이는 값이라 칠해서 보여 준다(디자인 문서 7절 예외) */}
                        <span className="hm-thumb hm-thumb-event" style={{ background: color }}>{banner.image ? preview(banner.image, 'hm-cover') : <IconMegaphone aria-hidden="true" />}</span>
                        <AdminBadge>#{index + 1}</AdminBadge>
                        <span className="hm-head-text">
                            <span className={`hm-name${name ? '' : ' is-empty'}`}>{name || '제목 없음'}</span>
                            <span className="hm-summary">{summary}</span>
                        </span>
                    </AdminPickCard>
                    <span className="hm-tools">
                        <AdminIconButton size="sm" variant="outlined" label="이벤트 배너 위로" disabled={index === 0} onClick={() => moveEventBanner(index, 'left')}><IconArrowUp /></AdminIconButton>
                        <AdminIconButton size="sm" variant="outlined" label="이벤트 배너 아래로" disabled={index === eventBanners.length - 1} onClick={() => moveEventBanner(index, 'right')}><IconArrowDown /></AdminIconButton>
                        <AdminIconButton size="sm" variant="outlined" label="이벤트 배너 삭제" onClick={() => void deleteEventBanner(banner.id)}><IconTrash /></AdminIconButton>
                    </span>
                </div>
                {open && (
                    <div className="hm-card-body">
                        <div className="hm-media">
                            <div className={`hm-ev-pv${banner.image ? ' has-image' : ''}`} style={{ background: color }}>
                                {preview(banner.image, 'hm-cover')}
                                <span className="hm-ev-text">
                                    <span className="hm-mov-tag">{banner.tag}</span>
                                    <span className="hm-mov-title">{banner.title}</span>
                                </span>
                                {!banner.image && banner.icon && <MaterialIcon name={banner.icon} />}
                                <AdminFileButton size="sm" accept="image/*" className="hm-upload-btn" aria-label="이벤트 이미지 변경" leading={<IconUpload />} onFiles={(files) => handleUpload(files[0], 'event', banner.id)}>{banner.image ? '이미지 바꾸기' : '이미지 (선택)'}</AdminFileButton>
                            </div>
                            {banner.image && <AdminTextButton size="sm" tone="assistive" onClick={() => clearEventImage(banner.id)}>이미지 제거 · 배경색 사용</AdminTextButton>}
                        </div>
                        <div className="hm-fields">
                            <div className="hm-grid hm-grid-wide">
                                <AdminField label="배경색" aside="이미지가 없을 때">
                                    {(fid) => <span className="hm-color">
                                        <span className="hm-color-row">
                                            <AdminTextInput aria-label="배경색 고르기" type="color" className="hm-color-pick" value={color} onChange={(e) => handleEventChange(banner.id, 'backgroundColor', e.target.value)} />
                                            <AdminTextInput id={fid} className="hm-mono" value={banner.backgroundColor} onChange={(e) => handleEventChange(banner.id, 'backgroundColor', e.target.value)} />
                                        </span>
                                        <span className="hm-presets" role="group" aria-label="자주 쓰는 배경색">
                                            {EVENT_COLORS.map(c => (
                                                <AdminChip key={c} active={color.toLowerCase() === c.toLowerCase()} aria-label={`배경색 ${c}`} onClick={() => handleEventChange(banner.id, 'backgroundColor', c)}
                                                    leading={<span className="hm-preset-dot" style={{ background: c }} />}>{c}</AdminChip>
                                            ))}
                                        </span>
                                    </span>}
                                </AdminField>
                                <AdminField label="노출 위치">
                                    <AdminSegmented label="노출 위치" value={place.value} onChange={(value) => handleEventChange(banner.id, 'location', value)}
                                        items={EVENT_PLACES.map(p => ({ value: p.value, label: p.label }))} />
                                </AdminField>
                                <AdminField label="태그">{(fid) => <AdminTextInput id={fid} value={banner.tag} placeholder="예: NEW" onChange={(e) => handleEventChange(banner.id, 'tag', e.target.value)} />}</AdminField>
                                <AdminField label="링크">
                                    {(fid) => <span className="hm-link-row">
                                        <AdminSelect aria-label="링크 빠른 선택" className="hm-select" value={PREDEFINED_LINKS.some(l => l.value === banner.link) ? banner.link : ''}
                                            onChange={(value) => { if (value) handleEventChange(banner.id, 'link', value); }}
                                            options={PREDEFINED_LINKS.map(l => ({ value: l.value, label: l.label }))} />
                                        <AdminTextInput id={fid} aria-label="링크 주소" value={banner.link} onChange={(e) => handleEventChange(banner.id, 'link', e.target.value)} placeholder="https:// 또는 #" />
                                    </span>}
                                </AdminField>
                            </div>
                            <AdminField label="제목" aside="줄바꿈은 Enter">{(fid) => <AdminTextArea id={fid} minRows={2} value={banner.title} placeholder="예: 겨울 은하수 얼리버드" onChange={(e) => handleEventChange(banner.id, 'title', e.target.value)} />}</AdminField>
                        </div>
                    </div>
                )}
            </section>
        );
    };

    /* ── 왼쪽 목록 줄 ── */
    const thumbImg = (url: string | undefined) => url ? <img src={url} alt="" loading="lazy" /> : null;
    const items: ListItem[] = sec === 'banner' ? banners.map((b, i) => ({
        key: b.id, title: `#${i + 1} ${firstLine(b.title) || '제목 없음'}`,
        meta: `${b.link ? '링크 있음' : '링크 없음'} · ${b.pcImage ? 'PC 이미지 있음' : 'PC 이미지 없음'}`,
        thumb: thumbImg(b.image) || '사진 없음',
        move: { label: '메인 배너', first: i === 0, last: i === banners.length - 1, up: () => moveBanner(i, -1), down: () => moveBanner(i, 1) },
    }))
        : sec === 'theme' ? [
            ...extras.themeRows.map((row, i) => ({
                key: `row-${i}`, title: `테마 줄 ${i + 1} · ${firstLine(row.title) || '제목 없음'}`,
                meta: `${rowPosition(i)} · ${slotStatus(slotCategories, slotProducts, row.categoryId, rowFallback(i), row.productIds).name}`,
                thumb: thumbImg(row.image) || '사진 없음',
                move: { label: '테마 줄', first: i === 0, last: i === extras.themeRows.length - 1, up: () => moveRow(i, -1), down: () => moveRow(i, 1) },
            })),
            { key: 'pick', title: `#${extras.themeRows.length + 1} 이달의 추천 PICK 탭`, meta: `‘전체’ 다음 탭 ${extras.pickTabs.length}개`, thumb: 'PICK' },
        ]
        : sec === 'benefit' ? extras.bands.map((b, i) => {
            const bad = bandLinkBad(b.link);
            return {
                key: b.id, title: `#${i + 1} ${firstLine(b.title) || '제목 없음'}`, meta: bad ? '링크 확인 필요' : b.link.trim() ? '링크 있음' : '링크 없음', strong: bad,
                thumb: <BandColorBlock bg={b.bg} />,
                move: { label: '혜택 배너', first: i === 0, last: i === extras.bands.length - 1, up: () => moveBand(i, -1), down: () => moveBand(i, 1) },
            };
        })
        : extras.videos.map((v, i) => {
            const st = videoStatus(v);
            return {
                key: v.id, title: `#${i + 1} ${v.title.trim() || '제목 없음'}`, meta: st.text, strong: st.bad,
                thumb: v.url.trim() || v.image ? thumbImg(videoThumb(v, i)) : '준비 중',
                move: { label: '영상', first: i === 0, last: i === extras.videos.length - 1, up: () => moveVideo(i, -1), down: () => moveVideo(i, 1) },
            };
        });
    const at = Math.min(picked[sec], Math.max(0, items.length - 1));
    const secInfo = SECS.find(x => x.key === sec)!;
    const counts: Record<Sec, number> = { banner: banners.length, theme: extras.themeRows.length + 1, benefit: extras.bands.length, video: extras.videos.length };
    const isPick = sec === 'theme' && at >= extras.themeRows.length;
    const add = sec === 'banner' ? { label: '배너 추가', run: addBanner }
        : sec === 'theme' && extras.themeRows.length < THEME_MAX ? { label: '테마 줄 추가', run: addRow }
        : sec === 'benefit' && extras.bands.length < BAND_MAX ? { label: '혜택 배너 추가', run: addBand }
        : sec === 'video' && extras.videos.length < VIDEO_MAX ? { label: '영상 추가', run: addVideo } : null;
    const current = sec === 'banner' ? banners[at] : sec === 'benefit' ? extras.bands[at] : sec === 'video' ? extras.videos[at] : undefined;
    const remove = sec === 'theme' ? (isPick ? null : () => void deleteRow(at)) : !current ? null : sec === 'banner' ? () => void deleteBanner(current.id) : sec === 'benefit' ? () => void deleteBand(current.id) : () => void deleteVideo(current.id);
    const edTitle = isPick ? '이달의 추천 PICK 탭' : sec === 'theme' ? firstLine(extras.themeRows[at]?.title) : firstLine((current as { title?: string } | undefined)?.title);
    const edKicker = `${secInfo.label} · ${isPick ? '탭 설정' : sec === 'theme' ? `테마 줄 ${at + 1}` : `#${at + 1}`}`;
    const emptyText = sec === 'banner' ? { title: '배너가 없어요', desc: '‘배너 추가’로 홈 맨 위 슬라이드를 만들어요.' }
        : sec === 'benefit' ? { title: '혜택 배너가 없어요', desc: '지금은 홈에 혜택 띠가 보이지 않아요.' }
        : { title: '영상이 없어요', desc: '지금은 홈에 영상 구역이 보이지 않아요.' };

    return (
        <AdminLayout activePage="banners" title="홈 화면 관리" headingInBody>
            <div className="hmx">
                <div className="hmx-head">
                    <div className="hmx-head-row">
                        <div className="hmx-head-text"><h1>홈 화면 관리</h1><p>고친 내용은 ‘변경사항 저장’을 눌러야 홈에 공개돼요.</p></div>
                        <div className="hmx-head-acts">
                            <span className={`hmx-status ${statusTone}`} role="status" aria-live="polite"><span className="hmx-dot" />{statusText}</span>
                            {hasUnsavedChanges && <AdminButton variant="secondary" className="hmx-revert" disabled={locked} onClick={revertAll}>되돌리기</AdminButton>}
                            <AdminButton variant="primary" className="hmx-save" loading={busy === 'save'} disabled={!canSave} onClick={saveAll}>{busy === 'save' ? '저장 중…' : '변경사항 저장'}</AdminButton>
                        </div>
                    </div>
                    <div className="hmx-tabs" role="tablist" aria-label="홈 구역">
                        {SECS.map((t, i) => (
                            <button key={t.key} type="button" role="tab" data-sec={t.key} aria-selected={sec === t.key} className="adm-hmx-tab" onClick={() => setSec(t.key)}>
                                <span className="hmx-tab-no">{i + 1}</span>{t.label}<span className="hmx-tab-count">{counts[t.key]}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {notice && <AdminMessage tone="negative" role="alert" className="hm-alert">{notice}</AdminMessage>}
                {loadError && <AdminMessage tone="negative" role="alert" className="hm-alert"
                    actions={<AdminButton size="sm" variant="secondary" onClick={() => setLoadAttempt(value => value + 1)}>다시 불러오기</AdminButton>}>{loadError}</AdminMessage>}

                <fieldset className="hmx-body" disabled={locked} inert={locked}>
                    <div className="hmx-grid">
                        <section className="hmx-list" aria-label="항목 목록">
                            <div className="hmx-list-head"><h2>{secInfo.label}</h2><p>{secInfo.desc}</p></div>
                            <ul>
                                {items.map((item, i) => (
                                    <li key={item.key} className={i === at ? 'is-on' : undefined}>
                                        <button type="button" className="adm-hmx-item" data-item={`${sec}-${i}`} aria-pressed={i === at} onClick={() => pick(sec, i)}>
                                            <span className="hmx-thumb">{item.thumb}</span>
                                            <span className="hmx-item-text"><b>{item.title}</b><span className={item.strong ? 'is-strong' : undefined}>{item.meta}</span></span>
                                        </button>
                                        {item.move && <span className="hmx-move">
                                            <AdminIconButton size="sm" className="hmx-move-btn" label={`${item.move.label} 위로`} disabled={item.move.first} onClick={item.move.up}><IconArrowUp /></AdminIconButton>
                                            <AdminIconButton size="sm" className="hmx-move-btn" label={`${item.move.label} 아래로`} disabled={item.move.last} onClick={item.move.down}><IconArrowDown /></AdminIconButton>
                                        </span>}
                                    </li>
                                ))}
                            </ul>
                            {add && <button type="button" className="adm-hmx-add" onClick={add.run}><IconPlus />{add.label}</button>}
                        </section>

                        <section className="hmx-edit" aria-label="편집">
                            {sec !== 'theme' && !current ? (
                                <AdminEmpty icon={<IconImage />} title={emptyText.title} description={emptyText.desc}
                                    action={add ? <AdminButton size="sm" variant="secondary" leading={<IconPlus />} onClick={add.run}>{add.label}</AdminButton> : undefined} />
                            ) : (
                                <>
                                    <div className="hmx-edit-head">
                                        <div><span>{edKicker}</span><h2>{edTitle || '제목 없음'}</h2></div>
                                        {remove && <AdminButton variant="secondary" size="sm" className="hmx-del" leading={<IconTrash />} onClick={remove}>삭제</AdminButton>}
                                    </div>
                                    {sec === 'banner' && banners[at] && renderBanner(banners[at])}
                                    {sec === 'theme' && (
                                        <HomeThemeSlotsEditor categories={slotCategories} products={slotProducts} rows={extras.themeRows} tabs={extras.pickTabs} selected={at}
                                            onRow={changeRow} onRowIds={changeRowIds} onTab={changeTab} onTabIds={changeTabIds} onAddTab={addTab} onRemoveTab={(i) => void deleteTab(i)} onMoveTab={moveTab} onRowImage={(file, index) => handleUpload(file, 'row', String(index))} />
                                    )}
                                    {sec === 'benefit' && extras.bands[at] && (
                                        <HomeBandsEditor band={extras.bands[at]} index={at} onChange={changeBand} onUpload={(file, id, field) => handleUpload(file, field === 'image' ? 'band' : 'band2', id)} />
                                    )}
                                    {sec === 'video' && extras.videos[at] && (
                                        <HomeVideosEditor video={extras.videos[at]} index={at} onChange={changeVideo} onUpload={(file, id) => handleUpload(file, 'video', id)} />
                                    )}
                                </>
                            )}
                        </section>
                    </div>

                    {/* ============ 예전 홈 구역(새 홈에 보이지 않음) ============ */}
                    <div className="hm-legacy">
                        <AdminPickCard className="hm-pc-toggle" expanded={legacyOpen} onClick={() => setLegacyOpen(open => !open)}>
                            <b>지금 홈에 보이지 않는 구역</b>
                            <AdminBadge>바로가기 아이콘 · 이벤트 배너 · 여행지 테마 배너</AdminBadge>
                            <span className="hm-pc-hint">새 홈 디자인에서는 쓰지 않아요. 저장된 내용은 그대로 남아 있어요.</span>
                            <span className={`hm-chev${legacyOpen ? ' is-open' : ''}`}><IconChevronDown /></span>
                        </AdminPickCard>
                    </div>
                    {legacyOpen && <div className="hm-page hmx-legacy">
                    {/* ============ Quick Icons ============ */}
                    {sectionHead('hm-icon', '바로가기 아이콘', links.length, '홈 화면 숏컷 줄이에요. 이미지나 아이콘과 이름, 링크로 구성해요.', { label: '아이콘 추가', onClick: () => addLink() })}
                    {links.length > 0 ? (
                        <div className="hm-icon-grid">{links.map(renderLink)}</div>
                    ) : (
                        <AdminEmpty icon={<IconApps />} title="등록된 아이콘이 없어요"
                            description={linkSuggestions.length > 0 ? '자주 쓰는 바로가기를 눌러 추가하세요.' : undefined}
                            action={linkSuggestions.length > 0 ? <span className="hm-suggest">{linkSuggestions.map(sg => <AdminChip key={sg.id} leading={<IconPlus />} onClick={() => addLink(sg)}>{sg.label}</AdminChip>)}</span> : undefined} />
                    )}

                    {/* ============ Event Banners ============ */}
                    {sectionHead('hm-event', '이벤트 배너', eventBanners.length, '가로로 넘겨 보는 이벤트 배너예요. 노출 위치를 고를 수 있어요.', { label: '이벤트 추가', onClick: addEventBanner })}
                    {eventBanners.length > 1 && (
                        <div className="hm-toggle-all"><AdminTextButton size="sm" tone="assistive" onClick={() => setAllOpen(eventBanners.map(e => e.id), !anyEventOpen)}>{anyEventOpen ? '모두 접기' : '모두 펼치기'}</AdminTextButton></div>
                    )}
                    {eventBanners.map(renderEvent)}
                    {eventBanners.length === 0 && <AdminEmpty icon={<IconMegaphone />} title="이벤트 배너가 없어요" action={<AdminButton size="sm" variant="secondary" leading={<IconPlus />} onClick={addEventBanner}>이벤트 추가</AdminButton>} />}

                    {/* ============ Category Tabs ============ */}
                    {sectionHead('hm-theme', '여행지 테마 배너', categoryTabs.length, '홈 화면 여행지 탭마다 보이는 대표 이미지와 문구예요.')}
                    {categoryTabs.length > 0 ? (
                        <div className="hm-theme-grid">
                            {categoryTabs.map((tab) => (
                                <div className="hm-theme-card" key={tab.id}>
                                    <div className="hm-theme-img">
                                        {preview(tab.bannerImage, 'hm-cover')}
                                        <span className="hm-theme-name">{tab.name}</span>
                                        <AdminFileButton size="sm" accept="image/*" className="hm-upload-btn" aria-label={`${tab.name} 테마 이미지 변경`} leading={<IconUpload />} onFiles={(files) => handleUpload(files[0], 'category', tab.id)}>이미지 바꾸기</AdminFileButton>
                                    </div>
                                    <div className="hm-theme-fields">
                                        <AdminField label="제목">{(fid) => <AdminTextInput id={fid} value={tab.title} onChange={(e) => handleCategoryChange(tab.id, 'title', e.target.value)} />}</AdminField>
                                        <AdminField label="부제목" aside="줄바꿈은 Enter">{(fid) => <AdminTextArea id={fid} minRows={2} value={tab.subtitle} onChange={(e) => handleCategoryChange(tab.id, 'subtitle', e.target.value)} />}</AdminField>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : <AdminEmpty icon={<IconImage />} title="등록된 테마 배너가 없어요" />}
                    </div>}
                </fieldset>
            </div>
        </AdminLayout>
    );
};
