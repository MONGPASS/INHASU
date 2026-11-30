import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useBlocker } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { adminProductFromApi, productEditorTerms, adminProductNavigationDecision, updateAdminProductEditorForm, readAdminProductDraft, writeAdminProductDraft, removeAdminProductDraft, finishAdminProductSave, runAdminProductSaveOnce, productDraftFingerprint, type AdminProductDraft, type AdminProductDraftScope, type AdminProductNavigationDecision, type DraftResult } from '../utils/adminProductDraft';
import { AdminLayout } from '../components/admin/AdminLayout';
import { DashboardIcon } from '../components/admin/dashboard/DashboardIcon';
import './AdminProductList.css';
import './AdminProductEditor.css';
import './AdminProductDesign.css';
import { Icon } from '../components/admin/console/Icon';
import { DesignTemplateBlockEditor } from '../components/admin/DesignTemplateBlockEditor';
import { designTemplates } from '../components/product/designTemplates/registry';
import { api } from '../lib/api';
import { uploadImage as uploadProductImage } from '../utils/upload';
import { optimizeImage } from '../utils/imageOptimizer';
import { getOptimizedImageUrl } from '../utils/cloudflareImage';
import type { TourProduct, PackageType, TourPricingOption, AccommodationOption, VehicleOption, DetailSlide, DetailContentBlock, DividerContent, TimelineContent, DayInfoContent, DesignBlockContent } from '../types/product';
import type { Category } from '../types/category';
import type { Hotel } from '../types/hotel';
import type { TouristSpot } from '../types/touristSpot';
import { HotelPickerModal } from '../components/admin/HotelPickerModal';
import { TouristSpotPickerModal } from '../components/admin/TouristSpotPickerModal';
import { lodgingTimelineSnapshot, productLodgingSnapshot } from '../utils/lodgingItinerarySnapshot';
import { travelSpotSnapshot } from '../utils/travelSpotSnapshot';
import { ItineraryImportModal } from '../components/admin/ItineraryImportModal';
import { CourseImportModal, type CourseImportExtra } from '../components/admin/CourseImportModal';
import { mergeCourseSpots } from '../components/admin/courseImport';
import { cloneItineraryBlocks, renumberDayLabels, type ItinerarySource } from '../components/admin/itineraryImport';
import { stripDayLabelReading } from '../utils/dayLabel';
import { ProductSpotsPanel, ProductSpotsAside } from '../components/admin/productEditor/ProductSpotsPanel';
import { ProductTermsChecklist } from '../components/admin/ProductTermsChecklist';
import { ProductNoticeEditor } from '../components/admin/ProductNoticeEditor';
import { ProductFaqEditor } from '../components/admin/ProductFaqEditor';
import { ProductEditorAside } from '../components/admin/productEditor/ProductEditorAside';
import { ProductTypeMark } from '../components/admin/productEditor/ProductTypeMark';
import { bookableAccommodationOptions, normalizeAccommodationOptions } from '../utils/productAccommodationOptions';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import { adminConfirmLeave } from '../components/admin/ui/adminLeaveConfirm';
import {
    AdminButton, AdminIconButton, AdminTextButton, AdminCheckbox, AdminCard, AdminPickCard, IconChevronRight, IconImage, IconImages, IconInfo, AdminTextInput, AdminTextArea, AdminSelect, AdminSwitch, AdminSearch, AdminTable, AdminThead, AdminTbody, AdminTr, AdminTh, AdminTd, AdminPagination, AdminChip, AdminChipGroup, AdminSegmented, AdminTabs, IconCheck, IconChevronDown, IconChevronLeft, IconChevronUp, IconClose, IconLocation, IconPencil, IconPlus, IconTrash, AdminRadio, AdminSlider,
} from '../components/admin/ui';



type ProductSortKey = 'order' | 'recent' | 'name' | 'price' | 'views';
// 디자인의 네 가지 정렬 + 홈 노출 순서를 정하는 ‘노출 순서’(이 정렬에서만 끌어서 순서를 바꾼다)
const PRODUCT_SORTS: Array<{ value: ProductSortKey; label: string }> = [
    { value: 'recent', label: '최근 등록순' },
    { value: 'name', label: '이름순' },
    { value: 'price', label: '가격 낮은순' },
    { value: 'views', label: '조회 많은순' },
    { value: 'order', label: '노출 순서 (끌어서 변경)' },
];
/** 디자인 ‘상품 목록’의 추천(별)·인기(불꽃) 표시 — 켜지면 채움 */
const FlagStar = ({ on }: { on: boolean }) => <svg width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" /></svg>;
const FlagFlame = ({ on }: { on: boolean }) => <svg width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.6-8.3.9 1.6 1.6 2.6 2.9 3.1.2-2.4 1.4-4.6 3-6.1.4 3.4 4.5 5.6 4.5 11.1C19.5 18.4 16.4 21 12 21z" /></svg>;
const productTime = (p: TourProduct) => Date.parse(String(p.createdAt || '')) || 0;
function sortProducts(list: TourProduct[], key: ProductSortKey): TourProduct[] {
    if (key === 'order') return list;
    const out = [...list];
    if (key === 'recent') out.sort((a, b) => productTime(b) - productTime(a));
    if (key === 'name') out.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    if (key === 'price') out.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    if (key === 'views') out.sort((a, b) => (Number(b.viewCount) || 0) - (Number(a.viewCount) || 0));
    return out;
}
const nextProductStatus = (status: TourProduct['status']): TourProduct['status'] =>
    status === 'inactive' ? 'active' : status === 'active' ? 'soldout' : 'inactive';

export const AdminProductManage: React.FC = () => {
    const { user, loading: userLoading } = useUser();
    const [searchParams, setSearchParams] = useSearchParams();
    const openProductId = searchParams.get('open');
    const handledOpenProduct = useRef<string | null>(null);
    const editorOpenRequest = useRef(0);
    const [productsLoaded, setProductsLoaded] = useState(false);
    const [productOpenNotice, setProductOpenNotice] = useState('');
    const [products, setProducts] = useState<TourProduct[]>([]);
    // 목록 상태: 불러오는 중 / 준비됨 / 불러오기 실패 (빈 목록 자리에 안내한다)
    const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<TourProduct | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    // 상품 편집창의 디자인 블록 ‘집중 편집’ — 켜지면 관리자 제목·머리 버튼을 숨긴다
    const [designFocus, setDesignFocus] = useState(false);


    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [featuredFilter, setFeaturedFilter] = useState<string>('all');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    // 정렬(디자인 ‘상품 목록’) — 목록 순서일 때만 끌어서 순서를 바꾼다. 고른 상품은 일괄 변경 줄에 쓴다
    const [sortKey, setSortKey] = useState<ProductSortKey>('recent');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [bulkBusy, setBulkBusy] = useState(false);

    // Load from API
    const fetchProducts = async () => {
        try {
            const data = await api.products.list();
            if (Array.isArray(data)) {
                const mappedProducts = data.map(adminProductFromApi);
                setProducts(mappedProducts);
                setListState('ready');
                return mappedProducts;
            }
            setListState('error');
            return null;
        } catch (error) {
            console.error('Error fetching products:', error);
            setListState('error');
            return null;
        } finally {
            setProductsLoaded(true);
        }
    };

    const fetchCategories = async () => {
        try {
            const data = await api.categories.list('product');
            if (Array.isArray(data)) {
                setCategories(data.map((c: any) => ({
                    id: c.id,
                    icon: c.icon,
                    name: c.name,
                    description: c.description,
                    isActive: c.is_active ?? true,
                    order: c.sort_order ?? 0,
                    type: c.type || 'product'
                })));
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    useEffect(() => {
        if (!openProductId) {
            const wasDeepLinked = handledOpenProduct.current !== null;
            handledOpenProduct.current = null;
            if (wasDeepLinked) { setIsModalOpen(false); setSelectedProduct(null); }
            return;
        }
        if (!productsLoaded || handledOpenProduct.current === openProductId) return;
        handledOpenProduct.current = openProductId;
        const request = ++editorOpenRequest.current;
        const requestedId = openProductId;
        let active = true;
        void (async () => {
            // Search can navigate within this same mounted page; refresh the server version too.
            const latest = await fetchProducts();
            if (!active || request !== editorOpenRequest.current) return;
            const target = latest?.find(item => item.id === requestedId);
            if (!target) {
                setProductOpenNotice(latest ? '검색한 상품이 없거나 삭제되었습니다. 상품 목록에서 다시 확인해 주세요.' : '상품 정보를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.');
                return;
            }
            setProductOpenNotice('');
            setSelectedProduct(target);
            setIsModalOpen(true);
        })();
        return () => { active = false; };
    }, [openProductId, productsLoaded]);

    const closeProductEditor = () => {
        editorOpenRequest.current += 1;
        setIsModalOpen(false);
        setSelectedProduct(null);
        if (openProductId) {
            const next = new URLSearchParams(searchParams);
            next.delete('open');
            setSearchParams(next, { replace: true });
        }
    };

    const editProduct = async (product: TourProduct) => {
        const request = ++editorOpenRequest.current;
        const latest = await fetchProducts();
        if (request !== editorOpenRequest.current) return;
        const target = latest?.find(item => item.id === product.id);
        if (!latest || !target) {
            setProductOpenNotice(latest ? '이 상품이 삭제되었습니다. 목록을 다시 확인해 주세요.' : '상품의 최신 정보를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.');
            return;
        }
        setProductOpenNotice('');
        setSelectedProduct(target);
        setIsModalOpen(true);
    };

    // Save via API (Upsert)
    const saveProducts = async (updatedProducts: TourProduct[], productToSave?: TourProduct): Promise<boolean> => {
        if (!productToSave) return false;
        try {
            console.log('Sending payload to API:', productToSave);
            const dbPayload = {
                id: productToSave.id,
                name: productToSave.name,
                price: productToSave.price,
                original_price: productToSave.originalPrice,
                duration: productToSave.duration,
                category: productToSave.category,
                main_images: productToSave.mainImages,
                is_popular: productToSave.isPopular,
                tags: productToSave.tags,
                description: productToSave.description,
                gallery_images: productToSave.galleryImages,
                detail_images: productToSave.detailImages,
                itinerary_images: productToSave.itineraryImages,
                detail_slides: productToSave.detailSlides,
                detail_blocks: productToSave.detailBlocks,
                itinerary_blocks: productToSave.itineraryBlocks,
                status: productToSave.status,
                is_featured: productToSave.isFeatured,
                package_type: productToSave.packageType ?? null,
                highlights: productToSave.highlights,
                representative_spots: productToSave.representativeSpots || [],
                included: productToSave.included,
                excluded: productToSave.excluded,
                faqs: productToSave.faqs,
                pricing_options: productToSave.pricingOptions,
                accommodation_options: productToSave.accommodationOptions,
                vehicle_options: productToSave.vehicleOptions,
            };

            // If ID matches an existing one in our list, it's an update. Otherwise, it's a create.
            const isEditing = products.some(p => p.id === productToSave.id);
            console.log('Is editing?', isEditing);

            try {
                if (isEditing) {
                    await api.products.update(productToSave.id, dbPayload);
                } else {
                    await api.products.create(dbPayload);
                }
            } catch (apiError: any) {
                console.error('API call failed:', apiError);
                throw apiError; // Throw up so the outer catch can alert it
            }

            console.log('Save successful, fetching latest products...');
            await fetchProducts();
            return true;
        } catch (error: any) {
            console.error('Failed to save product:', error);
            adminNotify('상품 저장 중 오류가 발생했습니다: ' + (error.message || JSON.stringify(error)));
            return false;
        }
    };

    // Filtered and sorted products
    const filteredProducts = useMemo(() => {
        const list = products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
            const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
            const matchesFeatured = featuredFilter === 'all' ||
                (featuredFilter === 'featured' && product.isFeatured) ||
                (featuredFilter === 'normal' && !product.isFeatured);

            return matchesSearch && matchesCategory && matchesStatus && matchesFeatured;
        });
        return sortProducts(list, sortKey);
    }, [products, searchQuery, categoryFilter, statusFilter, featuredFilter, sortKey]);

    // Pagination logic... (same)
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const paginatedProducts = filteredProducts.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Stats
    const stats = useMemo(() => ({
        total: products.length,
        active: products.filter(p => p.status === 'active').length,
        inactive: products.filter(p => p.status === 'inactive').length,
        soldout: products.filter(p => p.status === 'soldout').length,
        featured: products.filter(p => p.isFeatured).length
    }), [products]);

    // 상태 칸을 누르면 비활성 → 판매중 → 품절 → 비활성 순서로 바뀐다(디자인 ‘상품 목록’)
    const toggleStatus = async (id: string) => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        const newStatus = nextProductStatus(product.status);
        try {
            await api.products.update(id, { status: newStatus });
            setProducts(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
        } catch (e) { console.error(e); }
    };

    // Toggle featured
    const toggleFeatured = async (id: string) => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        const newVal = !product.isFeatured;
        try {
            await api.products.update(id, { is_featured: newVal });
            setProducts(prev => prev.map(p => p.id === id ? { ...p, isFeatured: newVal } : p));
        } catch (e) { console.error(e); }
    };

    // Toggle popular
    const togglePopular = async (id: string) => {
        const product = products.find(p => p.id === id);
        if (!product) return;
        const newVal = !product.isPopular;
        try {
            await api.products.update(id, { is_popular: newVal });
            setProducts(prev => prev.map(p => p.id === id ? { ...p, isPopular: newVal } : p));
        } catch (e) { console.error(e); }
    };

    // 일괄 변경 — 고른 상품마다 같은 저장(상태만)을 보내고, 실패한 상품은 알려 준다
    const bulkSetStatus = async (status: TourProduct['status']) => {
        if (!selectedIds.length || bulkBusy) return;
        setBulkBusy(true);
        const failed: string[] = [];
        for (const id of selectedIds) {
            try { await api.products.update(id, { status }); }
            catch (e) { console.error(e); failed.push(id); }
        }
        setProducts(prev => prev.map(p => selectedIds.includes(p.id) && !failed.includes(p.id) ? { ...p, status } : p));
        setSelectedIds(failed);
        setBulkBusy(false);
        if (failed.length) adminNotify(`${failed.length}개 상품의 상태를 바꾸지 못했습니다. 다시 시도해 주세요.`);
    };
    const bulkDelete = async () => {
        if (!selectedIds.length || bulkBusy) return;
        if (!await adminConfirm(`고른 상품 ${selectedIds.length}개를 삭제할까요? 되돌릴 수 없어요.`)) return;
        setBulkBusy(true);
        const failed: string[] = [];
        for (const id of selectedIds) {
            try { await api.products.delete(id); }
            catch (e) { console.error(e); failed.push(id); }
        }
        setProducts(prev => prev.filter(p => !selectedIds.includes(p.id) || failed.includes(p.id)));
        setSelectedIds(failed);
        setBulkBusy(false);
        if (failed.length) adminNotify(`${failed.length}개 상품을 삭제하지 못했습니다.`);
    };

    const deleteProduct = async (id: string) => {
        if (await adminConfirm('정말 이 상품을 삭제하시겠습니까?')) {
            try {
                await api.products.delete(id);
                setProducts(prev => prev.filter(p => p.id !== id));
                setSelectedIds(prev => prev.filter(x => x !== id));
            } catch (error: any) {
                adminNotify('삭제 실패: ' + error.message);
            }
        }
    };

    const duplicateProduct = async (product: TourProduct) => {
        if (await adminConfirm(`'${product.name}' 상품을 복제하시겠습니까?`)) {
            const duplicatedProduct: TourProduct = {
                ...product,
                id: `prod-${Date.now()}`,
                name: `${product.name} (복제본)`,
                status: 'inactive',
                isFeatured: false,
                isPopular: false,
                viewCount: 0,
                bookingCount: 0
            };
            
            await saveProducts([], duplicatedProduct);
        }
    };

    // Drag and Drop for Products List
    const [draggedProductIndex, setDraggedProductIndex] = useState<number | null>(null);

    const handleProductDragStart = (e: React.DragEvent, index: number) => {
        if (sortKey !== 'order') { e.preventDefault(); return; }
        setDraggedProductIndex(index);
        // Required for Firefox
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleProductDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        if (draggedProductIndex === null || draggedProductIndex === index) return;
        
        // When filtering or pagination is active, reordering might be tricky.
        // For simplicity, we'll only allow reordering if we are showing all items or searching.
        // And we'll apply it to the main `products` array.
        const draggedProduct = paginatedProducts[draggedProductIndex];
        const targetProduct = paginatedProducts[index];

        // Find their actual indices in the main `products` array
        const actualDragIndex = products.findIndex(p => p.id === draggedProduct.id);
        const actualTargetIndex = products.findIndex(p => p.id === targetProduct.id);

        if (actualDragIndex === -1 || actualTargetIndex === -1) return;

        const newProducts = [...products];
        // Remove from old position
        newProducts.splice(actualDragIndex, 1);
        // Insert at new position
        newProducts.splice(actualTargetIndex, 0, draggedProduct);
        
        setProducts(newProducts);
        setDraggedProductIndex(index);
    };

    const handleProductDragEnd = async () => {
        if (draggedProductIndex === null) return;
        setDraggedProductIndex(null);
        
        try {
            // Update the sort_order in the backend based on the current products array order
            const orderData = products.map((p, index) => ({
                id: p.id,
                sortOrder: index
            }));
            
            await api.products.reorder(orderData);
            // Optionally show a toast for successful save
        } catch (error) {
            console.error('Failed to save product order:', error);
            adminNotify('순서 저장에 실패했습니다.');
        }
    };

    const getStatusBadge = (status: string) => {
        const tones = {
            active: 'b-green',
            inactive: 'b-gray',
            soldout: 'b-red'
        };
        const labels = {
            active: '판매중',
            inactive: '비활성',
            soldout: '품절'
        };
        return (
            <span className={`badge ${tones[status as keyof typeof tones]}`}>
                {labels[status as keyof typeof labels]}
            </span>
        );
    };

    // 위 상태 탭 = 상태·추천 필터 (디자인 ‘상품 목록’ — 한 장의 카드에 5칸)
    const STAT_TABS: Array<{ key: string; label: string; value: number }> = [
        { key: 'total', label: '전체 상품', value: stats.total },
        { key: 'active', label: '판매중', value: stats.active },
        { key: 'inactive', label: '비활성', value: stats.inactive },
        { key: 'soldout', label: '품절', value: stats.soldout },
        { key: 'featured', label: '추천 상품', value: stats.featured },
    ];
    const activeCard = featuredFilter === 'featured' ? 'featured' : statusFilter !== 'all' ? statusFilter : featuredFilter === 'all' ? 'total' : '';
    const pickCard = (key: string) => {
        setStatusFilter(['active', 'inactive', 'soldout'].includes(key) ? key : 'all');
        setFeaturedFilter(key === 'featured' ? 'featured' : 'all');
        setCurrentPage(1);
        setSelectedIds([]);
    };
    const categoryChips = [{ value: 'all', label: '전체', count: products.length },
        ...categories.map(cat => ({ value: cat.name, label: cat.name, count: products.filter(p => p.category === cat.name).length }))];
    const statusLabels: Record<string, string> = { active: '판매중', inactive: '비활성', soldout: '품절' };
    const clearFilters = () => { setSearchQuery(''); setCategoryFilter('all'); setStatusFilter('all'); setFeaturedFilter('all'); setCurrentPage(1); };
    const pageIds = paginatedProducts.map(p => p.id);
    const allPageSelected = pageIds.length > 0 && pageIds.every(id => selectedIds.includes(id));
    const somePageSelected = !allPageSelected && pageIds.some(id => selectedIds.includes(id));
    const toggleSelect = (id: string, on: boolean) => setSelectedIds(prev => on ? [...new Set([...prev, id])] : prev.filter(x => x !== id));
    const toggleSelectPage = (on: boolean) => setSelectedIds(prev => on ? [...new Set([...prev, ...pageIds])] : prev.filter(x => !pageIds.includes(x)));

    return (
        <AdminLayout
            activePage="products"
            hideHeading={isModalOpen && designFocus}
            headingInBody={isModalOpen}
            title={isModalOpen ? (selectedProduct ? '상품 수정' : '상품 추가') : '상품 목록'}
            description={isModalOpen ? undefined : '판매 상태와 추천 노출을 한 화면에서 관리해요.'}
            actions={!isModalOpen && (
                <AdminButton
                    variant="primary"
                    leading={<IconPlus />}
                    onClick={() => {
                        setSelectedProduct(null);
                        setIsModalOpen(true);
                    }}
                >
                    상품 추가
                </AdminButton>
            )}
        >
            {productOpenNotice && <div className="adm-msg is-cautionary apl-notice" role="status">{productOpenNotice}</div>}
            <div className={`route-anim${isModalOpen ? ' apl-hidden' : ''}`}>
                <div className="pd-list">
                <div className="pd-kpis" role="tablist" aria-label="판매 상태">
                    {STAT_TABS.map(card => (
                        <button key={card.key} type="button" role="tab" className={`adm-apl-kpi pd-kpi${activeCard === card.key ? ' is-active' : ''}`} aria-selected={activeCard === card.key} onClick={() => pickCard(card.key)}>
                            <span className="pd-kpi-label">{card.label}</span><strong>{card.value}</strong>
                        </button>
                    ))}
                </div>

                <section className="pd-card" aria-label="상품 목록">
                    <div className="pd-toolbar">
                        <AdminSearch className="pd-search" aria-label="상품명 검색" placeholder="상품명 검색" value={searchQuery} onChange={(value) => { setSearchQuery(value); setCurrentPage(1); }} />
                        <AdminChipGroup
                            label="카테고리"
                            className="pd-chips"
                            items={categoryChips.map(chip => ({ value: chip.value, label: chip.label, count: chip.count }))}
                            value={categoryFilter}
                            onChange={(value) => { setCategoryFilter(value); setCurrentPage(1); }}
                        />
                        <AdminSelect className="pd-sort" aria-label="정렬" value={sortKey} options={PRODUCT_SORTS} onChange={(value) => { setSortKey(value as ProductSortKey); setCurrentPage(1); }} />
                    </div>
                    {selectedIds.length > 0 && (
                        <div className="pd-bulk" role="toolbar" aria-label="고른 상품 일괄 변경">
                            <strong>{selectedIds.length}개 선택</strong>
                            <span className="pd-bulk-rule" aria-hidden="true" />
                            <button type="button" className="adm-apl-bulk" disabled={bulkBusy} onClick={() => { void bulkSetStatus('active'); }}>판매중으로</button>
                            <button type="button" className="adm-apl-bulk" disabled={bulkBusy} onClick={() => { void bulkSetStatus('inactive'); }}>비활성으로</button>
                            <button type="button" className="adm-apl-bulk" disabled={bulkBusy} onClick={() => { void bulkDelete(); }}>삭제</button>
                            <button type="button" className="adm-apl-bulk is-plain" disabled={bulkBusy} onClick={() => setSelectedIds([])}>선택 해제</button>
                        </div>
                    )}
                    <AdminTable label="상품 목록" className="pd-table-wrap apl-table">
                        <AdminThead>
                            <AdminTr>
                                <AdminTh className="pd-check-cell"><AdminCheckbox aria-label="이 쪽 상품 모두 고르기" checked={allPageSelected} indeterminate={somePageSelected} onChange={toggleSelectPage} /></AdminTh>
                                <AdminTh>상품</AdminTh>
                                <AdminTh>카테고리</AdminTh>
                                <AdminTh>기간</AdminTh>
                                <AdminTh align="right">가격 (1인~)</AdminTh>
                                <AdminTh>상태</AdminTh>
                                <AdminTh align="center">추천 · 인기</AdminTh>
                                <AdminTh align="right">조회 · 예약</AdminTh>
                                <AdminTh align="right">관리</AdminTh>
                            </AdminTr>
                        </AdminThead>
                        <AdminTbody>
                            {paginatedProducts.map((product, index) => {
                                const price = typeof product.price === 'number' ? product.price : Number(product.price) || 0;
                                const bookings = Number(product.bookingCount) || 0;
                                return <AdminTr
                                    key={product.id}
                                    draggable={sortKey === 'order'}
                                    onDragStart={(e) => handleProductDragStart(e, index)}
                                    onDragOver={(e) => handleProductDragOver(e, index)}
                                    onDrop={handleProductDragEnd}
                                    onDragEnd={handleProductDragEnd}
                                    className={`apl-row${draggedProductIndex === index ? ' is-dragging' : ''}${selectedIds.includes(product.id) ? ' is-selected' : ''}`}
                                >
                                    <AdminTd className="pd-check-cell"><AdminCheckbox aria-label={`${product.name} 고르기`} checked={selectedIds.includes(product.id)} onChange={(on) => toggleSelect(product.id, on)} /></AdminTd>
                                    <AdminTd>
                                        <div className="pd-product">
                                            {sortKey === 'order' && <span className="pd-grip" title="끌어서 순서 변경"><DashboardIcon name="lc-grip-vertical" size={16} /></span>}
                                            <span className="pd-thumb">
                                                {product.mainImages?.[0]
                                                    ? <img src={getOptimizedImageUrl(product.mainImages[0], 'productThumbnail')} alt={product.name} />
                                                    : product.name.replace('은하수 ', '').slice(0, 1)}
                                            </span>
                                            <span className="pd-name">
                                                <b>{product.name}</b>
                                                <small>{product.id}</small>
                                            </span>
                                        </div>
                                    </AdminTd>
                                    <AdminTd className="pd-muted">{product.category}</AdminTd>
                                    <AdminTd className="pd-dur">{product.duration}</AdminTd>
                                    <AdminTd align="right">
                                        <span className="pd-price">{price ? `${price.toLocaleString('ko-KR')}원` : '미정'}</span>
                                    </AdminTd>
                                    <AdminTd>
                                        <button type="button" className="adm-apl-status pd-status" data-status={product.status} title="눌러서 상태 변경 (비활성 → 판매중 → 품절)" onClick={() => toggleStatus(product.id)}>
                                            {statusLabels[product.status] || product.status}
                                        </button>
                                    </AdminTd>
                                    <AdminTd align="center">
                                        <span className="pd-flags">
                                            <AdminIconButton size="sm" className={`pd-flag${product.isFeatured ? ' is-on' : ''}`} data-flag="featured" aria-pressed={!!product.isFeatured} label={`${product.name} 추천`} title="추천" onClick={() => toggleFeatured(product.id)}><FlagStar on={!!product.isFeatured} /></AdminIconButton>
                                            <AdminIconButton size="sm" className={`pd-flag${product.isPopular ? ' is-on' : ''}`} data-flag="popular" aria-pressed={!!product.isPopular} label={`${product.name} 인기`} title="인기" onClick={() => togglePopular(product.id)}><FlagFlame on={!!product.isPopular} /></AdminIconButton>
                                        </span>
                                    </AdminTd>
                                    <AdminTd align="right">
                                        <span className="pd-stats"><b>{(Number(product.viewCount) || 0).toLocaleString('ko-KR')}</b> · 예약 <b>{bookings}</b></span>
                                    </AdminTd>
                                    <AdminTd align="right">
                                        <span className="pd-actions">
                                            <a className="pd-preview" href={`/admin/products/${encodeURIComponent(product.id)}/preview`} target="_blank" rel="noopener noreferrer"
                                                aria-label={`${product.name} 미리보기 (새 탭)`} title="미리보기"><DashboardIcon name="lc-eye" size={16} /></a>
                                            <AdminIconButton size="sm" label={`${product.name} 수정`} title="수정" onClick={() => { void editProduct(product); }}><IconPencil /></AdminIconButton>
                                            <AdminIconButton size="sm" label={`${product.name} 복제`} title="복제" onClick={() => duplicateProduct(product)}><DashboardIcon name="lc-copy" size={16} /></AdminIconButton>
                                            <AdminIconButton size="sm" className="is-danger" label={`${product.name} 삭제`} title="삭제" onClick={() => deleteProduct(product.id)}><IconTrash /></AdminIconButton>
                                        </span>
                                    </AdminTd>
                                </AdminTr>;
                            })}
                        </AdminTbody>
                    </AdminTable>
                    {paginatedProducts.length === 0 && (
                        <div className="pd-empty">
                            <DashboardIcon name="lc-archive" size={28} />
                            {listState === 'loading' ? <p role="status">상품을 불러오는 중…</p>
                                : listState === 'error' && !products.length ? <><p role="alert">상품을 불러오지 못했습니다.</p><AdminTextButton onClick={() => { setListState('loading'); void fetchProducts(); }}>다시 시도</AdminTextButton></>
                                : <><p>{products.length ? '조건에 맞는 상품이 없어요.' : '등록된 상품이 없어요.'}</p>{products.length > 0 && <AdminTextButton onClick={clearFilters}>필터 지우기</AdminTextButton>}</>}
                        </div>
                    )}

                    {/* Pagination */}
                    {filteredProducts.length > 0 && (
                        <AdminPagination
                            className="apl-pagination"
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={setCurrentPage}
                            summary={`총 ${filteredProducts.length}개 상품 중 ${((currentPage - 1) * itemsPerPage) + 1}-${Math.min(currentPage * itemsPerPage, filteredProducts.length)}개 표시`}
                        />
                    )}
                </section>
                </div>
            </div>
            {/* Add/Edit Modal */}
            {isModalOpen && (
                <ProductModal
                    key={`${user?.id || 'unverified'}:${selectedProduct?.id || 'new'}`}
                    adminUserId={userLoading ? null : user?.id || null}
                    product={selectedProduct}
                    categories={categories}
                    onClose={closeProductEditor}
                    onLayoutModeChange={setDesignFocus}
                    onSave={async (product) => {
                        let success = false;
                        if (selectedProduct) {
                            // Edit existing
                            // We don't need full list update here, just pass the product to save
                            success = await saveProducts([], product);
                        } else {
                            // Add new
                            const newProduct = {
                                ...product,
                                id: `prod-${Date.now()}`, // Or let DB generate UUID if preferred, but existing logic uses text ID
                                createdAt: new Date().toISOString(),
                                updatedAt: new Date().toISOString(),
                                viewCount: 0,
                                bookingCount: 0
                            };
                            success = await saveProducts([], newProduct);
                        }

                        return success;
                    }}
                />
            )}
        </AdminLayout>
    );
};

// Product Modal Component
interface ProductModalProps {
    product: TourProduct | null;
    categories: Category[];
    onClose: () => void;
    onSave: (product: TourProduct) => Promise<boolean>;
    adminUserId?: string | null;
    /** 디자인 블록 ‘집중 편집’ 켜짐/꺼짐 — 바깥 레이아웃이 제목·오른쪽 열을 숨긴다 */
    onLayoutModeChange?: (designFocus: boolean) => void;
}

/** 상품 편집기 구역(탭) — 순서가 화면의 탭 순서다 */
/** 상세 페이지 블록 머리(디자인 ‘상품 수정 · 상세 정보’) — 종류 꼬리표·이름·설명 */
const DETAIL_BLOCK_TYPE: Record<string, string> = { image: 'IMAGE', slide: 'SLIDE', timeline: 'TIMELINE', dayInfo: 'DAY', divider: 'DIVIDER', design: 'DESIGN' };
const DETAIL_BLOCK_HINT: Record<string, string> = {
    design: '미리보기의 문구·사진을 눌러 그 자리에서 고쳐요. 비우면 원본으로 돌아가요.',
    image: '사진 한 장을 상세 페이지 폭에 맞춰 보여 줘요.',
    slide: '여러 장을 넘겨 보는 사진 묶음이에요.',
    timeline: '시간·제목·설명·사진으로 일정 한 칸을 만들어요.',
    dayInfo: '일차 머리(날짜·식사·숙소)예요.',
    divider: '블록 사이에 선이나 빈 공간을 둬요.',
};
function detailBlockName(block: DetailContentBlock): string {
    const c = block.content as unknown;
    if (block.type === 'design') return designTemplates.find((t) => t.id === (c as DesignBlockContent)?.templateId)?.name || '디자인 템플릿';
    if (block.type === 'dayInfo') { const d = c as DayInfoContent; return [d?.dayLabel, d?.title].filter(Boolean).join(' · ') || '일차'; }
    if (block.type === 'timeline') return (c as TimelineContent)?.title || '일정 타임라인';
    if (block.type === 'slide') return (c as DetailSlide)?.title || `슬라이드 ${((c as DetailSlide)?.images || []).length}장`;
    if (block.type === 'image') return c ? '이미지 1장' : '이미지 (아직 없음)';
    return (c as DividerContent)?.style === 'space' ? '여백' : '구분선';
}

const DURATION_PRESETS = [1, 2, 3, 4, 5, 6, 7].map((n) => `${n}박 ${n + 1}일`);
const PACKAGE_CHOICES: Array<{ value: PackageType; label: string; stays: string }> = [
    { value: 'full', label: '풀패키지', stays: '4성급 호텔 + 디럭스 게르' },
    { value: 'value', label: '실속형 패키지', stays: '3성급 호텔 + 스탠다드 게르' },
];

type EditorTab = 'basic' | 'details' | 'itinerary' | 'spots' | 'options' | 'includes' | 'notice' | 'faq';
const EDITOR_TABS: Array<{ value: EditorTab; label: string }> = [
    { value: 'basic', label: '기본 정보' },
    { value: 'details', label: '상세 정보' },
    { value: 'itinerary', label: '일정' },
    { value: 'options', label: '가격/옵션' },
    { value: 'spots', label: '대표 명소' },
    { value: 'includes', label: '포함/불포함' },
    // 상품 페이지 ‘유의 사항’ — 모든 상품 공통(사이트 공통값)으로 고친다(2026-11-27)
    { value: 'notice', label: '유의사항' },
    // 상품 페이지 ‘자주 묻는 질문’ — 이 상품 질문(상품과 함께 저장) + 모든 상품 공통 질문(따로 저장)
    { value: 'faq', label: 'FAQ' },
];

/** 예전 골격이 저장한 후리가나 붙은 라벨('1日目（いちにちめ）')에서 괄호를 뗀다 — 폼에 올릴 때 한 번 정리 */
const cleanDayLabels = (p: TourProduct): TourProduct => ({
    ...p,
    itineraryBlocks: (p.itineraryBlocks || []).map(b => {
        if (b.type !== 'dayInfo') return b;
        const c = b.content as DayInfoContent;
        const label = stripDayLabelReading(c.dayLabel);
        return label === c.dayLabel ? b : { ...b, content: { ...c, dayLabel: label } };
    }),
});

export const ProductModal: React.FC<ProductModalProps> = ({ product, categories, onClose, onSave, adminUserId = null, onLayoutModeChange }) => {
    // 디자인 블록 집중 편집: 오른쪽 요약 열을 숨기고 본문 폭을 넓힌다. 저장 바는 그대로 둔다.
    const [designFocus, setDesignFocus] = useState(false);
    const layoutModeCallback = useRef(onLayoutModeChange); layoutModeCallback.current = onLayoutModeChange;
    useEffect(() => { layoutModeCallback.current?.(designFocus); return () => { layoutModeCallback.current?.(false); }; }, [designFocus]);
    const [formData, setFormDataState] = useState<Partial<TourProduct>>(() =>
        product ? structuredClone({ ...cleanDayLabels(product), ...productEditorTerms(product) }) : {
            name: '',
            category: categories.length > 0 ? categories[0].name : '',
            duration: '',
            price: 0,
            originalPrice: 0,
            mainImages: [],
            galleryImages: [],
            detailImages: [],
            detailSlides: [],
            detailBlocks: [],
            itineraryBlocks: [],
            status: 'active',
            isFeatured: false,
            isPopular: false,
            tags: [],
            highlights: [],
            representativeSpots: [],
            ...productEditorTerms(),
            faqs: [],
            pricingOptions: [],
            accommodationOptions: [],
            vehicleOptions: []
        }
    );

    const formRef = useRef(formData);
    const [initialBaseline] = useState(() => structuredClone(formData));
    const baselineRef = useRef(initialBaseline);
    const mountedRef = useRef(true);
    const savedRef = useRef(false);
    const savingRef = useRef(false);
    const uploadsRef = useRef(0);
    const designUploadsRef = useRef(new Set<string>());
    const scopeRef = useRef<AdminProductDraftScope | null>(null);
    const draftReadyRef = useRef(false);
    const pendingDraftRef = useRef(false);
    const closingRef = useRef(false);
    const approvedExternalNavigation = useRef(false);
    const navigationDecisionRef = useRef<AdminProductNavigationDecision>({ blocked: false });
    const handledBlockedAttempt = useRef<string | null>(null);
    const lastStoredFingerprint = useRef('');
    const [saving, setSaving] = useState(false);
    const [uploadCount, setUploadCount] = useState(0);
    const [designUploading, setDesignUploading] = useState(false);
    const [draftReady, setDraftReady] = useState(false);
    const [pendingDraft, setPendingDraft] = useState<{ draft: AdminProductDraft; conflict: boolean } | null>(null);
    const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
    const [draftError, setDraftError] = useState('');
    const [saveNotice, setSaveNotice] = useState('');
    const fingerprint = useMemo(() => productDraftFingerprint(formData), [formData]);
    const dirty = fingerprint !== productDraftFingerprint(baselineRef.current);

    // Update the ref synchronously so a navigation in the same turn flushes the latest input.
    const setFormData = useCallback<React.Dispatch<React.SetStateAction<Partial<TourProduct>>>>(next => {
        const value = updateAdminProductEditorForm(formRef, { mounted: mountedRef.current, saving: savingRef.current, saved: savedRef.current }, next);
        if (value) setFormDataState(value);
    }, []);

    const flushDraft = useCallback((notify = true): DraftResult => {
        if (savedRef.current || pendingDraftRef.current || !draftReadyRef.current) return { ok: true };
        const scope = scopeRef.current;
        if (!scope) return { ok: false, error: '관리자 계정을 확인할 수 없어 초안을 보관하지 못했습니다.' };
        const current = productDraftFingerprint(formRef.current);
        if (current === productDraftFingerprint(baselineRef.current) || current === lastStoredFingerprint.current) return { ok: true };
        let result: DraftResult & { savedAt?: string };
        try { result = writeAdminProductDraft(window.localStorage, scope, baselineRef.current, formRef.current); }
        catch { result = { ok: false, error: '브라우저 저장소를 사용할 수 없어 초안을 보관하지 못했습니다.' }; }
        if (result.ok) {
            lastStoredFingerprint.current = current;
            if (notify && mountedRef.current) { setDraftSavedAt(result.savedAt || null); setDraftError(''); }
        } else if (notify && mountedRef.current) setDraftError(result.error);
        return result;
    }, []);

    useEffect(() => {
        if (!adminUserId || scopeRef.current) return;
        const scope = { userId: adminUserId, productId: product?.id || null };
        scopeRef.current = scope;
        let loaded: ReturnType<typeof readAdminProductDraft>;
        try { loaded = readAdminProductDraft(window.localStorage, scope, baselineRef.current); }
        catch { loaded = { kind: 'error', error: '브라우저 저장소를 사용할 수 없어 초안을 보관하지 못했습니다.' }; }
        if (loaded.kind === 'draft') {
            pendingDraftRef.current = true;
            setPendingDraft({ draft: loaded.draft, conflict: loaded.conflict });
            setDraftSavedAt(loaded.draft.savedAt);
        } else if (loaded.kind === 'error') setDraftError(loaded.error);
        draftReadyRef.current = true;
        setDraftReady(true);
    }, [adminUserId, product?.id]);

    useEffect(() => {
        if (!dirty || !draftReady || pendingDraft || saving) return;
        const timer = window.setTimeout(() => flushDraft(), 650);
        return () => window.clearTimeout(timer);
    }, [fingerprint, dirty, draftReady, pendingDraft, saving, flushDraft]);

    const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }) => {
        if (closingRef.current || savedRef.current) return false;
        const busy = savingRef.current || uploadsRef.current > 0 || designUploadsRef.current.size > 0;
        const decision = adminProductNavigationDecision(currentLocation, nextLocation, busy, flushDraft);
        navigationDecisionRef.current = decision;
        return decision.blocked;
    }, [flushDraft]));

    useEffect(() => {
        if (blocker.state === 'unblocked') { handledBlockedAttempt.current = null; return; }
        if (blocker.state !== 'blocked') return;
        const attempt = blocker.location.key + blocker.location.pathname + blocker.location.search;
        if (handledBlockedAttempt.current === attempt) return;
        handledBlockedAttempt.current = attempt;
        const decision = navigationDecisionRef.current;
        if (savingRef.current || uploadsRef.current > 0 || designUploadsRef.current.size > 0 || (decision.blocked && decision.reason === 'busy')) {
            setSaveNotice('저장 또는 사진 업로드가 끝난 뒤 다른 메뉴로 이동해 주세요.');
            blocker.reset();
            return;
        }
        if (decision.blocked && decision.reason === 'draft_storage_failure') {
            adminConfirmLeave(blocker, decision.error + '\n\n초안을 보관하지 못한 상태로 이동할까요?');
        } else blocker.proceed();
    }, [blocker]);

    useEffect(() => {
        mountedRef.current = true;
        const isBusy = () => savingRef.current || uploadsRef.current > 0 || designUploadsRef.current.size > 0;
        const beforeUnload = (event: BeforeUnloadEvent) => {
            const result = flushDraft(false);
            const alreadyApproved = approvedExternalNavigation.current;
            approvedExternalNavigation.current = false;
            if (isBusy() || (!result.ok && !alreadyApproved)) { event.preventDefault(); event.returnValue = ''; }
        };
        const pageHide = () => { flushDraft(false); };
        const beforeNavigate = (event: MouseEvent) => {
            if (event.defaultPrevented || !(event.target instanceof Element)) return;
            const anchor = event.target.closest<HTMLAnchorElement>('a[href]');
            if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download') || anchor.getAttribute('href')?.startsWith('#')) return;
            // Internal SPA navigation is handled by useBlocker; native same-origin exits by beforeunload.
            if (!['http:', 'https:'].includes(anchor.protocol) || anchor.origin === window.location.origin) return;
            if (isBusy()) {
                event.preventDefault(); event.stopPropagation();
                setSaveNotice('저장 또는 사진 업로드가 끝난 뒤 다른 메뉴로 이동해 주세요.');
                return;
            }
            const result = flushDraft();
            if (!result.ok && !window.confirm(result.error + '\n\n초안을 보관하지 못한 상태로 이동할까요?')) {
                event.preventDefault(); event.stopPropagation();
            } else approvedExternalNavigation.current = true;
        };
        window.addEventListener('beforeunload', beforeUnload);
        window.addEventListener('pagehide', pageHide);
        document.addEventListener('click', beforeNavigate, true);
        return () => {
            flushDraft(false);
            mountedRef.current = false;
            window.removeEventListener('beforeunload', beforeUnload);
            window.removeEventListener('pagehide', pageHide);
            document.removeEventListener('click', beforeNavigate, true);
        };
    }, [flushDraft]);

    const uploadImage = async (file: File, folder?: string) => {
        if (savingRef.current || savedRef.current) throw new Error('상품 저장 중에는 사진을 변경할 수 없습니다.');
        uploadsRef.current += 1;
        if (mountedRef.current) setUploadCount(uploadsRef.current);
        try { return await uploadProductImage(file, folder); }
        finally {
            uploadsRef.current -= 1;
            if (mountedRef.current) setUploadCount(uploadsRef.current);
        }
    };

    const reportDesignBusy = (id: string, busy: boolean) => {
        if (busy) designUploadsRef.current.add(id);
        else designUploadsRef.current.delete(id);
        if (mountedRef.current) setDesignUploading(designUploadsRef.current.size > 0);
    };

    const restoreDraft = () => {
        if (!pendingDraft || savingRef.current) return;
        const base = baselineRef.current;
        const restored = { ...structuredClone(base), ...structuredClone(pendingDraft.draft.form), id: base.id, createdAt: base.createdAt, updatedAt: base.updatedAt, viewCount: base.viewCount, bookingCount: base.bookingCount };
        restored.accommodationOptions = normalizeAccommodationOptions(restored.accommodationOptions ?? []);
        lastStoredFingerprint.current = productDraftFingerprint(restored);
        pendingDraftRef.current = false;
        setPendingDraft(null);
        setFormData(restored);
        setSaveNotice('보관된 초안을 복원했습니다. 상품 저장 버튼을 눌러야 공개 상품에 반영됩니다.');
    };

    const discardDraft = () => {
        if (!scopeRef.current || savingRef.current) return;
        let result: DraftResult;
        try { result = removeAdminProductDraft(window.localStorage, scopeRef.current); }
        catch { result = { ok: false, error: '브라우저 저장소에서 초안을 삭제하지 못했습니다.' }; }
        if (!result.ok) { setDraftError(result.error); return; }
        pendingDraftRef.current = false;
        setPendingDraft(null);
        setDraftSavedAt(null);
        setDraftError('');
        lastStoredFingerprint.current = '';
        setSaveNotice('보관된 초안을 버렸습니다. 현재 서버에 저장된 상품으로 시작합니다.');
    };

    const closeEditor = async () => {
        if (savingRef.current || uploadsRef.current > 0 || designUploadsRef.current.size > 0) {
            setSaveNotice('저장 또는 사진 업로드가 끝난 뒤 편집을 닫아 주세요.');
            return;
        }
        const result = flushDraft();
        if (!result.ok && !await adminConfirm(result.error + '\n\n초안을 보관하지 못한 상태로 편집을 닫을까요?')) return;
        closingRef.current = true;
        onClose();
    };

    const [currentTab, setCurrentTab] = useState<EditorTab>('basic');
    const [durationCustomOpen, setDurationCustomOpen] = useState(false);
    const [draggedImage, setDraggedImage] = useState<number | null>(null);

    // 페이지형 편집 화면 — 목록에서 진입할 때 스크롤을 맨 위로
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, []);

    // Drag and Drop state
    const [draggedDetailIndex, setDraggedDetailIndex] = useState<number | null>(null);

    // Handlers
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (savingRef.current || uploadsRef.current > 0 || designUploadsRef.current.size > 0 || !draftReadyRef.current || pendingDraftRef.current || savedRef.current) return;

        // Validate required fields
        if (!formData.name || !formData.name.trim()) {
            adminNotify('상품명을 입력해주세요.');
            return;
        }
        if (!formData.category) {
            adminNotify('카테고리를 선택해주세요.');
            return;
        }
        if (!formData.duration || !formData.duration.trim()) {
            adminNotify('기간을 입력해주세요.');
            return;
        }
        if (!formData.price || formData.price <= 0) {
            adminNotify('판매가를 입력해주세요.');
            return;
        }

        const stays = formRef.current.accommodationOptions ?? [];
        const unnamed = stays.findIndex(option => !option.name.trim() && (option.description.trim() || option.priceModifier || option.imageUrl));
        if (unnamed !== -1) {
            setCurrentTab('options');
            adminNotify(`숙소 옵션 ${unnamed + 1}의 이름을 입력해 주세요.`);
            requestAnimationFrame(() => document.getElementById(`pa-stay-name-${unnamed}`)?.focus());
            return;
        }
        await runAdminProductSaveOnce(savingRef, async () => {
            flushDraft();
            setSaving(true);
            setSaveNotice('상품을 저장하고 있습니다.');
            try {
                const success = await onSave({ ...formRef.current, inclusionsConfigured: true, accommodationOptions: bookableAccommodationOptions(stays) } as TourProduct);
                if (!success) {
                    flushDraft();
                    if (mountedRef.current) setSaveNotice('상품을 저장하지 못했습니다. 작성한 내용은 유지되며 다시 저장할 수 있습니다.');
                    return;
                }
                // Mark success before any close/unmount flush can recreate the deleted draft.
                savedRef.current = true;
                baselineRef.current = structuredClone(formRef.current);
                let cleared: DraftResult = { ok: true };
                try { if (scopeRef.current) cleared = finishAdminProductSave(window.localStorage, scopeRef.current, true); }
                catch { cleared = { ok: false, error: '상품은 저장됐지만 브라우저의 초안을 삭제하지 못했습니다.' }; }
                if (!cleared.ok) {
                    if (mountedRef.current) { setDraftError(cleared.error); setSaveNotice('상품 저장 완료. 이전 초안은 초안 버리기로 정리해 주세요.'); }
                } else if (mountedRef.current) onClose();
            } catch (error) {
                flushDraft();
                if (mountedRef.current) setSaveNotice('상품 저장에 실패했습니다. 작성한 내용은 유지됩니다. ' + (error instanceof Error ? error.message : '다시 시도해 주세요.'));
            } finally {
                if (mountedRef.current) setSaving(false);
            }
        });
    };

    const addHighlight = () => {
        setFormData({
            ...formData,
            highlights: [...(formData.highlights || []), { icon: 'star', title: '', description: '' }]
        });
    };

    const updateHighlight = (index: number, field: string, value: string) => {
        const updated = [...(formData.highlights || [])];
        updated[index] = { ...updated[index], [field]: value };
        setFormData({ ...formData, highlights: updated });
    };

    const removeHighlight = (index: number) => {
        setFormData({
            ...formData,
            highlights: formData.highlights?.filter((_, i) => i !== index)
        });
    };


    // Pricing Option Handlers
    const addPricingOption = () => {
        setFormData({
            ...formData,
            pricingOptions: [...(formData.pricingOptions || []), (() => { const last = (formData.pricingOptions || []).slice(-1)[0]; return last ? { ...last, people: (Number(last.people) || 1) + 1 } : { people: 2, pricePerPerson: 0, depositPerPerson: 0, localPaymentPerPerson: 0 }; })()]
        });
    };
    const updatePricingOption = (index: number, field: keyof TourPricingOption, value: number) => {
        const updated = [...(formData.pricingOptions || [])];
        updated[index] = { ...updated[index], [field]: value };
        setFormData({ ...formData, pricingOptions: updated });
    };
    // 1인 총가격·예약금을 고치면 현지 결제(잔금)를 총가격 − 예약금으로 맞춘다
    const updatePricingMoney = (index: number, field: 'pricePerPerson' | 'depositPerPerson', value: number) => {
        const updated = [...(formData.pricingOptions || [])];
        const next = { ...updated[index], [field]: value };
        next.localPaymentPerPerson = Math.max(0, (Number(next.pricePerPerson) || 0) - (Number(next.depositPerPerson) || 0));
        updated[index] = next;
        setFormData({ ...formData, pricingOptions: updated });
    };
    const [bulkDeposit, setBulkDeposit] = useState(50000);
    const [stayAddCount, setStayAddCount] = useState(1);
    const money = (n: number | undefined) => (Number(n) > 0 ? Number(n).toLocaleString('ko-KR') : '');
    const parseMoney = (v: string) => Number(v.replace(/[^\d]/g, '')) || 0;
    const applyBulkDeposit = () => {
        if (!bulkDeposit) return;
        setFormData({ ...formData, pricingOptions: (formData.pricingOptions || []).map((o) => ({ ...o, depositPerPerson: bulkDeposit, localPaymentPerPerson: Math.max(0, (Number(o.pricePerPerson) || 0) - bulkDeposit) })) });
    };
    const minTierPrice = Math.min(...(formData.pricingOptions || []).map((o) => Number(o.pricePerPerson) || Infinity));
    const removePricingOption = (index: number) => {
        setFormData({
            ...formData,
            pricingOptions: formData.pricingOptions?.filter((_, i) => i !== index)
        });
    };

    const stays = formData.accommodationOptions ?? [];
    const editStays = (edit: (options: AccommodationOption[]) => AccommodationOption[]) => {
        setFormData(current => ({ ...current, accommodationOptions: edit(current.accommodationOptions ?? []) }));
    };
    const addAccommodationOptions = (count: number) => {
        editStays(options => [...options, ...Array.from({ length: count }, (_, i) => ({
            id: `acc-${crypto.randomUUID()}`, name: '', description: '', priceModifier: 0, isDefault: !options.length && i === 0,
        }))]);
    };
    const updateAccommodationOption = (id: string, change: Partial<AccommodationOption>) => {
        editStays(options => options.map(option => option.id === id ? { ...option, ...change } : option));
    };
    const setDefaultAccommodation = (id: string) => {
        editStays(options => options.map(option => ({ ...option, isDefault: option.id === id })));
    };
    const removeAccommodationOption = (id: string) => {
        editStays(options => normalizeAccommodationOptions(options.filter(option => option.id !== id)));
    };

    // Vehicle Option Handlers
    const addVehicleOption = () => {
        setFormData({
            ...formData,
            vehicleOptions: [...(formData.vehicleOptions || []), {
                id: `veh-${Date.now()}`,
                name: '',
                description: '',
                priceModifier: 0,
                isDefault: (formData.vehicleOptions?.length || 0) === 0
            }]
        });
    };
    const updateVehicleOption = (index: number, field: keyof VehicleOption, value: any) => {
        const updated = [...(formData.vehicleOptions || [])];
        updated[index] = { ...updated[index], [field]: value };

        // Handle default selection logic
        if (field === 'isDefault' && value === true) {
            updated.forEach((opt, i) => {
                if (i !== index) opt.isDefault = false;
            });
        }

        setFormData({ ...formData, vehicleOptions: updated });
    };
    const removeVehicleOption = (index: number) => {
        setFormData({
            ...formData,
            vehicleOptions: formData.vehicleOptions?.filter((_, i) => i !== index)
        });
    };

    // Detail Block Handlers
    const addDetailBlock = (type: 'image' | 'slide' | 'divider' | 'timeline' | 'dayInfo' | 'design', dayLabel?: string, templateId?: string) => {
        let content: any = '';

        if (type === 'design') {
            content = {
                templateId: templateId || designTemplates[0]?.id || '',
                values: {}
            };
        } else if (type === 'slide') {
            content = {
                id: `slide-${Date.now()}`,
                type: 'day',
                dayLabel: '',
                title: '',
                description: '',
                images: []
            };
        } else if (type === 'divider') {
            content = {
                style: 'space',
                height: 40
            };
        } else if (type === 'timeline') {
            content = {
                id: `timeline-${Date.now()}`,
                time: '',
                title: '',
                description: '',
                images: []
            };
        } else if (type === 'dayInfo') {
            content = {
                id: `dayinfo-${Date.now()}`,
                dayLabel: dayLabel || '',
                dayDate: '',
                title: '',
                description: '',
                meals: { breakfast: '', lunch: '', dinner: '' },
                accommodation: ''
            };
        }

        const newBlock: DetailContentBlock = {
            id: `block-${Date.now()}-${Math.random()}`,
            type,
            content
        };
        setFormData({
            ...formData,
            detailBlocks: [...(formData.detailBlocks || []), newBlock]
        });
    };

    const removeDetailBlock = (index: number) => {
        setFormData({
            ...formData,
            detailBlocks: formData.detailBlocks?.filter((_, i) => i !== index)
        });
    };

    const moveDetailBlock = (fromIndex: number, toIndex: number) => {
        if (toIndex < 0 || toIndex >= (formData.detailBlocks?.length || 0)) return;
        const blocks = [...(formData.detailBlocks || [])];
        const [moved] = blocks.splice(fromIndex, 1);
        blocks.splice(toIndex, 0, moved);
        setFormData({ ...formData, detailBlocks: blocks });
    };

    const updateBlockContent = (index: number, content: any) => {
        const blocks = [...(formData.detailBlocks || [])];
        blocks[index] = { ...blocks[index], content };
        setFormData({ ...formData, detailBlocks: blocks });
    };

    const updateSlideInBlock = (blockIndex: number, field: string, value: any) => {
        const blocks = [...(formData.detailBlocks || [])];
        const block = blocks[blockIndex];
        if (block.type !== 'slide') return;
        const slide = block.content as DetailSlide;
        const updatedSlide = { ...slide, [field]: value };
        blocks[blockIndex] = { ...block, content: updatedSlide };
        setFormData({ ...formData, detailBlocks: blocks });
    };

    const handleBlockImageUpload = async (index: number, file: File) => {
        try {
            const url = await uploadImage(file, 'product-details'); // Upload to Storage
            updateBlockContent(index, url);
        } catch (error) {
            console.error('Block image upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const handleSlideBlockImages = async (blockIndex: number, files: FileList | null) => {
        if (!files) return;

        try {
            const uploadPromises = Array.from(files).map(file => uploadImage(file, 'product-slides'));
            const urls = await Promise.all(uploadPromises);

            const block = formData.detailBlocks?.[blockIndex];
            if (block && block.type === 'slide') {
                const currentSlide = block.content as DetailSlide;
                const updatedSlide = {
                    ...currentSlide,
                    images: [...currentSlide.images, ...urls]
                };
                /* Actually let's just manually update here for clarity */
                const blocks = [...(formData.detailBlocks || [])];
                blocks[blockIndex] = { ...block, content: updatedSlide };
                setFormData({ ...formData, detailBlocks: blocks });
            }
        } catch (error) {
            console.error('Slide images upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const removeSlideBlockImage = (blockIndex: number, imgIndex: number) => {
        const blocks = [...(formData.detailBlocks || [])];
        const block = blocks[blockIndex];
        if (block.type !== 'slide') return;
        const slide = block.content as DetailSlide;
        const newSlide = { ...slide, images: slide.images.filter((_, i) => i !== imgIndex) };
        blocks[blockIndex] = { ...block, content: newSlide };
        setFormData({ ...formData, detailBlocks: blocks });
    };


    // ─── Hotel picker — works for both dayInfo (숙소) and timeline (일정 항목) ─
    // Target type lets the picker know which block to update on selection.
    const [hotelPickerTarget, setHotelPickerTarget] = useState<
        { kind: 'dayInfoAccommodation' | 'timeline'; index: number } | null
    >(null);
    const handleHotelPick = (hotel: Hotel) => {
        if (!hotelPickerTarget) return;
        const { kind, index } = hotelPickerTarget;
        const block = formData.itineraryBlocks?.[index];
        if (!block) {
            setHotelPickerTarget(null);
            return;
        }

        if (kind === 'dayInfoAccommodation' && block.type === 'dayInfo') {
            // Snapshot the full hotel record so the user-facing page can render
            // photo grid + description even if the master row is later edited
            // or deleted.
            updateItineraryBlockContent(index, {
                ...(block.content as DayInfoContent),
                ...productLodgingSnapshot(hotel),
            });
        } else if (kind === 'timeline' && block.type === 'timeline') {
            // For a TIMELINE block: push hotel data into title + description + images.
            // This is the "hotel as a timeline event" flow (e.g., 호텔 체크인).
            const current = block.content as TimelineContent;
            updateItineraryBlockContent(index, {
                ...current,
                ...lodgingTimelineSnapshot(hotel, current),
            });
        }
        setHotelPickerTarget(null);
    };

    // ─── Tourist spot picker — only opens from TIMELINE blocks ─────────
    const [spotPickerForIndex, setSpotPickerForIndex] = useState<number | null>(null);

    // 「일정표 불러오기」 — 다른 상품의 일차들을 복제해 현재 상품에 넣는다 (일차 번호는 다시 매김)
    const [itineraryImportOpen, setItineraryImportOpen] = useState(false);
    const importItineraryFrom = async (src: ItinerarySource) => {
        const current = formData.itineraryBlocks || [];
        const currentImages = formData.itineraryImages || [];
        let replace = true;
        if (current.length > 0 || currentImages.length > 0) {
            replace = await adminConfirm(`「${src.name}」의 일정표를 불러옵니다.\n\n확인: 지금 일정표를 지우고 교체\n취소: 지금 일정표 뒤에 이어 붙이기`);
        }
        const cloned = cloneItineraryBlocks(src.blocks);
        setFormData({
            ...formData,
            itineraryBlocks: renumberDayLabels(replace ? cloned : [...current, ...cloned]),
            itineraryImages: replace ? [...src.images] : [...currentImages, ...src.images],
        });
        setItineraryImportOpen(false);
    };
    // 「코스에서 불러오기」 — 견적 관리의 코스로 일정표를 만든다 (사진·설명은 여행지 관리·등록 숙소에서 채움)
    const [courseImportOpen, setCourseImportOpen] = useState(false);
    const importCourseBlocks = async (blocks: DetailContentBlock[], courseName: string, extra: CourseImportExtra) => {
        const current = formData.itineraryBlocks || [];
        const currentImages = formData.itineraryImages || [];
        let replace = true;
        const hadSchedule = current.length > 0 || currentImages.length > 0;
        if (hadSchedule) {
            replace = await adminConfirm({
                title: '코스 불러오기',
                message: `「${courseName}」의 일정과 대표 명소를 기존 내용 뒤에 이어 붙이거나 교체할 수 있습니다.`,
                confirmLabel: '교체', cancelLabel: '이어 붙이기',
            });
        }
        // 요금: 고른 여행 타입의 인원별 가격으로 바꾼다 — 이미 입력한 가격이 있으면 먼저 묻는다
        const existing = (formData.pricingOptions || []).filter(option => option.pricePerPerson > 0);
        const usePricing = !!extra.pricing && (existing.length === 0
            || await adminConfirm(`가격/옵션에 입력된 인원별 가격 ${existing.length}개를 코스 요금으로 바꿀까요?\n\n확인: 코스 요금으로 교체\n취소: 지금 가격 유지`));
        setFormData(prev => ({
            ...prev,
            itineraryBlocks: renumberDayLabels(replace ? blocks : [...(prev.itineraryBlocks ?? []), ...blocks]),
            itineraryImages: replace ? [] : prev.itineraryImages,
            representativeSpots: mergeCourseSpots(prev.representativeSpots ?? [], extra.representativeSpots, hadSchedule && replace),
            ...(extra.packageType ? { packageType: extra.packageType } : {}),
            ...(usePricing && extra.pricing ? { pricingOptions: extra.pricing, price: Math.min(...extra.pricing.map(option => option.pricePerPerson)) } : {}),
        }));
        setCourseImportOpen(false);
    };
    const handleSpotPick = (spot: TouristSpot) => {
        if (spotPickerForIndex == null) return;
        const block = formData.itineraryBlocks?.[spotPickerForIndex];
        if (block && block.type === 'timeline') {
            const current = block.content as TimelineContent;
            updateItineraryBlockContent(spotPickerForIndex, {
                ...current,
                ...travelSpotSnapshot(spot),
            });
        }
        setSpotPickerForIndex(null);
    };

    // Backwards-compat helper for the existing dayInfo button.
    const setHotelPickerForIndex = (index: number | null) => {
        if (index == null) setHotelPickerTarget(null);
        else setHotelPickerTarget({ kind: 'dayInfoAccommodation', index });
    };

    // ─── Bulk image upload (drag&drop multi-file) ─────────────────────
    // Uploads all files in parallel and appends one image block per file.
    // Lets the admin drop 20 photos at once instead of clicking "이미지 추가"
    // → empty box → file picker for each one.
    const [itineraryBulkUploading, setItineraryBulkUploading] = useState(false);
    const [itineraryBulkProgress, setItineraryBulkProgress] = useState<{ done: number; total: number } | null>(null);
    // Day-based itinerary editor UI state: which day cards are collapsed / showing the advanced menu.
    const [collapsedDays, setCollapsedDays] = useState<Set<string>>(new Set());
    const [itineraryTipsOpen, setItineraryTipsOpen] = useState(false);
    const [dragEvent, setDragEvent] = useState<{ day: number; from: number; over: number } | null>(null);
    const [advancedDays, setAdvancedDays] = useState<Set<string>>(new Set());
    // 일정 항목은 한 줄로 접어 두고 고칠 항목만 펼친다. 시간·강조 배지·디자인 사진처럼 가끔 쓰는 칸은 따로 연다.
    const [openEvents, setOpenEvents] = useState<Set<string>>(new Set());
    const [moreEvents, setMoreEvents] = useState<Set<string>>(new Set());
    const [designDays, setDesignDays] = useState<Set<string>>(new Set());
    const toggleIn = (setter: React.Dispatch<React.SetStateAction<Set<string>>>) => (id: string) => {
        setter((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    };
    const toggleEventOpen = toggleIn(setOpenEvents);
    const toggleEventMore = toggleIn(setMoreEvents);
    const toggleDayDesign = toggleIn(setDesignDays);
    const bulkAddItineraryImages = async (files: File[]) => {
        if (files.length === 0) return;
        setItineraryBulkUploading(true);
        setItineraryBulkProgress({ done: 0, total: files.length });
        try {
            // Upload all files. Track progress as each resolves so admin sees
            // "5/20 업로드 중..." instead of just spinning indefinitely.
            let done = 0;
            const urls = await Promise.all(
                files.map((f) =>
                    uploadImage(f, 'product-details').then((url) => {
                        done += 1;
                        setItineraryBulkProgress({ done, total: files.length });
                        return url;
                    })
                )
            );
            const stamp = Date.now();
            const newBlocks: DetailContentBlock[] = urls.map((url, i) => ({
                id: `block-${stamp}-${i}-${Math.random().toString(36).slice(2, 8)}`,
                type: 'image',
                content: url,
            }));
            setFormData((prev) => ({
                ...prev,
                itineraryBlocks: [...(prev.itineraryBlocks || []), ...newBlocks],
            }));
        } catch (e) {
            console.error('Bulk itinerary image upload failed:', e);
            adminNotify('이미지 업로드 중 일부가 실패했습니다.');
        } finally {
            setItineraryBulkUploading(false);
            setItineraryBulkProgress(null);
        }
    };

    // ─── N-day skeleton generator ────────────────────────────────────
    // One click → creates N dayInfo blocks (1일차 … N일차) with dividers
    // between them. Admin then just fills in titles / descriptions per day.
    const DAY_LABELS_JP = [
        '1일차', '2일차', '3일차',
        '4일차', '5일차', '6일차',
        '7일차', '8일차', '9일차',
        '10일차',
    ];
    const addDaysSkeleton = (days: number) => {
        if (!Number.isFinite(days) || days < 1) return;
        const capped = Math.min(14, Math.max(1, Math.floor(days)));
        const stamp = Date.now();
        const newBlocks: DetailContentBlock[] = [];
        for (let i = 0; i < capped; i++) {
            newBlocks.push({
                id: `block-${stamp}-d${i}-info`,
                type: 'dayInfo',
                content: {
                    id: `dayinfo-${stamp}-${i}`,
                    dayLabel: DAY_LABELS_JP[i] || `${i + 1}일차`,
                    dayDate: '',
                    title: '',
                    description: '',
                    meals: { breakfast: '', lunch: '', dinner: '' },
                    accommodation: '',
                },
            });
            if (i < capped - 1) {
                newBlocks.push({
                    id: `block-${stamp}-d${i}-divider`,
                    type: 'divider',
                    content: { style: 'space', height: 40 },
                });
            }
        }
        // Prepend day-skeleton blocks before any existing content. This way if
        // the admin already added timeline events without dayInfo, those events
        // fall under the new day 1 (the frontend groups by dayInfo order).
        setFormData((prev) => {
            const existing = prev.itineraryBlocks || [];
            const hasAnyDayInfo = existing.some((b) => b.type === 'dayInfo');
            if (!hasAnyDayInfo) {
                return { ...prev, itineraryBlocks: [...newBlocks, ...existing] };
            }
            return { ...prev, itineraryBlocks: [...existing, ...newBlocks] };
        });
    };

    // Itinerary Block Handlers (same as Detail Block but for itinerary)
    const addItineraryBlock = (type: 'image' | 'slide' | 'divider' | 'timeline' | 'dayInfo', dayLabel?: string) => {
        let content: any = '';

        if (type === 'slide') {
            content = {
                id: `slide-${Date.now()}`,
                type: 'day',
                dayLabel: '',
                title: '',
                description: '',
                images: []
            };
        } else if (type === 'divider') {
            content = {
                style: 'space',
                height: 40
            };
        } else if (type === 'timeline') {
            content = {
                id: `timeline-${Date.now()}`,
                time: '',
                title: '',
                description: '',
                images: []
            };
        } else if (type === 'dayInfo') {
            content = {
                id: `dayinfo-${Date.now()}`,
                dayLabel: dayLabel || '',
                dayDate: '',
                title: '',
                description: '',
                meals: { breakfast: '', lunch: '', dinner: '' },
                accommodation: ''
            };
        }

        const newBlock: DetailContentBlock = {
            id: `block-${Date.now()}-${Math.random()}`,
            type,
            content
        };
        setFormData({
            ...formData,
            itineraryBlocks: [...(formData.itineraryBlocks || []), newBlock]
        });
    };

    /**
     * Adds a TIMELINE block right after the dayInfo at `afterDayIndex`,
     * i.e. at the *end* of that day's events but *before* the next dayInfo.
     * This lets admin add 5~10 events per day without using ↑/↓ arrows.
     */
    const addTimelineAfterDay = (afterDayIndex: number) => {
        const blocks = formData.itineraryBlocks ?? [];
        if (afterDayIndex < 0 || afterDayIndex >= blocks.length) return;
        if (blocks[afterDayIndex].type !== 'dayInfo') return;

        // Find the index of the next dayInfo block (or end of array).
        let insertAt = blocks.length;
        for (let i = afterDayIndex + 1; i < blocks.length; i++) {
            if (blocks[i].type === 'dayInfo') {
                insertAt = i;
                break;
            }
        }

        const newBlock: DetailContentBlock = {
            id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: 'timeline',
            content: {
                id: `timeline-${Date.now()}`,
                time: '',
                title: '',
                description: '',
                images: [],
            },
        };

        const next = [...blocks];
        next.splice(insertAt, 0, newBlock);
        setFormData({ ...formData, itineraryBlocks: next });

        // Scroll to the newly inserted block after the next paint so the admin
        // sees where it went.
        setTimeout(() => {
            const el = document.querySelector(`[data-itinerary-block="${newBlock.id}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
    };

    // ─────────────────────────────────────────────────────────────────────
    // Day-based itinerary editor (날짜별 카드).
    //
    // The public renderer groups the flat `itineraryBlocks` array by `dayInfo`
    // markers: each dayInfo starts a new day, the blocks after it are that day's
    // events. We keep that exact storage shape but project it into day cards so
    // the admin never has to hand-order a flat block list. All content editing
    // still flows through the existing index-based handlers (updateTimelineInBlock,
    // handleTimelineBlockImages, master pickers, …) — only structural ops are new.
    // ─────────────────────────────────────────────────────────────────────
    type EditorEvent = { block: DetailContentBlock; flatIndex: number };
    type EditorDay = { dayInfo: DetailContentBlock; dayInfoFlatIndex: number; events: EditorEvent[] };
    type PlainDay = { dayInfo: DetailContentBlock; events: DetailContentBlock[] };

    const isSpacerBlock = (b: DetailContentBlock) =>
        b.type === 'divider' && (b.content as DividerContent)?.style === 'space';

    // Read-only projection for the render layer. Cosmetic spacer dividers (auto
    // inserted between days) are hidden from the per-day event lists.
    const groupItineraryForEditor = (blocks: DetailContentBlock[]): { pre: EditorEvent[]; days: EditorDay[] } => {
        const pre: EditorEvent[] = [];
        const days: EditorDay[] = [];
        let cur: EditorDay | null = null;
        blocks.forEach((block, flatIndex) => {
            if (block.type === 'dayInfo') {
                cur = { dayInfo: block, dayInfoFlatIndex: flatIndex, events: [] };
                days.push(cur);
            } else if (isSpacerBlock(block)) {
                // skip — regenerated on serialize
            } else if (cur) {
                cur.events.push({ block, flatIndex });
            } else {
                pre.push({ block, flatIndex });
            }
        });
        return { pre, days };
    };

    // Serialize day groups back to the canonical flat array: renumber day labels
    // sequentially, put exactly one space divider between consecutive days.
    const flattenItineraryDays = (pre: DetailContentBlock[], days: PlainDay[]): DetailContentBlock[] => {
        const out: DetailContentBlock[] = [...pre];
        days.forEach((d, i) => {
            const dc = d.dayInfo.content as DayInfoContent;
            out.push({ ...d.dayInfo, content: { ...dc, dayLabel: DAY_LABELS_JP[i] || `${i + 1}일차` } });
            out.push(...d.events);
            if (i < days.length - 1) {
                out.push({ id: `block-sep-${d.dayInfo.id}`, type: 'divider', content: { style: 'space', height: 40 } });
            }
        });
        return out;
    };

    // Regroup current blocks → let the mutator edit the plain groups → flatten → set.
    const rebuildItinerary = (mutate: (g: { pre: DetailContentBlock[]; days: PlainDay[] }) => void) => {
        setFormData((prev) => {
            const blocks = prev.itineraryBlocks || [];
            const pre: DetailContentBlock[] = [];
            const days: PlainDay[] = [];
            let cur: PlainDay | null = null;
            for (const b of blocks) {
                if (b.type === 'dayInfo') { cur = { dayInfo: b, events: [] }; days.push(cur); }
                else if (isSpacerBlock(b)) { /* drop cosmetic spacer; regenerated on flatten */ }
                else if (cur) { cur.events.push(b); }
                else { pre.push(b); }
            }
            const g = { pre, days };
            mutate(g);
            return { ...prev, itineraryBlocks: flattenItineraryDays(g.pre, g.days) };
        });
    };

    const makeItineraryBlock = (type: 'timeline' | 'image' | 'slide' | 'divider'): DetailContentBlock => {
        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        if (type === 'timeline') return { id: `block-${stamp}`, type, content: { id: `timeline-${stamp}`, time: '', title: '', description: '', images: [] } };
        if (type === 'slide') return { id: `block-${stamp}`, type, content: { id: `slide-${stamp}`, type: 'day', dayLabel: '', title: '', description: '', images: [] } };
        if (type === 'divider') return { id: `block-${stamp}`, type, content: { style: 'line', height: 20 } };
        return { id: `block-${stamp}`, type, content: '' }; // image
    };

    const addItineraryDay = () => {
        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        rebuildItinerary((g) => {
            g.days.push({
                dayInfo: {
                    id: `block-${stamp}-info`,
                    type: 'dayInfo',
                    content: { id: `dayinfo-${stamp}`, dayLabel: '', dayDate: '', title: '', description: '', meals: { breakfast: '', lunch: '', dinner: '' }, accommodation: '' },
                },
                events: [],
            });
        });
    };

    const removeItineraryDay = (dayGroupIndex: number) => {
        rebuildItinerary((g) => { g.days.splice(dayGroupIndex, 1); });
    };

    const moveItineraryDay = (dayGroupIndex: number, dir: -1 | 1) => {
        rebuildItinerary((g) => {
            const t = dayGroupIndex + dir;
            if (t < 0 || t >= g.days.length) return;
            [g.days[dayGroupIndex], g.days[t]] = [g.days[t], g.days[dayGroupIndex]];
        });
    };

    // 일차 복제 — dayInfo + 하위 이벤트를 모두 새 id로 복제해 바로 아래 일차로 삽입.
    // dayLabel은 flatten 단계에서 순서대로 재번호되므로 손대지 않는다.
    const duplicateItineraryDay = (dayGroupIndex: number) => {
        const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        rebuildItinerary((g) => {
            const src = g.days[dayGroupIndex];
            if (!src) return;
            let n = 0;
            const cloneBlock = (b: DetailContentBlock): DetailContentBlock => {
                n += 1;
                const content: any = (b.content && typeof b.content === 'object')
                    ? JSON.parse(JSON.stringify(b.content))
                    : b.content;
                if (content && typeof content === 'object' && 'id' in content) {
                    content.id = `${b.type}-${stamp}-${n}`;
                }
                return { ...b, id: `block-${stamp}-${n}`, content };
            };
            const newDay: PlainDay = {
                dayInfo: cloneBlock(src.dayInfo),
                events: src.events.map(cloneBlock),
            };
            g.days.splice(dayGroupIndex + 1, 0, newDay);
        });
    };

    const addItineraryEvent = (dayGroupIndex: number, type: 'timeline' | 'image' | 'slide' | 'divider') => {
        const block = makeItineraryBlock(type);
        rebuildItinerary((g) => { g.days[dayGroupIndex]?.events.push(block); });
        // 새 항목은 바로 쓸 수 있게 펼친 채로 추가한다
        setOpenEvents((prev) => new Set(prev).add(block.id));
        setTimeout(() => {
            const el = document.querySelector(`[data-itinerary-block="${block.id}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
    };

    const removeItineraryEvent = (dayGroupIndex: number, eventIndex: number) => {
        rebuildItinerary((g) => { g.days[dayGroupIndex]?.events.splice(eventIndex, 1); });
    };

    const moveItineraryEvent = (dayGroupIndex: number, eventIndex: number, dir: -1 | 1) => {
        rebuildItinerary((g) => {
            const evs = g.days[dayGroupIndex]?.events;
            if (!evs) return;
            const t = eventIndex + dir;
            if (t < 0 || t >= evs.length) return;
            [evs[eventIndex], evs[t]] = [evs[t], evs[eventIndex]];
        });
    };

    // 일정 항목 끌어서 옮기기(디자인 ‘끌어서 순서 변경’) — 같은 일차 안에서 from 자리를 to 자리로
    const dragItineraryEvent = (dayGroupIndex: number, from: number, to: number) => {
        rebuildItinerary((g) => {
            const evs = g.days[dayGroupIndex]?.events;
            if (!evs || from === to || from < 0 || to < 0 || from >= evs.length || to >= evs.length) return;
            const [moved] = evs.splice(from, 1);
            evs.splice(to, 0, moved);
        });
    };

    const toggleDayCollapsed = (id: string) => {
        setCollapsedDays((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    };
    const toggleDayAdvanced = (id: string) => {
        setAdvancedDays((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    };

    const removeItineraryBlock = (index: number) => {
        setFormData({
            ...formData,
            itineraryBlocks: formData.itineraryBlocks?.filter((_, i) => i !== index)
        });
    };

    const moveItineraryBlock = (fromIndex: number, toIndex: number) => {
        if (toIndex < 0 || toIndex >= (formData.itineraryBlocks?.length || 0)) return;
        const blocks = [...(formData.itineraryBlocks || [])];
        const [moved] = blocks.splice(fromIndex, 1);
        blocks.splice(toIndex, 0, moved);
        setFormData({ ...formData, itineraryBlocks: blocks });
    };

    const updateItineraryBlockContent = (index: number, content: any) => {
        const blocks = [...(formData.itineraryBlocks || [])];
        blocks[index] = { ...blocks[index], content };
        setFormData({ ...formData, itineraryBlocks: blocks });
    };

    const updateItinerarySlideInBlock = (blockIndex: number, field: string, value: any) => {
        const blocks = [...(formData.itineraryBlocks || [])];
        const block = blocks[blockIndex];
        if (block.type !== 'slide') return;
        const slide = block.content as DetailSlide;
        const updatedSlide = { ...slide, [field]: value };
        blocks[blockIndex] = { ...block, content: updatedSlide };
        setFormData({ ...formData, itineraryBlocks: blocks });
    };

    const handleItineraryBlockImageUpload = async (index: number, file: File) => {
        try {
            const url = await uploadImage(file, 'product-details');
            updateItineraryBlockContent(index, url);
        } catch (error) {
            console.error('Itinerary block image upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const handleItinerarySlideBlockImages = async (blockIndex: number, files: FileList | null) => {
        if (!files) return;

        try {
            const uploadPromises = Array.from(files).map(file => uploadImage(file, 'product-details'));
            const urls = await Promise.all(uploadPromises);

            const block = formData.itineraryBlocks?.[blockIndex];
            if (block && block.type === 'slide') {
                const currentSlide = block.content as DetailSlide;
                const updatedSlide = {
                    ...currentSlide,
                    images: [...currentSlide.images, ...urls]
                };
                const blocks = [...(formData.itineraryBlocks || [])];
                blocks[blockIndex] = { ...block, content: updatedSlide };
                setFormData({ ...formData, itineraryBlocks: blocks });
            }
        } catch (error) {
            console.error('Itinerary slide images upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const removeItinerarySlideBlockImage = (blockIndex: number, imageIndex: number) => {
        const block = formData.itineraryBlocks?.[blockIndex];
        if (block && block.type === 'slide') {
            const currentSlide = block.content as DetailSlide;
            const updatedSlide = {
                ...currentSlide,
                images: currentSlide.images.filter((_, i) => i !== imageIndex)
            };
            const blocks = [...(formData.itineraryBlocks || [])];
            blocks[blockIndex] = { ...block, content: updatedSlide };
            setFormData({ ...formData, itineraryBlocks: blocks });
        }
    };

    // Generic Timeline Block Handlers
    const updateTimelineInBlock = (blocksArray: 'detail' | 'itinerary', blockIndex: number, field: string, value: any) => {
        const blocks = [...(blocksArray === 'detail' ? (formData.detailBlocks || []) : (formData.itineraryBlocks || []))];
        const block = blocks[blockIndex];
        if (block.type !== 'timeline') return;
        const timeline = block.content as TimelineContent;
        const updatedTimeline = { ...timeline, [field]: value };
        blocks[blockIndex] = { ...block, content: updatedTimeline };
        
        if (blocksArray === 'detail') setFormData({ ...formData, detailBlocks: blocks });
        else setFormData({ ...formData, itineraryBlocks: blocks });
    };
    
    const handleTimelineBlockImages = async (blocksArray: 'detail' | 'itinerary', blockIndex: number, files: FileList | null) => {
        if (!files) return;
        try {
            const uploadPromises = Array.from(files).map(file => uploadImage(file, 'product-details'));
            const urls = await Promise.all(uploadPromises);
            
            const blocks = [...(blocksArray === 'detail' ? (formData.detailBlocks || []) : (formData.itineraryBlocks || []))];
            const block = blocks[blockIndex];
            if (block.type === 'timeline') {
                const currentTimeline = block.content as TimelineContent;
                const updatedTimeline = {
                    ...currentTimeline,
                    images: [...currentTimeline.images, ...urls]
                };
                blocks[blockIndex] = { ...block, content: updatedTimeline };
                if (blocksArray === 'detail') setFormData({ ...formData, detailBlocks: blocks });
                else setFormData({ ...formData, itineraryBlocks: blocks });
            }
        } catch (error) {
            console.error('Timeline images upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };
    
    /** 일정 상세 디자인용 사진 — 일차 정보 블록에 히어로 1장 / 상단 그리드 최대 5장을 직접 올린다 */
    const handleDayInfoDesignImages = async (flatIndex: number, kind: 'hero' | 'gallery', files: FileList | null) => {
        if (!files || files.length === 0) return;
        try {
            const urls = await Promise.all(Array.from(files).map(file => uploadImage(file, 'product-details')));
            const blocks = [...(formData.itineraryBlocks || [])];
            const block = blocks[flatIndex];
            if (!block || block.type !== 'dayInfo') return;
            const dc = block.content as DayInfoContent;
            const next = kind === 'hero'
                ? { ...dc, heroImage: urls[0] }
                : { ...dc, galleryImages: [...(dc.galleryImages || []), ...urls].slice(0, 5) };
            blocks[flatIndex] = { ...block, content: next };
            setFormData({ ...formData, itineraryBlocks: blocks });
        } catch (error) {
            console.error('Day design images upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const removeTimelineBlockImage = (blocksArray: 'detail' | 'itinerary', blockIndex: number, imgIndex: number) => {
        const blocks = [...(blocksArray === 'detail' ? (formData.detailBlocks || []) : (formData.itineraryBlocks || []))];
        const block = blocks[blockIndex];
        if (block.type !== 'timeline') return;
        const timeline = block.content as TimelineContent;
        const newTimeline = { ...timeline, images: timeline.images.filter((_, i) => i !== imgIndex) };
        blocks[blockIndex] = { ...block, content: newTimeline };
        
        if (blocksArray === 'detail') setFormData({ ...formData, detailBlocks: blocks });
        else setFormData({ ...formData, itineraryBlocks: blocks });
    };

    // Detail Image handlers
    const handleDetailImageUpload = async (files: FileList | null) => {
        if (!files) return;

        try {
            const uploadPromises = Array.from(files).map(file => uploadImage(file, 'product-details'));
            const urls = await Promise.all(uploadPromises);

            setFormData(prev => ({
                ...prev,
                detailImages: [...(prev.detailImages || []), ...urls]
            }));
        } catch (error) {
            console.error('Detail image upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const removeDetailImage = (imageIndex: number) => {
        setFormData({
            ...formData,
            detailImages: formData.detailImages?.filter((_, i) => i !== imageIndex)
        });
    };

    // Drag and Drop handlers for Detail Images
    const handleDetailDragStart = (index: number) => {
        setDraggedDetailIndex(index);
    };

    const handleDetailDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedDetailIndex === null || draggedDetailIndex === index) return;

        const images = [...(formData.detailImages || [])];
        const draggedImage = images[draggedDetailIndex];

        // Remove from old position
        images.splice(draggedDetailIndex, 1);
        // Insert at new position
        images.splice(index, 0, draggedImage);

        setFormData({ ...formData, detailImages: images });
        setDraggedDetailIndex(index);
    };

    const handleDetailDragEnd = () => {
        setDraggedDetailIndex(null);
    };

    // Main Image handlers
    const handleMainImageUpload = async (files: FileList | null) => {
        if (!files) return;

        try {
            const uploadPromises = Array.from(files).map(file => uploadImage(file, 'products'));
            const urls = await Promise.all(uploadPromises);

            setFormData(prev => ({
                ...prev,
                mainImages: [...(prev.mainImages || []), ...urls]
            }));
        } catch (error) {
            console.error('Main image upload failed:', error);
            adminNotify('이미지 업로드 실패');
        }
    };

    const removeMainImage = (imageIndex: number) => {
        setFormData({
            ...formData,
            mainImages: formData.mainImages?.filter((_, i) => i !== imageIndex)
        });
    };

    const reorderMainImage = (from: number, to: number) => {
        const images = [...(formData.mainImages || [])];
        const [moved] = images.splice(from, 1);
        images.splice(to, 0, moved);
        setFormData({ ...formData, mainImages: images });
    };

    const moveMainImage = (imageIndex: number, direction: 'up' | 'down') => {
        const images = [...(formData.mainImages || [])];
        const newIndex = direction === 'up' ? imageIndex - 1 : imageIndex + 1;

        if (newIndex < 0 || newIndex >= images.length) return;

        [images[imageIndex], images[newIndex]] = [images[newIndex], images[imageIndex]];
        setFormData({ ...formData, mainImages: images });
    };

    const addTag = (tag: string) => {
        if (tag && !formData.tags?.includes(tag)) {
            setFormData({ ...formData, tags: [...(formData.tags || []), tag] });
        }
    };

    const removeTag = (tag: string) => {
        setFormData({ ...formData, tags: formData.tags?.filter(t => t !== tag) });
    };

    const busy = saving || uploadCount > 0 || itineraryBulkUploading || designUploading;
    const locked = busy || !draftReady || !!pendingDraft || savedRef.current;

    // 필수 항목(디자인 6개) — 여행 타입은 정하지 않아도 저장되지만 배지가 안 보여 목록에 함께 둔다
    const requiredChecks: Array<[string, boolean]> = [
        ['상품명', !!formData.name?.trim()], ['카테고리', !!formData.category], ['기간', !!formData.duration?.trim()],
        ['여행 타입', !!formData.packageType], ['판매가', Number(formData.price) > 0], ['대표 이미지', (formData.mainImages || []).length > 0],
    ];
    const requiredDone = requiredChecks.filter(([, done]) => done).length;
    // 아래 저장 띠 문구 — 탭마다 디자인 문구
    const autoSaved = draftSavedAt ? ` · 자동 보관됨 ${new Date(draftSavedAt).toLocaleString('ko-KR', { hour: '2-digit', minute: '2-digit' })}` : '';
    const itineraryDayCount = (formData.itineraryBlocks || []).filter((b) => b.type === 'dayInfo').length;
    const itineraryItemCount = (formData.itineraryBlocks || []).filter((b) => b.type === 'timeline').length;
    const tierMin = Math.min(...(formData.pricingOptions || []).map((o) => Number(o.pricePerPerson) || Infinity));
    const saveNote: React.ReactNode = currentTab === 'details' ? <>블록 <b>{(formData.detailBlocks || []).length}개</b>{autoSaved}</>
        : currentTab === 'itinerary' ? <>일차 <b>{itineraryDayCount}개</b> · 일정 항목 <b>{itineraryItemCount}개</b>{autoSaved}</>
        : currentTab === 'options' ? <>인원 옵션 <b>{(formData.pricingOptions || []).length}개</b>{Number.isFinite(tierMin) ? <> · 최저 1인 <b>{tierMin.toLocaleString('ko-KR')}원</b></> : null}{autoSaved}</>
        : currentTab === 'spots' ? <>대표 명소 <b>{(formData.representativeSpots || []).length}곳</b> 선택 · 선택 순서대로 예약 일정표에 이어져요</>
        : currentTab === 'includes' ? <>포함 <b>{(formData.included || []).length}개</b> · 불포함 <b>{(formData.excluded || []).length}개</b> 노출 중</>
        : currentTab === 'notice' ? <>이 탭의 내용은 <b>모든 상품에 공통</b>이에요 · 위의 ‘공통 유의사항 저장’으로 따로 저장해요</>
        : currentTab === 'faq' ? <>이 상품 질문 <b>{(formData.faqs || []).length}개</b>는 ‘상품 저장’으로, 공통 질문은 공통 영역에서 따로 저장해요</>
        : <>필수 항목 <b>{requiredDone} / {requiredChecks.length}</b> · {requiredDone < requiredChecks.length ? '필수 항목을 채워 주세요' : '저장할 준비가 됐어요'}</>;
    const statusLabel = ({ active: '판매중', inactive: '비활성', soldout: '품절' } as const)[formData.status || 'inactive'] || '비활성';
    const savedAtText = product?.updatedAt ? new Date(product.updatedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    const asideTab = (['basic', 'details', 'itinerary', 'spots', 'options', 'includes'] as const).find((t) => t === currentTab);
    const focusItineraryDay = (id: string | undefined, index: number) => {
        if (id) setCollapsedDays((prev) => { const n = new Set(prev); n.delete(id); return n; });
        requestAnimationFrame(() => document.querySelectorAll('.pa-editor .pa-day')[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    const durationPreset = DURATION_PRESETS.includes(formData.duration || '');
    const [customDuration, setCustomDuration] = [durationCustomOpen || (!!formData.duration && !durationPreset), setDurationCustomOpen];
    const durationParts = /(\d+)\s*박\s*(\d+)\s*일/.exec(formData.duration || '');
    const setDurationParts = (nights: string, days: string) => setFormData({ ...formData, duration: nights === '' && days === '' ? '' : `${nights || 0}박 ${days || 1}일` });
    return (
        <div className={`card product-draft-editor pa-editor ape-editor${designFocus ? ' is-design-focus' : ''}`}>
                {/* Header — 화면 폭 끝까지 흰 띠(디자인): 머리 줄 + 밑줄 탭 */}
                <div className="pa-band"><div className="pa-band-in">
                <div className="pa-head">
                    <AdminIconButton variant="outlined" onClick={closeEditor} disabled={busy} className="pa-back" label="상품 목록으로"><IconChevronLeft /></AdminIconButton>
                    <div className="pa-title">
                        <span>{product ? '상품 수정' : '상품 추가'}</span>
                        <h1>{formData.name?.trim() || '새 상품'}<em className="pa-status" data-status={formData.status || 'inactive'}>{statusLabel}</em></h1>
                    </div>
                    <div className="pa-head-acts">
                        {savedAtText && <span className="pa-saved">마지막 저장 {savedAtText}</span>}
                        {product && <a className="pa-head-link" href={`/admin/products/${encodeURIComponent(product.id)}/preview`} target="_blank" rel="noopener noreferrer" title="저장된 상품을 새 탭에서 봐요">미리보기</a>}
                        <AdminButton type="submit" form="pa-product-form" variant="primary" disabled={locked} leading={<IconCheck />}>{saving ? '저장 중…' : '상품 저장'}</AdminButton>
                    </div>
                </div>

                {/* Tabs — 초안을 복원할지 정하기 전에는 탭이 잠긴다(흐리게 표시되고, 이유는 묶음의 도움말로 보인다) */}
                <div className="pa-tabs-wrap" title={pendingDraft ? '아래에서 초안 복원 또는 초안 버리기를 먼저 선택하세요' : undefined}>
                    <AdminTabs<EditorTab>
                        label="상품 편집 구역"
                        className="pa-tabs"
                        items={EDITOR_TABS.map(tab => ({ ...tab, disabled: busy || !!pendingDraft }))}
                        value={currentTab}
                        onChange={setCurrentTab}
                    />
                </div>
                </div></div>

                <div className={`pa-body${asideTab ? '' : ' is-full'}${currentTab === 'details' || currentTab === 'includes' ? ' is-aside-300' : currentTab === 'itinerary' ? ' is-aside-260' : currentTab === 'options' ? ' is-aside-280' : ''}`}>
                <div className="pa-main">

                <div className={`pa-draft-status${pendingDraft || draftError || !adminUserId ? ' adm-msg' : currentTab !== 'basic' ? ' is-plain' : ''}${draftError || pendingDraft?.conflict ? ' is-cautionary' : ''}`} hidden={(currentTab === 'notice' || currentTab === 'faq') && !pendingDraft && !draftError && !!adminUserId} role="status" aria-live="polite">
                    {!adminUserId ? '관리자 계정을 확인하고 있습니다. 확인이 끝난 뒤 편집할 수 있습니다.' : pendingDraft ? <>
                        <strong>{pendingDraft.conflict ? '상품이 변경된 뒤 남아 있는 초안입니다.' : '이 브라우저에 저장하지 않은 상품 초안이 있습니다.'}</strong>
                        <div>초안 보관: {new Date(pendingDraft.draft.savedAt).toLocaleString('ko-KR')}{pendingDraft.conflict ? ' · 서버 상품과 다른 버전입니다. 내용을 복원해 검토하거나 초안을 버리고 최신 상품으로 시작하세요.' : ' · 아래 버튼 중 하나를 고르면 다른 탭과 입력 칸이 열립니다.'}</div>
                        <div className="ape-draft-actions">
                            <AdminButton variant="primary" size="sm" onClick={restoreDraft}>초안 복원</AdminButton>
                            <AdminButton size="sm" onClick={discardDraft}>초안 버리기</AdminButton>
                        </div>
                    </> : <span className="pa-draft-line">
                        <span className={`pa-draft-dot${dirty || draftSavedAt ? ' is-on' : ''}`} aria-hidden="true" />
                        <strong>{saving ? '상품 저장 중…' : busy ? '사진 업로드 또는 자료 저장 중…' : dirty || draftSavedAt ? '자동 보관됨' : '현재 저장된 상품 기준입니다.'}</strong>
                        {' '}{draftSavedAt ? new Date(draftSavedAt).toLocaleString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' · 초안은 이 관리자 계정과 이 상품에서만 복원돼요. ' : ''}저장 전에는 공개 상품에 반영되지 않아요.
                    </span>}
                    {draftError && <div role="alert" className="ape-draft-error">{draftError}<AdminButton size="sm" className="ape-draft-retry" disabled={busy} onClick={() => { if (savedRef.current) discardDraft(); else flushDraft(); }}>다시 시도</AdminButton>{!pendingDraft && !dirty && <AdminButton size="sm" disabled={busy} onClick={discardDraft}>초안 버리기</AdminButton>}</div>}
                    {saveNotice && <div className="ape-draft-note">{saveNotice}</div>}
                </div>
                <form id="pa-product-form" onSubmit={handleSubmit} aria-busy={busy}>
                    <fieldset disabled={locked} inert={locked || undefined} className="ape-fieldset">
                    <div className={`card-pad${['basic', 'details', 'options', 'itinerary', 'spots', 'includes', 'notice', 'faq'].includes(currentTab) ? ' is-cards' : ''}`}>
                        {/* Basic Info Tab */}
                        {currentTab === 'basic' && (
                            <div className="ape-basic">
                                <AdminCard title="기본 정보" className="pa-sec">
                                    <div className="field">
                                        <label htmlFor="ape-name" className="pa-label">상품명<span className="pa-req"> 필수</span></label>
                                        <AdminTextInput id="ape-name" type="text" large value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                                    </div>
                                    <div className="field">
                                        <label htmlFor="ape-description" className="ape-label-split pa-label">
                                            <span>상품 설명 / 개요</span>
                                            <span className={`muted${(formData.description?.length || 0) > 160 ? ' ape-over' : ''}`}>{formData.description?.length || 0} / 160</span>
                                        </label>
                                        <AdminTextArea id="ape-description" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} minRows={3}
                                            placeholder="예: 별이 쏟아지는 밤하늘과 노을에 물드는 대초원, 유목민 문화를 체험하는 중앙 몽골 3박 4일 투어." />
                                        <p className="pa-hint">PC 상세 ‘개요’, 검색 결과, 카카오톡 공유 미리보기에 쓰여요. 100~160자가 적당해요.</p>
                                    </div>
                                </AdminCard>

                                <AdminCard title="분류" className="pa-sec">
                                    <div className="field">
                                        <label id="pa-category-label" className="pa-label">카테고리<span className="pa-req"> 필수</span></label>
                                        {categories.length > 0
                                            ? <AdminSegmented label="카테고리" className="pa-seg" items={categories.map(cat => ({ value: cat.name, label: cat.name }))}
                                                value={formData.category || ''} onChange={(value) => setFormData({ ...formData, category: value })} />
                                            : <span className="cell-muted">상품 카테고리에서 먼저 카테고리를 등록하세요.</span>}
                                    </div>
                                    <div className="field">
                                        <label id="pa-duration-label" className="pa-label">기간<span className="pa-req"> 필수</span></label>
                                        <div className="pa-dur-chips" role="radiogroup" aria-labelledby="pa-duration-label">
                                            {DURATION_PRESETS.map(label => (
                                                <AdminChip key={label} active={!customDuration && formData.duration === label} onClick={() => { setCustomDuration(false); setFormData({ ...formData, duration: label }); }}>{label.replace(' ', '')}</AdminChip>
                                            ))}
                                            <AdminChip active={customDuration} onClick={() => setCustomDuration(true)}>직접 입력</AdminChip>
                                        </div>
                                        {customDuration && (
                                            <div className="pa-dur-custom">
                                                {durationParts || !formData.duration ? <>
                                                    <AdminTextInput type="number" min={0} max={30} aria-label="박 수" className="pa-dur-num" trailing="박" value={durationParts?.[1] ?? ''}
                                                        onChange={(e) => { const n = e.target.value; setDurationParts(n, n === '' ? '' : String(Number(n) + 1)); }} />
                                                    <AdminTextInput type="number" min={1} max={31} aria-label="일 수" className="pa-dur-num" trailing="일" value={durationParts?.[2] ?? ''}
                                                        onChange={(e) => setDurationParts(durationParts?.[1] ?? '0', e.target.value)} />
                                                </> : (
                                                    <AdminTextInput id="ape-duration" type="text" aria-label="기간" value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} placeholder="예: 4박 5일" />
                                                )}
                                                <span className="pa-hint">박 수를 입력하면 일 수가 자동으로 채워져요. 예) 8박 9일, 당일(0박 1일)</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="field">
                                        <label id="pa-package-label" className="pa-label">여행 타입<span className="pa-req"> 필수</span><span className="pa-label-sub">· 고객 투어 목록의 필터와 상품 배지에 쓰여요</span></label>
                                        <div className="pa-type-cards" role="group" aria-labelledby="pa-package-label">
                                            {PACKAGE_CHOICES.map(choice => (
                                                <AdminPickCard key={choice.value} className="pa-type-card" selected={formData.packageType === choice.value}
                                                    onClick={() => setFormData({ ...formData, packageType: formData.packageType === choice.value ? null : choice.value })}>
                                                    <ProductTypeMark type={choice.value} />
                                                    <span className="pa-type-copy"><b>{choice.label}</b><span>{choice.stays}</span></span>
                                                </AdminPickCard>
                                            ))}
                                        </div>
                                        {!formData.packageType && <p className="pa-hint">아직 타입이 정해지지 않았어요. 정하지 않으면 배지가 표시되지 않아요.</p>}
                                    </div>
                                </AdminCard>

                                <AdminCard title="가격" description="1인 기준 표시 가격이에요. 인원별 요금은 ‘가격/옵션’ 탭에서 설정해요." className="pa-sec">
                                    <div className="pa-grid-2">
                                        <div className="field">
                                            <label htmlFor="ape-price" className="pa-label">판매가<span className="pa-req"> 필수</span></label>
                                            <AdminTextInput id="ape-price" type="text" inputMode="numeric" large className="pa-money pa-num-right" trailing="원" value={money(formData.price)}
                                                onChange={(e) => setFormData({ ...formData, price: parseMoney(e.target.value) })} required />
                                        </div>
                                        <div className="field">
                                            <label htmlFor="ape-original-price" className="pa-label">정가<span className="pa-label-sub">선택 · 할인 표시용</span></label>
                                            <AdminTextInput id="ape-original-price" type="text" inputMode="numeric" large className="pa-num-right" trailing="원" placeholder="입력하지 않으면 표시 안 함" value={money(formData.originalPrice)}
                                                onChange={(e) => setFormData({ ...formData, originalPrice: parseMoney(e.target.value) || undefined })} />
                                        </div>
                                    </div>
                                </AdminCard>

                                <AdminCard title="이미지" description="첫 번째 사진이 홈 상품 카드와 상세 슬라이드의 대표 사진이 돼요." className="pa-sec">
                                    <div className="pa-img-grid">
                                        {(formData.mainImages || []).map((img, imgIndex) => (
                                            <div key={`${img}-${imgIndex}`} className={`pa-img${draggedImage === imgIndex ? ' is-dragging' : ''}`} draggable
                                                onDragStart={(e) => { setDraggedImage(imgIndex); e.dataTransfer.effectAllowed = 'move'; }}
                                                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                                                onDrop={(e) => { e.preventDefault(); if (draggedImage !== null && draggedImage !== imgIndex) reorderMainImage(draggedImage, imgIndex); setDraggedImage(null); }}
                                                onDragEnd={() => setDraggedImage(null)}>
                                                <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`대표 사진 ${imgIndex + 1}`} />
                                                {imgIndex === 0 && <span className="pa-img-main">대표</span>}
                                                <button type="button" className="adm-pa-img-del" onClick={() => removeMainImage(imgIndex)} aria-label="사진 삭제"><IconTrash /></button>
                                            </div>
                                        ))}
                                        <label className="pa-img-add" htmlFor="pa-main-images">
                                            <IconPlus />
                                            <b>사진 추가</b>
                                            <span>여러 장 선택 가능</span>
                                        </label>
                                    </div>
                                    <input id="pa-main-images" type="file" accept="image/*" multiple onChange={(e) => handleMainImageUpload(e.target.files)} className="pa-file" />
                                    <p className="pa-img-note">{(formData.mainImages || []).length}장 등록됨 · 끌어서 순서를 바꿀 수 있어요</p>
                                </AdminCard>

                                <AdminCard title="공개 설정" className="pa-sec">
                                    <div className="field">
                                        <label id="pa-status-label" className="pa-label">판매 상태</label>
                                        <AdminSegmented label="판매 상태" className="pa-seg" items={([['active', '판매중'], ['inactive', '비활성'], ['soldout', '품절']] as const).map(([value, label]) => ({ value, label }))}
                                            value={formData.status || ''} onChange={(value) => setFormData({ ...formData, status: value as TourProduct['status'] })} />
                                        <p className="pa-hint">‘판매중’으로 저장해야 고객에게 보여요.</p>
                                    </div>
                                    <div className="pa-grid-2">
                                        {([['isFeatured', '추천 상품', '홈 상품 목록에서 우선 정렬'], ['isPopular', '인기 상품', '인기 배지 표시']] as const).map(([key, label, desc]) => (
                                            <button key={key} type="button" aria-pressed={!!formData[key]} className="adm-pa-switch" onClick={() => setFormData({ ...formData, [key]: !formData[key] })}>
                                                <span className="pa-switch-copy"><b>{label}</b><span>{desc}</span></span>
                                                <span className="pa-switch-track" aria-hidden="true"><span /></span>
                                            </button>
                                        ))}
                                    </div>
                                </AdminCard>
                            </div>
                        )}
                        {/* Details Tab */}
                        {currentTab === 'details' && (
                            <div className={`stack ape-details${designFocus ? ' is-wide' : ''}`}>
                                {/* Tags */}
                                <AdminCard title="태그" description="검색과 추천에 쓰여요. 입력 후 Enter로 추가해요." className="pa-sec">
                                <div className="pa-tagbox">
                                    {(formData.tags || []).map(tag => (
                                        <span key={tag} className="pa-tag">#{tag}
                                            <button type="button" className="adm-pa-tag-x" aria-label={`${tag} 태그 삭제`} onClick={() => removeTag(tag)}><IconClose /></button>
                                        </span>
                                    ))}
                                    <AdminTextInput
                                        id="ape-tag-input"
                                        aria-label="태그 입력"
                                        type="text"
                                        className="pa-tag-input"
                                        placeholder="태그 입력 후 Enter"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                                e.preventDefault();
                                                addTag((e.target as HTMLInputElement).value.trim().replace(/^#/, ''));
                                                (e.target as HTMLInputElement).value = '';
                                            }
                                        }}
                                    />
                                </div>
                                </AdminCard>

                                {/* Highlights form removed per admin request.
                                    addHighlight/updateHighlight/removeHighlight
                                    handlers are kept in case any legacy data
                                    still flows through saves, but no UI exposes
                                    them now. */}

                                {/* Detail Images Section */}
                                <AdminCard title="상세 페이지 블록" description="이미지·슬라이드·타임라인을 쌓아 상세 페이지를 만들어요. 위·아래 단추로 순서를 바꿀 수 있어요." className="pa-sec">
                                <div>
                                    {/* Detail Block Content Section */}
                                    <div>
                                        <div className="block-add-bar">
                                            <span className="block-add-label"><Icon name="add" />블록 추가</span>
                                            <AdminChip leading={<Icon name="image" />} onClick={() => addDetailBlock('image')}>이미지</AdminChip>
                                            <AdminChip leading={<Icon name="view_carousel" />} onClick={() => addDetailBlock('slide')}>슬라이드</AdminChip>
                                            <AdminChip leading={<Icon name="schedule" />} onClick={() => addDetailBlock('timeline')}>타임라인</AdminChip>
                                            <AdminSelect
                                                className="ape-add-select"
                                                aria-label="일차 추가"
                                                value=""
                                                placeholder="📅 일차 추가"
                                                options={DAY_LABELS_JP.map(label => ({ value: label, label }))}
                                                onChange={(value) => { if (value) addDetailBlock('dayInfo', value); }}
                                            />
                                            <AdminChip leading={<Icon name="horizontal_rule" />} onClick={() => addDetailBlock('divider')}>구분선/여백</AdminChip>
                                            {designTemplates.length === 1 ? (
                                                <AdminChip leading={<Icon name="auto_awesome" />} onClick={() => addDetailBlock('design', undefined, designTemplates[0].id)}>디자인 템플릿</AdminChip>
                                            ) : (
                                                <AdminSelect
                                                    className="ape-add-select"
                                                    aria-label="디자인 템플릿"
                                                    value=""
                                                    placeholder="✨ 디자인 템플릿"
                                                    options={designTemplates.map(t => ({ value: t.id, label: t.name }))}
                                                    onChange={(value) => { if (value) addDetailBlock('design', undefined, value); }}
                                                />
                                            )}
                                        </div>

                                        <div className="stack ape-gap-lg">
                                            {(formData.detailBlocks || []).map((block, index) => (
                                                // 디자인 블록은 열 폭을 꽉 채운다(오른쪽 요약 열 아래로 넘치지 않게). 축소 없는 원본 크기는 ‘집중 편집’에서 본다
                                                <article key={block.id} data-detail-block={index} className={`pa-block${block.type === 'design' ? ' ape-full is-design' : ''}`}>
                                                    {/* 블록 머리(디자인): 손잡이 · 위아래 · 종류 꼬리표 · N번째 블록 · 이름 · 설명 · 삭제 */}
                                                    <div className="pa-block-head">
                                                        <span className="pa-block-grip" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg></span>
                                                        <span className="pa-block-move">
                                                            <button type="button" className="adm-pa-icon" aria-label="위로" onClick={() => moveDetailBlock(index, index - 1)} disabled={index === 0}><IconChevronUp /></button>
                                                            <button type="button" className="adm-pa-icon" aria-label="아래로" onClick={() => moveDetailBlock(index, index + 1)} disabled={index === (formData.detailBlocks?.length || 0) - 1}><IconChevronDown /></button>
                                                        </span>
                                                        <div className="pa-block-title">
                                                            <span className="pa-block-meta"><span className="pa-block-type">{DETAIL_BLOCK_TYPE[block.type] || 'BLOCK'}</span><span>{index + 1}번째 블록</span></span>
                                                            <p className="pa-block-name">{detailBlockName(block)}</p>
                                                            <p className="pa-block-hint">{DETAIL_BLOCK_HINT[block.type] || ''}</p>
                                                        </div>
                                                        <button type="button" className="adm-pa-icon" aria-label="블록 삭제" onClick={() => removeDetailBlock(index)}><IconTrash /></button>
                                                    </div>
                                                    <div className="pa-block-body">

                                                        {/* Block Content */}
                                                        {block.type === 'image' ? (
                                                            // IMAGE BLOCK
                                                            <div className="block-img">
                                                                {block.content ? (
                                                                    <div className="ape-rel">
                                                                        <img
                                                                            src={getOptimizedImageUrl(block.content as string, 'productThumbnail')}
                                                                            alt={`Block ${index + 1}`}
                                                                        />
                                                                        <AdminButton
                                                                            variant="primary"
                                                                            size="sm"
                                                                            onClick={() => updateBlockContent(index, '')}
                                                                            className="ape-img-change"
                                                                        >
                                                                            변경
                                                                        </AdminButton>
                                                                    </div>
                                                                ) : (
                                                                    <label className="block-img-empty ape-pointer">
                                                                        <Icon name="add_photo_alternate" />
                                                                        이미지 업로드
                                                                        <input
                                                                            type="file"
                                                                            accept="image/*"
                                                                            onChange={(e) => {
                                                                                if (e.target.files?.[0]) handleBlockImageUpload(index, e.target.files[0]);
                                                                            }}
                                                                            hidden
                                                                        />
                                                                    </label>
                                                                )}
                                                            </div>
                                                        ) : block.type === 'slide' ? (
                                                            // SLIDE BLOCK
                                                            <div className="stack ape-gap-sm">
                                                                <AdminTextInput
                                                                    type="text"
                                                                    value={(block.content as DetailSlide).title || ''}
                                                                    onChange={(e) => updateSlideInBlock(index, 'title', e.target.value)}
                                                                    placeholder="슬라이드 제목 (예: 1일차 숙소)"
                                                                />
                                                                <div>
                                                                    <label className="muted ape-mini-label">이미지 목록 (다중 업로드 가능)</label>
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        multiple
                                                                        onChange={(e) => handleSlideBlockImages(index, e.target.files)}
                                                                        className="ape-file-input"
                                                                    />
                                                                </div>
                                                                {(block.content as DetailSlide).images?.length > 0 && (
                                                                    <div className="row ape-thumb-strip">
                                                                        {(block.content as DetailSlide).images.map((img, imgIdx) => (
                                                                            <div key={imgIdx} className="ape-thumb">
                                                                                <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`Slide Img ${imgIdx}`} className="ape-thumb-img is-lg" />
                                                                                <button
                                                                                    type="button"
                                                                                    className="adm-ape-thumb-x"
                                                                                    onClick={() => removeSlideBlockImage(index, imgIdx)}
                                                                                >
                                                                                    <IconClose />
                                                                                </button>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : block.type === 'timeline' ? (
                                                            // TIMELINE BLOCK
                                                            <div className="stack ape-gap-sm">
                                                                <div className="row ape-gap-sm">
                                                                    <AdminTextInput type="text" className="ape-w-time" value={(block.content as TimelineContent).time || ''} onChange={(e) => updateTimelineInBlock('detail', index, 'time', e.target.value)} placeholder="시간 (예: 10:00)" />
                                                                    <AdminTextInput type="text" className="ape-grow ape-strong" value={(block.content as TimelineContent).title || ''} onChange={(e) => updateTimelineInBlock('detail', index, 'title', e.target.value)} placeholder="제목 (예: 자이승 전망대)" />
                                                                </div>
                                                                <AdminTextArea value={(block.content as TimelineContent).description || ''} onChange={(e) => updateTimelineInBlock('detail', index, 'description', e.target.value)} placeholder="설명" minRows={3} />
                                                                <div>
                                                                    <label className="muted ape-mini-label">이미지 목록 (다중 업로드 기능)</label>
                                                                    <input type="file" accept="image/*" multiple onChange={(e) => handleTimelineBlockImages('detail', index, e.target.files)} className="ape-file-input" />
                                                                </div>
                                                                {(block.content as TimelineContent).images?.length > 0 && (
                                                                    <div className="row ape-thumb-strip">
                                                                        {(block.content as TimelineContent).images.map((img, imgIdx) => (
                                                                            <div key={imgIdx} className="ape-thumb">
                                                                                <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`TL Img ${imgIdx}`} className="ape-thumb-img is-lg" />
                                                                                <button type="button" className="adm-ape-thumb-x" onClick={() => removeTimelineBlockImage('detail', index, imgIdx)}><IconClose /></button>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : block.type === 'dayInfo' ? (
                                                            // DAY INFO BLOCK
                                                            <div className="stack ape-gap-sm">
                                                                <div className="field-row">
                                                                    <div>
                                                                        <label className="muted ape-mini-label">일차</label>
                                                                        <div className="badge b-amber ape-day-badge">{stripDayLabelReading((block.content as DayInfoContent).dayLabel) || '미지정'}</div>
                                                                    </div>
                                                                    <div>
                                                                        <label className="muted ape-mini-label">날짜 (예: 05/26(화))</label>
                                                                        <AdminTextInput type="text" value={(block.content as DayInfoContent).dayDate || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), dayDate: e.target.value })} placeholder="05/26(화)" />
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <label className="muted ape-mini-label">일정 제목</label>
                                                                    <AdminTextInput type="text" value={(block.content as DayInfoContent).title || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), title: e.target.value })} placeholder="인천, 울란바토르, 고르히-테를지" />
                                                                </div>
                                                                <div>
                                                                    <label className="muted ape-mini-label">주요 일정 요약</label>
                                                                    <AdminTextInput type="text" value={(block.content as DayInfoContent).description || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), description: e.target.value })} placeholder="대형마트, 테를지 국립공원, 거북 바위..." />
                                                                </div>
                                                                <div>
                                                                    <label className="cell-strong ape-mini-label is-strong">🍽 식사 정보</label>
                                                                    <div className="ape-meal-grid">
                                                                        <AdminTextInput className="ape-mini" leading="조식" value={(block.content as DayInfoContent).meals?.breakfast || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), meals: { ...(block.content as DayInfoContent).meals, breakfast: e.target.value } })} placeholder="캠프식" />
                                                                        <AdminTextInput className="ape-mini" leading="중식" value={(block.content as DayInfoContent).meals?.lunch || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), meals: { ...(block.content as DayInfoContent).meals, lunch: e.target.value } })} placeholder="현지식" />
                                                                        <AdminTextInput className="ape-mini" leading="석식" value={(block.content as DayInfoContent).meals?.dinner || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), meals: { ...(block.content as DayInfoContent).meals, dinner: e.target.value } })} placeholder="캠프식" />
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <label className="cell-strong ape-mini-label is-strong">🏠 숙소 정보</label>
                                                                    <AdminTextInput className="ape-mini" leading={<Icon name="hotel" className="ape-ico-sm" />} value={(block.content as DayInfoContent).accommodation || ''} onChange={(e) => updateBlockContent(index, { ...(block.content as DayInfoContent), accommodation: e.target.value })} placeholder="개별화장실과 샤워실이 구비된 디럭스게르" />
                                                                </div>
                                                            </div>
                                                        ) : block.type === 'design' ? (
                                                            // DESIGN TEMPLATE BLOCK
                                                            <DesignTemplateBlockEditor
                                                                content={block.content as DesignBlockContent}
                                                                onChange={(next) => updateBlockContent(index, next)}
                                                                pricingOptions={formData.pricingOptions}
                                                                onBusyChange={busy => reportDesignBusy(block.id, busy)}
                                                                focusMode={designFocus}
                                                                onFocusModeChange={setDesignFocus}
                                                            />
                                                        ) : (
                                                            // DIVIDER BLOCK
                                                            <div className="row ape-divider-row">
                                                                <div className="ape-grow">
                                                                    <label className="muted ape-mini-label">스타일</label>
                                                                    <AdminSegmented
                                                                        label="스타일"
                                                                        className="ape-seg-fill"
                                                                        items={[{ value: 'line', label: '가로선' }, { value: 'space', label: '여백' }]}
                                                                        value={(block.content as DividerContent).style}
                                                                        onChange={(value) => updateBlockContent(index, { ...(block.content as DividerContent), style: value as DividerContent['style'] })}
                                                                    />
                                                                </div>
                                                                <div className="ape-w-range">
                                                                    <label className="muted ape-mini-label" htmlFor={`ape-divider-height-${index}`}>높이 ({(block.content as DividerContent).height}px)</label>
                                                                    <AdminSlider
                                                                        id={`ape-divider-height-${index}`}
                                                                        min={10}
                                                                        max={120}
                                                                        step={10}
                                                                        value={(block.content as DividerContent).height}
                                                                        onChange={(height) => updateBlockContent(index, { ...(block.content as DividerContent), height })}
                                                                    />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </article>
                                            ))}
                                            <button type="button" className="adm-pa-add-here" onClick={() => document.querySelector('.pa-editor .block-add-bar')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><IconPlus />여기에 블록 추가</button>
                                        </div>
                                    </div>
                                </div>
                                </AdminCard>
                            </div>
                        )}
                        {currentTab === 'spots' && <ProductSpotsPanel value={formData.representativeSpots || []}
                            onChange={representativeSpots => setFormData(current => ({ ...current, representativeSpots }))} />}

                        {/* Itinerary Tab */}
                        {currentTab === 'itinerary' && (
                            <div className="stack ape-narrow">
                                {/* ─── Quick actions: bulk image upload + N-day skeleton ─── */}
                                <ItineraryQuickActions
                                    onBulkImages={bulkAddItineraryImages}
                                    onSkeleton={addDaysSkeleton}
                                    onImport={() => setItineraryImportOpen(true)}
                                    onImportCourse={() => setCourseImportOpen(true)}
                                    uploading={itineraryBulkUploading}
                                    progress={itineraryBulkProgress}
                                />

                                {/* Itinerary — day-based editor (날짜별 카드).
                                    Projects the flat itineraryBlocks array into day cards for
                                    editing, then serializes back to the SAME flat shape the public
                                    renderer expects. Public site / DB untouched. */}
                                <div>
                                    <details className="pa-tips" open={itineraryTipsOpen} onToggle={(e) => setItineraryTipsOpen((e.target as HTMLDetailsElement).open)}>
                                        <summary className="pa-tips-summary">작성 방법</summary>
                                        <ul>
                                            <li>아래 <strong>DAY 추가</strong> 버튼으로 일차를 추가하면 번호가 자동으로 정리됩니다.</li>
                                            <li>각 카드에 <strong>제목·날짜·식사·숙소</strong>를 입력하고, <strong>일정 항목 추가</strong>로 관광·이동·체험을 순서대로 구성합니다.</li>
                                            <li>일정 항목은 한 줄로 보입니다. <strong>연필 버튼</strong>을 누르면 제목·설명·사진을 고치고, 줄을 끌어서 순서를 바꿉니다.</li>
                                            <li><strong>여행지 관리·등록 숙소</strong>에서 선택하면 제목·설명·사진을 자동으로 불러옵니다.</li>
                                            <li>단일 이미지·갤러리·구분선은 각 카드의 <strong>고급 항목</strong>에서 추가할 수 있습니다.</li>
                                        </ul>
                                    </details>

                                    {(() => {
                                        const { pre, days } = groupItineraryForEditor(formData.itineraryBlocks || []);
                                        const typeLabel = (t: string) => (t === 'image' ? '이미지' : t === 'slide' ? '갤러리' : t === 'divider' ? '구분선' : '일정');

                                        const renderEventBody = (block: DetailContentBlock, flatIndex: number, withTitle = true) => {
                                            if (block.type === 'timeline') {
                                                const c = block.content as TimelineContent;
                                                // 제목은 접힌 줄에서 고친다 — 여기는 설명·사진과, 가끔 쓰는 시간·강조 배지·숙소 불러오기
                                                const showMore = withTitle || moreEvents.has(block.id) || !!c.time || !!c.badge;
                                                return (
                                                    <div className="stack ape-gap-sm">
                                                        {withTitle && (
                                                            <AdminTextInput type="text" className="ape-strong" value={c.title || ''} onChange={(e) => updateTimelineInBlock('itinerary', flatIndex, 'title', e.target.value)} placeholder="일정 제목 (예: 자이승 전망대)" />
                                                        )}
                                                        <AdminTextArea value={c.description || ''} onChange={(e) => updateTimelineInBlock('itinerary', flatIndex, 'description', e.target.value)} placeholder="설명 (한두 줄로 짧게)" minRows={c.description && c.description.length > 60 ? 3 : 1} />
                                                        <div className="row ape-photo-row">
                                                            {(c.images || []).map((img, imgIdx) => (
                                                                <div key={imgIdx} className="ape-thumb">
                                                                    <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`일정 사진 ${imgIdx + 1}`} className="ape-thumb-img" />
                                                                    <button type="button" className="adm-ape-thumb-x" onClick={() => removeTimelineBlockImage('itinerary', flatIndex, imgIdx)} aria-label={`일정 사진 ${imgIdx + 1} 삭제`}><IconClose /></button>
                                                                </div>
                                                            ))}
                                                            <label title="사진 추가" className="ape-photo-add">
                                                                <Icon name="add_a_photo" />
                                                                <input type="file" accept="image/*" multiple hidden onChange={(e) => { handleTimelineBlockImages('itinerary', flatIndex, e.target.files); e.target.value = ''; }} />
                                                            </label>
                                                            <div className="ape-grow" />
                                                            <AdminButton size="sm" onClick={() => setSpotPickerForIndex(flatIndex)} title="여행지 관리에서 제목·설명·사진을 불러옵니다" leading={<IconLocation />}>여행지 선택</AdminButton>
                                                            {!showMore && (
                                                                <AdminButton variant="weak" size="sm" onClick={() => toggleEventMore(block.id)} title="시간·강조 배지·숙소 불러오기" leading={<Icon name="tune" />}>더 보기</AdminButton>
                                                            )}
                                                        </div>
                                                        {showMore && (
                                                            <div className="row ape-wrap-row">
                                                                <AdminTextInput type="text" className="ape-w-time-sm" value={c.time || ''} onChange={(e) => updateTimelineInBlock('itinerary', flatIndex, 'time', e.target.value)} placeholder="시간 (선택)" />
                                                                <AdminTextInput type="text" className="ape-grow ape-w-badge" value={c.badge || ''} onChange={(e) => updateTimelineInBlock('itinerary', flatIndex, 'badge', e.target.value)} placeholder="강조 배지 (선택, 예: 환전 / 장보기)" title="넣으면 설명이 배지 달린 강조 박스로 표시됩니다" />
                                                                <AdminButton size="sm" onClick={() => setHotelPickerTarget({ kind: 'timeline', index: flatIndex })} title="등록 숙소에서 정보를 불러옵니다" leading={<Icon name="hotel" />}>숙소 선택</AdminButton>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            }
                                            if (block.type === 'image') {
                                                return (
                                                    <div className="block-img">
                                                        {block.content ? (
                                                            <div className="ape-rel">
                                                                <img src={getOptimizedImageUrl(block.content as string, 'productThumbnail')} alt="일정 이미지" />
                                                                <AdminButton variant="primary" size="sm" onClick={() => updateItineraryBlockContent(flatIndex, '')} className="ape-img-change">변경</AdminButton>
                                                            </div>
                                                        ) : (
                                                            <label className="block-img-empty ape-pointer">
                                                                <Icon name="add_photo_alternate" />이미지 업로드
                                                                <input type="file" accept="image/*" onChange={(e) => { if (e.target.files?.[0]) handleItineraryBlockImageUpload(flatIndex, e.target.files[0]); }} hidden />
                                                            </label>
                                                        )}
                                                    </div>
                                                );
                                            }
                                            if (block.type === 'slide') {
                                                const c = block.content as DetailSlide;
                                                return (
                                                    <div className="stack ape-gap-sm">
                                                        <AdminTextInput type="text" value={c.title || ''} onChange={(e) => updateItinerarySlideInBlock(flatIndex, 'title', e.target.value)} placeholder="갤러리 제목 (선택)" />
                                                        <input type="file" accept="image/*" multiple onChange={(e) => handleItinerarySlideBlockImages(flatIndex, e.target.files)} className="ape-file-input" />
                                                        {c.images?.length > 0 && (
                                                            <div className="row ape-thumb-strip">
                                                                {c.images.map((img, imgIdx) => (
                                                                    <div key={imgIdx} className="ape-thumb">
                                                                        <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`갤러리 ${imgIdx + 1}`} className="ape-thumb-img" />
                                                                        <button type="button" className="adm-ape-thumb-x" onClick={() => removeItinerarySlideBlockImage(flatIndex, imgIdx)}><IconClose /></button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            }
                                            // divider (line)
                                            const dvc = block.content as DividerContent;
                                            return (
                                                <div className="row ape-divider-row">
                                                    <div className="ape-grow">
                                                        <label className="muted ape-mini-label">가로 구분선</label>
                                                        <div className="ape-rule" />
                                                    </div>
                                                    <div className="ape-w-range">
                                                        <label className="muted ape-mini-label" htmlFor={`ape-itinerary-gap-${flatIndex}`}>간격 ({dvc.height}px)</label>
                                                        <AdminSlider id={`ape-itinerary-gap-${flatIndex}`} min={10} max={120} step={10} value={dvc.height} onChange={(height) => updateItineraryBlockContent(flatIndex, { ...dvc, height })} />
                                                    </div>
                                                </div>
                                            );
                                        };

                                        return (
                                            <div className="stack ape-gap-xl">
                                                {pre.length > 0 && (
                                                    <div className="stack ape-pre">
                                                        <div className="row ape-pre-head"><Icon name="info" /><span className="cell-strong ape-caption">일차가 지정되지 않은 기존 항목</span></div>
                                                        <p className="muted ape-micro">DAY를 추가하면 이 항목들은 첫째 날 일정으로 정리할 수 있습니다.</p>
                                                        {pre.map((ev) => (
                                                            <div key={ev.block.id} data-itinerary-block={ev.block.id} className="edit-row ape-event-card">
                                                                <div className="ape-grow">
                                                                    <div className="row ape-block-head"><span className="badge b-gray">{typeLabel(ev.block.type)}</span></div>
                                                                    {renderEventBody(ev.block, ev.flatIndex)}
                                                                </div>
                                                                <AdminIconButton variant="outlined" size="sm" className="is-danger" onClick={() => removeItineraryBlock(ev.flatIndex)} label="삭제"><IconTrash /></AdminIconButton>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {days.length === 0 && (
                                                    <div className="ape-days-empty">
                                                        <Icon name="event_note" />
                                                        <div>등록된 DAY가 없습니다. 아래 버튼으로 첫 일차를 추가하세요.</div>
                                                    </div>
                                                )}

                                                <div className="pa-day-bar">
                                                    <h2>일차 <span>{days.length}</span></h2>
                                                    <span className="pa-day-bar-acts">
                                                        <button type="button" className="adm-pa-link" aria-expanded={itineraryTipsOpen} onClick={() => setItineraryTipsOpen((v) => !v)}>작성 방법 보기</button>
                                                        <button type="button" className="adm-pa-sbtn is-sm" onClick={() => setCollapsedDays(new Set(days.map((d) => d.dayInfo.id)))}>모두 접기</button>
                                                        <button type="button" className="adm-pa-sbtn is-sm" onClick={() => setCollapsedDays(new Set())}>모두 펼치기</button>
                                                    </span>
                                                </div>

                                                {days.map((day, dayIdx) => {
                                                    const dc = day.dayInfo.content as DayInfoContent;
                                                    const collapsed = collapsedDays.has(day.dayInfo.id);
                                                    const showAdv = advancedDays.has(day.dayInfo.id);
                                                    const eventCount = day.events.filter((e) => e.block.type === 'timeline').length;
                                                    const designOpen = designDays.has(day.dayInfo.id);
                                                    return (
                                                        <div key={day.dayInfo.id} data-itinerary-block={day.dayInfo.id} className={`pa-day${collapsed ? ' is-collapsed' : ''}`}>
                                                            {/* Day header */}
                                                            <div className="row pa-day-head">
                                                                <button type="button" className="adm-pa-ibox" onClick={() => toggleDayCollapsed(day.dayInfo.id)} aria-label={collapsed ? '펼치기' : '접기'} aria-expanded={!collapsed}>{collapsed ? <IconChevronDown /> : <IconChevronUp />}</button>
                                                                <span className="pa-day-no">{`${dayIdx + 1}일차`}</span>
                                                                <AdminTextInput type="text" className="ape-day-title ape-strong" value={dc.title || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, title: e.target.value })} placeholder="일정 제목 (예: 울란바토르 → 테를지)" />
                                                                <span className="pa-day-count">일정 {eventCount}개</span>
                                                                <span className="pa-day-acts">
                                                                    <button type="button" className="adm-pa-ibox" aria-label="위로" onClick={() => moveItineraryDay(dayIdx, -1)} disabled={dayIdx === 0}><IconChevronUp /></button>
                                                                    <button type="button" className="adm-pa-ibox" aria-label="아래로" onClick={() => moveItineraryDay(dayIdx, 1)} disabled={dayIdx === days.length - 1}><IconChevronDown /></button>
                                                                <button type="button" className="adm-pa-ibox" aria-label="일차 복제" title="이 일차 복제 (식사·숙소·일정 그대로 복사)" onClick={() => duplicateItineraryDay(dayIdx)}><Icon name="content_copy" /></button>
                                                                <button type="button" className="adm-pa-ibox" aria-label="일차 삭제" onClick={async () => { if (await adminConfirm(`${dc.dayLabel || `${dayIdx + 1}일차`} 전체를 삭제할까요?`)) removeItineraryDay(dayIdx); }}><IconTrash /></button>
                                                                </span>
                                                            </div>

                                                            {!collapsed && (
                                                                <div className="stack pa-day-body">
                                                                    <div className="field-row">
                                                                        <div>
                                                                            <label className="pa-label">날짜 (선택)</label>
                                                                            <AdminTextInput type="text" value={dc.dayDate || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, dayDate: e.target.value })} placeholder="05/26(화)" />
                                                                        </div>
                                                                        <div>
                                                                            <label className="pa-label">주요 일정 요약 (선택)</label>
                                                                            <AdminTextInput type="text" value={dc.description || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, description: e.target.value })} placeholder="대형마트, 테를지 국립공원, 거북바위..." />
                                                                        </div>
                                                                    </div>

                                                                    <div>
                                                                        <label className="pa-label">식사</label>
                                                                        <div className="ape-meal-grid">
                                                                            <AdminTextInput className="ape-mini" leading="조식" value={dc.meals?.breakfast || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, meals: { ...dc.meals, breakfast: e.target.value } })} placeholder="호텔식" />
                                                                            <AdminTextInput className="ape-mini" leading="중식" value={dc.meals?.lunch || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, meals: { ...dc.meals, lunch: e.target.value } })} placeholder="현지식" />
                                                                            <AdminTextInput className="ape-mini" leading="석식" value={dc.meals?.dinner || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, meals: { ...dc.meals, dinner: e.target.value } })} placeholder="캠프식" />
                                                                        </div>
                                                                    </div>

                                                                    <div>
                                                                        <div className="row ape-label-row">
                                                                            <label className="pa-label">숙소</label>
                                                                            <div className="spacer ape-grow" />
                                                                            <AdminButton size="sm" onClick={() => setHotelPickerForIndex(day.dayInfoFlatIndex)} leading={<Icon name="hotel" />}>등록 숙소 선택</AdminButton>
                                                                        </div>
                                                                        <AdminTextInput className="ape-mini" leading={<Icon name="hotel" className="ape-ico-sm" />}
                                                                            value={dc.accommodation || ''} onChange={(e) => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, accommodation: e.target.value, accommodationHotelId: undefined })} placeholder="숙소명을 입력하거나 등록 숙소에서 선택" />
                                                                        {dc.accommodationHotelId && (
                                                                            <div className="row ape-linked"><Icon name="link" className="ape-ico-sm" />등록 숙소와 연결되었습니다. 직접 입력하면 연결이 해제됩니다.</div>
                                                                        )}
                                                                    </div>

                                                                    <div className="ape-day-sec">
                                                                        {/* 비워 두면 일정 사진으로 자동 채워지는 칸이라 평소에는 접어 둔다 */}
                                                                        <button type="button" className="adm-ape-disclosure" data-day-design-toggle onClick={() => toggleDayDesign(day.dayInfo.id)} aria-expanded={designOpen}>
                                                                            <Icon name="photo_library" />
                                                                            <span className="cell-strong ape-caption">디자인 사진</span>
                                                                            <span className="muted ape-micro">{dc.heroImage || (dc.galleryImages || []).length ? `배경 ${dc.heroImage ? 1 : 0}장 · 상단 ${(dc.galleryImages || []).length}장` : '비워 두면 일정 사진으로 자동'}</span>
                                                                            <span className="ape-grow" />
                                                                            {designOpen ? <IconChevronUp /> : <IconChevronDown />}
                                                                        </button>
                                                                        {designOpen && <p className="muted ape-micro ape-design-note">히어로 배경 1장 + 카드 상단 사진 최대 5장. 비워 두면 이 일차의 일정 사진에서 자동으로 채워집니다.</p>}
                                                                        <div className={`ape-design-grid${designOpen ? '' : ' is-closed'}`}>
                                                                            <div>
                                                                                <div className="muted ape-micro ape-sub-label">히어로 배경</div>
                                                                                <label title={dc.heroImage ? '사진 변경' : '사진 업로드'} className={`ape-hero${dc.heroImage ? ' has-image' : ''}`}>
                                                                                    {dc.heroImage
                                                                                        ? <img src={getOptimizedImageUrl(dc.heroImage, 'productThumbnail')} alt="히어로" />
                                                                                        : <span className="ape-hero-empty"><Icon name="add_a_photo" /></span>}
                                                                                    <input type="file" accept="image/*" hidden onChange={(e) => { handleDayInfoDesignImages(day.dayInfoFlatIndex, 'hero', e.target.files); e.target.value = ''; }} />
                                                                                </label>
                                                                                {dc.heroImage && (
                                                                                    <AdminButton size="sm" className="ape-hero-remove" onClick={() => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, heroImage: undefined })}>제거</AdminButton>
                                                                                )}
                                                                            </div>
                                                                            <div className="ape-gallery">
                                                                                <div className="muted ape-micro ape-sub-label">카드 상단 사진 ({(dc.galleryImages || []).length}/5) — 2열 배치, 홀수 장이면 마지막이 와이드</div>
                                                                                <div className="row ape-photo-row">
                                                                                    {(dc.galleryImages || []).map((img, gi) => (
                                                                                        <div key={gi} className="ape-thumb">
                                                                                            <img src={getOptimizedImageUrl(img, 'productThumbnail')} alt={`상단 사진 ${gi + 1}`} className="ape-thumb-img is-md" />
                                                                                            <button type="button" className="adm-ape-thumb-x" onClick={() => updateItineraryBlockContent(day.dayInfoFlatIndex, { ...dc, galleryImages: (dc.galleryImages || []).filter((_, k) => k !== gi) })}><IconClose /></button>
                                                                                        </div>
                                                                                    ))}
                                                                                    {(dc.galleryImages || []).length < 5 && (
                                                                                        <label title="사진 추가" className="ape-photo-add is-md">
                                                                                            <Icon name="add_a_photo" />
                                                                                            <input type="file" accept="image/*" multiple hidden onChange={(e) => { handleDayInfoDesignImages(day.dayInfoFlatIndex, 'gallery', e.target.files); e.target.value = ''; }} />
                                                                                        </label>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="ape-day-sec">
                                                                        <span className="pa-ev-label"><b>주요 일정</b><span>{day.events.length}개 · 끌어서 순서 변경</span></span>
                                                                        <div className="pa-ev-box">
                                                                        {day.events.length === 0 && (
                                                                            <p className="muted ape-events-empty">등록된 일정이 없어요. 아래 ‘일정 항목 추가’로 넣어 주세요.</p>
                                                                        )}
                                                                        <ol className="pa-ev-list">
                                                                            {day.events.map((ev, evIdx) => {
                                                                                // 이미지·갤러리·구분선은 기존 카드 그대로 (일정 항목과 섞인 순서를 유지한다)
                                                                                if (ev.block.type !== 'timeline') return (
                                                                                <li key={ev.block.id} data-itinerary-block={ev.block.id} className="edit-row ape-event-card">
                                                                                    <div className="ape-move">
                                                                                        <AdminIconButton size="sm" label="위로" onClick={() => moveItineraryEvent(dayIdx, evIdx, -1)} disabled={evIdx === 0}><IconChevronUp /></AdminIconButton>
                                                                                        <AdminIconButton size="sm" label="아래로" onClick={() => moveItineraryEvent(dayIdx, evIdx, 1)} disabled={evIdx === day.events.length - 1}><IconChevronDown /></AdminIconButton>
                                                                                    </div>
                                                                                    <div className="ape-grow">
                                                                                        <div className="row ape-block-head"><span className="badge b-gray">{typeLabel(ev.block.type)}</span></div>
                                                                                        {renderEventBody(ev.block, ev.flatIndex)}
                                                                                    </div>
                                                                                    <AdminIconButton variant="outlined" size="sm" className="is-danger" onClick={() => removeItineraryEvent(dayIdx, evIdx)} label="삭제"><IconTrash /></AdminIconButton>
                                                                                </li>
                                                                                );
                                                                                // 일정 항목: 평소에는 한 줄(사진·시간·제목·설명 요약), 누른 항목만 아래로 펼친다
                                                                                const tc = ev.block.content as TimelineContent;
                                                                                const open = openEvents.has(ev.block.id);
                                                                                const photos = (tc.images || []).filter(Boolean);
                                                                                return (
                                                                                    <li key={ev.block.id} data-itinerary-block={ev.block.id} data-event-row={open ? 'open' : 'closed'}
                                                                                        className={`pa-ev${open ? ' is-open' : ''}${dragEvent?.day === dayIdx && dragEvent.from === evIdx ? ' is-dragging' : ''}${dragEvent?.day === dayIdx && dragEvent.over === evIdx && dragEvent.from !== evIdx ? ' is-drop' : ''}`}
                                                                                        draggable={!open}
                                                                                        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(evIdx)); setDragEvent({ day: dayIdx, from: evIdx, over: evIdx }); }}
                                                                                        onDragOver={(e) => { if (dragEvent?.day !== dayIdx) return; e.preventDefault(); if (dragEvent.over !== evIdx) setDragEvent({ ...dragEvent, over: evIdx }); }}
                                                                                        onDrop={(e) => { e.preventDefault(); if (dragEvent?.day === dayIdx && dragEvent.from !== evIdx) dragItineraryEvent(dayIdx, dragEvent.from, evIdx); setDragEvent(null); }}
                                                                                        onDragEnd={() => setDragEvent(null)}>
                                                                                        <div className="pa-ev-line">
                                                                                            <span className="pa-ev-grip" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg></span>
                                                                                            <span className={`pa-ev-no${evIdx === 0 ? ' is-first' : ''}${evIdx === day.events.length - 1 ? ' is-last' : ''}`}><span>{evIdx + 1}</span></span>
                                                                                            <button type="button" className={`adm-pa-ev-photo${photos.length ? ' has-photo' : ''}`} onClick={() => toggleEventOpen(ev.block.id)} title={photos.length ? `사진 ${photos.length}장` : '사진 추가'} aria-label={photos.length ? `사진 ${photos.length}장` : '사진 추가'}>
                                                                                                {photos.length ? <img src={getOptimizedImageUrl(photos[0], 'productThumbnail')} alt="" /> : <IconImage />}
                                                                                                {photos.length > 0 && <span>{photos.length}</span>}
                                                                                            </button>
                                                                                            <span className="pa-ev-text" onClick={() => toggleEventOpen(ev.block.id)}>
                                                                                                <strong>{tc.time ? <em>{tc.time}</em> : null}{tc.title || '제목 없음'}</strong>
                                                                                                <span className={tc.badge || tc.description ? '' : 'is-empty'}>{tc.badge ? `[${tc.badge}] ` : ''}{tc.description || (tc.badge ? '' : '설명 없음 · 눌러서 추가')}</span>
                                                                                            </span>
                                                                                            <button type="button" className="adm-pa-ibox" onClick={() => toggleEventOpen(ev.block.id)} aria-label={open ? '접기' : '항목 수정'} aria-expanded={open}>{open ? <IconChevronUp /> : <IconPencil />}</button>
                                                                                            <button type="button" className="adm-pa-ibox" onClick={() => removeItineraryEvent(dayIdx, evIdx)} aria-label="항목 삭제"><IconTrash /></button>
                                                                                        </div>
                                                                                        {open && <div className="ape-event-body">{renderEventBody(ev.block, ev.flatIndex, true)}</div>}
                                                                                    </li>
                                                                                );
                                                                            })}
                                                                        </ol>
                                                                        </div>

                                                                        <div className="pa-ev-add">
                                                                            <button type="button" className="adm-pa-dashed" onClick={() => addItineraryEvent(dayIdx, 'timeline')}><IconPlus />일정 항목 추가</button>
                                                                            <button type="button" className="adm-pa-sbtn is-44" aria-expanded={showAdv} onClick={() => toggleDayAdvanced(day.dayInfo.id)}><IconImages />이미지·갤러리·구분선</button>
                                                                        </div>
                                                                        <div className="ape-adv">
                                                                            {showAdv && (
                                                                                <div className="row ape-adv-chips">
                                                                                    <AdminChip onClick={() => addItineraryEvent(dayIdx, 'image')} leading={<Icon name="image" />}>이미지 1장</AdminChip>
                                                                                    <AdminChip onClick={() => addItineraryEvent(dayIdx, 'slide')} leading={<Icon name="view_carousel" />}>갤러리</AdminChip>
                                                                                    <AdminChip onClick={() => addItineraryEvent(dayIdx, 'divider')} leading={<Icon name="horizontal_rule" />}>구분선</AdminChip>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}

                                                <button type="button" className="adm-pa-dashed is-day" onClick={addItineraryDay}><IconPlus />일차 추가</button>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>
                        )}
                        {/* Options Tab */}
                        {currentTab === 'options' && (
                            <div className="stack ape-narrow">
                                {/* 인원별 가격 — 디자인 ‘상품 수정 · 가격/옵션’: 현지 결제는 1인 총가격 − 예약금(자동), 인원 합계 = 인원 × 1인 총가격 */}
                                <section className="pa-osec" aria-label="인원별 가격">
                                    <div className="pa-osec-head">
                                        <div className="pa-osec-title"><span className="pa-start-ico"><Icon name="groups" /></span><div><h2>인원별 가격</h2><p>1인 총가격과 예약금을 입력하면 현지 결제 금액은 자동으로 계산돼요.</p></div></div>
                                        <div className="pa-deposit-bulk">
                                            <span>예약금 일괄</span>
                                            <AdminTextInput type="text" inputMode="numeric" aria-label="예약금 일괄 금액" className="pa-oinput pa-deposit-input" trailing="원" value={money(bulkDeposit)} onChange={(e) => setBulkDeposit(parseMoney(e.target.value))} />
                                            <button type="button" className="adm-pa-sbtn" disabled={!bulkDeposit || !(formData.pricingOptions || []).length} onClick={applyBulkDeposit}>적용</button>
                                        </div>
                                    </div>
                                    <div className="pa-price-grid pa-price-head"><span>인원</span><span>1인 총가격</span><span>예약금</span><span>현지 결제 (자동)</span><span>인원 합계 (자동)</span><span /></div>
                                    <div className="pa-price-box">
                                        {(formData.pricingOptions || []).map((option, index) => {
                                            const total = Number(option.pricePerPerson) || 0;
                                            const deposit = Number(option.depositPerPerson) || 0;
                                            const local = Number(option.localPaymentPerPerson) || 0;
                                            const prev = index > 0 ? (formData.pricingOptions || [])[index - 1] : null;
                                            const warn = prev && total > (Number(prev.pricePerPerson) || 0) ? `${prev.people}명(${(Number(prev.pricePerPerson) || 0).toLocaleString('ko-KR')}원)보다 1인 가격이 높아요. 확인해 주세요.`
                                                : deposit > total && total > 0 ? '예약금이 1인 총가격보다 커요.'
                                                : total > 0 && local !== Math.max(0, total - deposit) ? '현지 결제가 1인 총가격 − 예약금과 달라요. 총가격이나 예약금을 다시 입력하면 맞춰져요.' : '';
                                            return (
                                                <div key={index} className={`pa-price-row${warn ? ' is-warn' : ''}`}>
                                                    <div className="pa-price-grid">
                                                        <AdminTextInput className="pa-oinput" type="text" inputMode="numeric" aria-label="인원" value={option.people ? String(option.people) : ''} onChange={(e) => updatePricingOption(index, 'people', parseMoney(e.target.value))} trailing="명" />
                                                        <AdminTextInput className="pa-oinput" type="text" inputMode="numeric" aria-label="1인 총가격" value={money(total)} onChange={(e) => updatePricingMoney(index, 'pricePerPerson', parseMoney(e.target.value))} trailing="원" />
                                                        <AdminTextInput className="pa-oinput" type="text" inputMode="numeric" aria-label="예약금" value={money(deposit)} onChange={(e) => updatePricingMoney(index, 'depositPerPerson', parseMoney(e.target.value))} trailing="원" />
                                                        <span className="pa-price-auto">{local.toLocaleString('ko-KR')}원</span>
                                                        <span className="pa-price-sum">{total > 0 && total === minTierPrice && <em>최저 1인</em>}<span>{(total * (Number(option.people) || 0)).toLocaleString('ko-KR')}원</span></span>
                                                        <button type="button" className="adm-pa-ibox" aria-label="인원 옵션 삭제" onClick={() => removePricingOption(index)}><IconTrash /></button>
                                                    </div>
                                                    {warn && <p className="pa-price-warn"><IconInfo />{warn}</p>}
                                                </div>
                                            );
                                        })}
                                        {!(formData.pricingOptions || []).length && <p className="pa-price-empty">등록된 인원 옵션이 없어요. 없으면 상세 페이지의 ‘투어 가격’ 표가 빠져요.</p>}
                                    </div>
                                    <button type="button" className="adm-pa-dashed is-block" onClick={addPricingOption}><IconPlus />인원 옵션 추가</button>
                                </section>

                                {/* 숙소 옵션 */}
                                <section className="pa-osec pa-stay-options" aria-labelledby="pa-stay-title">
                                    <div className="pa-osec-head">
                                        <div className="pa-osec-title"><span className="pa-start-ico"><DashboardIcon name="lc-bed" size={18} /></span><div><h2><span id="pa-stay-title">숙소 옵션</span></h2><p>숙소 등급 변경처럼 추가 요금을 받는 선택 옵션이에요.</p></div></div>
                                        <span className="pa-osec-meta" aria-live="polite">옵션 {stays.length}개</span>
                                    </div>
                                    {stays.length > 0 && (
                                        <div className="stack ape-gap-md pa-opt-list">
                                            {stays.map((option, index) => (
                                                <div className="edit-row pa-stay-card" key={option.id}>
                                                    <div className="pa-stay-head">
                                                        <label htmlFor={`pa-stay-name-${index}`}>숙소 {index + 1}</label>
                                                        <AdminRadio className="pa-stay-default" size="sm" name="pa-default-stay" checked={!!option.isDefault}
                                                            aria-label={`숙소 ${index + 1} 기본 옵션`} label="기본 숙소" onChange={() => setDefaultAccommodation(option.id)} />
                                                        <button type="button" className="adm-pa-ibox" onClick={() => removeAccommodationOption(option.id)} aria-label={`숙소 ${index + 1} 삭제`} title="숙소 삭제"><IconTrash /></button>
                                                    </div>
                                                    <div className="pa-stay-fields">
                                                        <AdminTextInput id={`pa-stay-name-${index}`} className="pa-oinput is-left" value={option.name} placeholder="숙소명 (예: 스탠다드 게르)"
                                                            onChange={e => updateAccommodationOption(option.id, { name: e.target.value })} />
                                                        <AdminTextInput className="pa-oinput" type="text" inputMode="numeric" leading="차액" trailing="원" aria-label={`숙소 ${index + 1} 추가·할인 금액`} value={option.priceModifier ? option.priceModifier.toLocaleString('ko-KR') : ''}
                                                            onChange={e => { const raw = e.target.value.trim(); const n = parseMoney(raw); updateAccommodationOption(option.id, { priceModifier: raw.startsWith('-') ? -n : n }); }} />
                                                    </div>
                                                    <AdminTextInput className="pa-oinput is-left" value={option.description} placeholder="숙소 설명 (선택)" aria-label={`숙소 ${index + 1} 설명`}
                                                        onChange={e => updateAccommodationOption(option.id, { description: e.target.value })} />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <div className={`pa-opt-empty${stays.length ? ' is-add' : ''}`} role="group" aria-label="숙소 옵션 추가">
                                        <span>{stays.length ? '숙소 옵션을 더 넣을 수 있어요.' : '아직 등록된 옵션이 없어요.'}</span>
                                        <span className="pa-opt-acts">
                                            <AdminSelect className="pa-start-select" aria-label="추가할 개수" value={String(stayAddCount)} onChange={(value) => setStayAddCount(Number(value))} options={[1, 2, 3].map((n) => ({ value: String(n), label: `${n}개` }))} />
                                            <button type="button" className="adm-pa-sbtn" onClick={() => addAccommodationOptions(stayAddCount)}><IconPlus />숙소 옵션 추가</button>
                                        </span>
                                    </div>
                                </section>

                                {/* 차량 옵션 */}
                                <section className="pa-osec">
                                    <div className="pa-osec-head">
                                        <div className="pa-osec-title"><span className="pa-start-ico"><Icon name="directions_car" /></span><div><h2>차량 옵션</h2><p>고객이 고를 수 있는 차량이에요. 기본 차량 1개는 꼭 선택해야 해요.</p></div></div>
                                        <span className="pa-osec-meta">기본 1개 선택</span>
                                    </div>
                                    {(formData.vehicleOptions || []).length > 0 && (
                                        <div className="stack ape-gap-md pa-opt-list">
                                            {formData.vehicleOptions?.map((option, index) => (
                                                <div className="edit-row pa-stay-card" key={index}>
                                                    <div className="pa-stay-head">
                                                        <span>차량 {index + 1}</span>
                                                        <AdminRadio className="pa-stay-default" size="sm" name="pa-default-vehicle" checked={!!option.isDefault}
                                                            aria-label={`차량 ${index + 1} 기본 옵션`} label="기본 차량" onChange={() => updateVehicleOption(index, 'isDefault', true)} />
                                                        <button type="button" className="adm-pa-ibox" onClick={() => removeVehicleOption(index)} aria-label={`차량 ${index + 1} 삭제`}><IconTrash /></button>
                                                    </div>
                                                    <div className="pa-stay-fields">
                                                        <AdminTextInput type="text" className="pa-oinput is-left" value={option.name} onChange={(e) => updateVehicleOption(index, 'name', e.target.value)} placeholder="옵션명 (예: 스타렉스)" />
                                                        <AdminTextInput className="pa-oinput" type="text" inputMode="numeric" leading="+" trailing="원" aria-label={`차량 ${index + 1} 추가 금액`} value={option.priceModifier ? option.priceModifier.toLocaleString('ko-KR') : ''} onChange={(e) => updateVehicleOption(index, 'priceModifier', parseMoney(e.target.value))} placeholder="0" />
                                                    </div>
                                                    <AdminTextInput type="text" className="pa-oinput is-left" value={option.description} onChange={(e) => updateVehicleOption(index, 'description', e.target.value)} placeholder="옵션 설명" />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <div className={`pa-opt-empty${(formData.vehicleOptions || []).length ? ' is-add' : ''}`}>
                                        <span>{(formData.vehicleOptions || []).length ? '차량 옵션을 더 넣을 수 있어요.' : '아직 등록된 옵션이 없어요.'}</span>
                                        <button type="button" className="adm-pa-sbtn" onClick={addVehicleOption}><IconPlus />차량 옵션 추가</button>
                                    </div>
                                </section>
                            </div>
                        )}
                        {currentTab === 'includes' && (
                            <div className="pa-terms-grid">
                                {(['included', 'excluded'] as const).map(kind => (
                                    <ProductTermsChecklist key={kind} kind={kind} selected={formData[kind] ?? []}
                                        onChange={items => setFormData(current => ({ ...current, [kind]: items }))} />
                                ))}
                            </div>
                        )}

                        {currentTab === 'notice' && (
                            <ProductNoticeEditor blocks={formData.detailBlocks || []} />
                        )}

                        {currentTab === 'faq' && (
                            <ProductFaqEditor faqs={formData.faqs || []} blocks={formData.detailBlocks || []}
                                onChange={(faqs) => setFormData((current) => ({ ...current, faqs }))} />
                        )}
                    </div>

                    </fieldset>
                </form>
                </div>
                {asideTab === 'spots' ? (
                    <div className="pa-aside">
                        <ProductSpotsAside value={formData.representativeSpots || []} onChange={representativeSpots => setFormData(current => ({ ...current, representativeSpots }))} />
                    </div>
                ) : asideTab && (
                    <div className="pa-aside">
                        <ProductEditorAside tab={asideTab} form={formData} requiredChecks={requiredChecks} onFocusDay={focusItineraryDay}
                            onRemoveSpot={(i) => setFormData({ ...formData, representativeSpots: (formData.representativeSpots || []).filter((_, idx) => idx !== i) })} />
                    </div>
                )}
                </div>

                {/* Footer — 화면 폭 끝까지 붙는 저장 띠(디자인) */}
                <div className="pa-savebar"><div className="pa-savebar-in">
                    <span className="pa-save-note">{saveNote}</span>
                    <div className="pa-save-acts">
                        <AdminButton size="lg" onClick={closeEditor} disabled={busy}>취소</AdminButton>
                        <AdminButton size="lg" type="submit" form="pa-product-form" variant="primary" disabled={locked} leading={<IconCheck />}>{saving ? '저장 중…' : '상품 저장'}</AdminButton>
                    </div>
                </div></div>

                {/* Master pickers — open from either dayInfo or timeline buttons. */}
                <HotelPickerModal
                    open={hotelPickerTarget != null}
                    onPick={handleHotelPick}
                    onClose={() => setHotelPickerTarget(null)}
                />
                <CourseImportModal
                    open={courseImportOpen}
                    packageType={formData.packageType ?? null}
                    onPick={importCourseBlocks}
                    onClose={() => setCourseImportOpen(false)}
                />
                <ItineraryImportModal
                    open={itineraryImportOpen}
                    currentProductId={product?.id}
                    onPick={importItineraryFrom}
                    onClose={() => setItineraryImportOpen(false)}
                />
                <TouristSpotPickerModal
                    open={spotPickerForIndex != null}
                    onPick={handleSpotPick}
                    onClose={() => setSpotPickerForIndex(null)}
                />
        </div>
    );
};

// ============================================================================
// Itinerary Quick Actions — bulk image upload zone + N-day skeleton macro.
// Lives at the top of the "일정" tab so adding many photos or stamping out a
// multi-day skeleton is one click away instead of a clicking marathon.
// ============================================================================
interface ItineraryQuickActionsProps {
    onBulkImages: (files: File[]) => void | Promise<void>;
    onSkeleton: (days: number) => void;
    onImport: () => void;
    onImportCourse: () => void;
    uploading: boolean;
    progress: { done: number; total: number } | null;
}

const ItineraryQuickActions: React.FC<ItineraryQuickActionsProps> = ({
    onBulkImages,
    onSkeleton,
    onImport,
    onImportCourse,
    uploading,
    progress,
}) => {
    const [drag, setDrag] = useState(false);
    const [skeletonDays, setSkeletonDays] = useState<number>(7);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFiles = (fileList: FileList | null) => {
        if (!fileList) return;
        const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
        if (files.length === 0) return;
        onBulkImages(files);
    };

    return (
        <section className="pa-start" aria-label="일정표 만들기">
            <h2 className="pa-start-title">일정표 만들기</h2>
            <p className="pa-start-desc">코스나 다른 상품에서 가져오거나, 빈 일차를 만들어 직접 적어요.</p>
            <div className="pa-start-grid">
                <div className="pa-start-card">
                    <div className="pa-start-top"><span className="pa-start-ico"><Icon name="route" /></span><span className="pa-start-text"><b>코스에서 불러오기</b><span>견적 관리의 코스를 고르면 일차별 일정·식사·숙소와 대표 명소를 함께 불러와요.</span></span></div>
                    <div className="pa-start-acts"><button type="button" className="adm-pa-sbtn is-dark" onClick={onImportCourse} data-course-import-open>코스 선택</button></div>
                </div>
                <div className="pa-start-card">
                    <div className="pa-start-top"><span className="pa-start-ico"><Icon name="content_copy" /></span><span className="pa-start-text"><b>일정표 불러오기</b><span>기존 상품의 일정표를 사진·내용 그대로 가져와요. 가져온 뒤 이 상품에 맞게 고치면 돼요.</span></span></div>
                    <div className="pa-start-acts"><button type="button" className="adm-pa-sbtn" onClick={onImport}>불러오기</button></div>
                </div>
                <div className="pa-start-card">
                    <div className="pa-start-top"><span className="pa-start-ico"><Icon name="calendar_view_day" /></span><span className="pa-start-text"><b>N일 일정 골격 만들기</b><span>1일차 ~ N일차 헤더를 한 번에 만들어요. 각 날짜는 펼쳐서 채워요.</span></span></div>
                    <div className="pa-start-acts">
                        <AdminSelect className="pa-start-select" aria-label="일수" value={String(skeletonDays)} onChange={(value) => setSkeletonDays(Number(value))}
                            options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15].map((n) => ({ value: String(n), label: `${n}일` }))} />
                        <button type="button" className="adm-pa-sbtn" onClick={() => onSkeleton(skeletonDays)}>생성</button>
                    </div>
                </div>
                <div className={`pa-start-card is-drop${drag ? ' is-drag' : ''}${uploading ? ' is-busy' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); if (!uploading) setDrag(true); }}
                    onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDrag(false); }}
                    onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setDrag(false); if (uploading) return; handleFiles(e.dataTransfer.files); }}>
                    <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }} />
                    <div className="pa-start-top"><span className="pa-start-ico"><Icon name={uploading ? 'hourglass_top' : 'cloud_upload'} /></span><span className="pa-start-text"><b>{uploading ? `올리는 중… ${progress ? `${progress.done} / ${progress.total}` : ''}` : '사진 한 번에 올리기'}</b><span>여러 장을 끌어다 놓거나 선택하면 각 사진이 일정 끝에 항목으로 추가돼요.</span></span></div>
                    <div className="pa-start-acts"><button type="button" className="adm-pa-sbtn" disabled={uploading} onClick={() => fileInputRef.current?.click()}>사진 선택</button></div>
                </div>
            </div>
        </section>
    );
};
