import React, { useState, useEffect, useMemo, useRef } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import '../styles/magazineBody.css';
import { api } from '../lib/api';
import { uploadImage } from '../utils/upload';
import { AdminLayout } from '../components/admin/AdminLayout';
import { SimpleSlider } from '../components/ui/SimpleSlider';
import { isPublishedMagazine } from '../constants/seo';
import { useBlocker } from 'react-router-dom';
import { useUser } from '../contexts/UserContext';
import { magazineDraftFingerprint, readMagazineDraft, writeMagazineDraft, removeMagazineDraft, type MagazineDraftScope, type MagazineDraftRead, type MagazineDraftResult, type MagazineDraftForm } from '../utils/adminMagazineDraft';
import './AdminContentManage.css';
import './AdminMagazineManage.css';
import './AdminMagazineDesign.css';
import { adminConfirm, adminNotify } from '../components/admin/ui/adminFeedback';
import {
    AdminButton, AdminDialog, AdminEmpty, AdminError, AdminField, AdminIconButton, AdminLoading, AdminMessage,
    AdminSearch, AdminSegmented, AdminSelect, AdminTextArea, AdminTextInput, IconPlus,
    IconBook, IconChevronDown, IconChevronLeft, IconChevronUp, IconImage, IconPencil, IconPerson, IconTrash, IconWrite,
} from '../components/admin/ui';
import { adminConfirmLeave } from '../components/admin/ui/adminLeaveConfirm';
import { MagazineImageSizer } from '../components/admin/magazine/MagazineImageSizer';
import { embeddedImageCount, uploadEmbeddedImages } from '../components/admin/magazine/embeddedImages';

interface Magazine {
    id: string;
    title: string;
    description: string;
    content: string;
    category: string;
    image: string;
    tag?: string;
    author?: string;
    authorImage?: string;
    isFeatured: boolean;
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface MagazineCategory {
    id: string;
    name: string;
    order: number;
    isActive: boolean;
    type: string;
}
const magazineFromApi = (m: any): Magazine => ({ id: m.id, title: m.title || '', description: m.subtitle || m.description || '', content: m.content || '',
    category: m.category || '', image: m.thumbnail || m.image || '', tag: m.tag || '', author: m.author || '', authorImage: m.author_image || m.authorImage || '',
    isFeatured: !!m.is_featured, isActive: isPublishedMagazine(m), order: Number(m.order) || 0, createdAt: m.created_at, updatedAt: m.updated_at });

// Custom Blot Definitions
const BlockEmbed = ReactQuill.Quill.import('blots/block/embed') as any;

class DividerBlot extends BlockEmbed {
    static create() {
        const node = super.create();
        return node;
    }
}
// @ts-ignore
DividerBlot.blotName = 'divider';
// @ts-ignore
DividerBlot.tagName = 'hr';

class SliderBlot extends BlockEmbed {
    static create(value: string) {
        const node = super.create();
        node.setAttribute('class', 'magazine-slider');
        node.setAttribute('data-images', value);

        // Container
        const container = document.createElement('div');
        container.className = 'mg-blot is-slider';

        // Remove Button
        const removeBtn = document.createElement('div');
        const removeBtnIcon = document.createElement('span');
        removeBtnIcon.className = 'material-symbols-outlined';
        removeBtnIcon.textContent = 'close';
        removeBtn.appendChild(removeBtnIcon);
        removeBtn.className = 'mg-blot-remove';

        // Add click listener to remove the blot
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent editor selection
            // Find the closest ql-editor to trigger an update if needed, but removing the node is usually enough for key events.
            // However, to be safe with ReactQuill, we just remove the DOM node.
            // Quill's MutationObserver will handle the deletion.
            node.remove();
        });

        // Content
        const images = value.split(',').filter(url => /^https?:\/\//.test(url.trim()));
        const content = document.createElement('div');

        const label = document.createElement('div');
        label.className = 'mg-blot-label';
        const labelIcon = document.createElement('span');
        labelIcon.className = 'material-symbols-outlined';
        labelIcon.textContent = 'photo_library';
        const labelText = document.createElement('span');
        labelText.textContent = `이미지 슬라이더 (${images.length}장)`;
        label.appendChild(labelIcon);
        label.appendChild(labelText);

        const thumbnails = document.createElement('div');
        thumbnails.className = 'mg-blot-thumbs';
        images.forEach(url => {
            const img = document.createElement('img');
            img.src = url.trim();
            thumbnails.appendChild(img);
        });

        content.appendChild(label);
        content.appendChild(thumbnails);

        container.appendChild(removeBtn);
        container.appendChild(content);
        node.appendChild(container);

        node.contentEditable = 'false';
        return node;
    }

    static value(node: HTMLElement) {
        return node.getAttribute('data-images');
    }
}
// @ts-ignore
SliderBlot.blotName = 'slider';
// @ts-ignore
SliderBlot.tagName = 'div';
// @ts-ignore
SliderBlot.className = 'magazine-slider';

// LocationBlot — inline place card embedded in magazine content.
// Stores a JSON payload (URL-encoded) so newlines / special chars in
// `hours` survive HTML attribute serialization round-trips.
class LocationBlot extends BlockEmbed {
    static create(value: string) {
        const node = super.create();
        node.setAttribute('class', 'magazine-location');
        node.setAttribute('data-payload', value);

        let parsed: any = {};
        try { parsed = JSON.parse(decodeURIComponent(value)); } catch { /* ignore */ }

        // Container
        const container = document.createElement('div');
        container.className = 'mg-blot is-location';

        // Remove button
        const removeBtn = document.createElement('div');
        const removeIcon = document.createElement('span');
        removeIcon.className = 'material-symbols-outlined';
        removeIcon.textContent = 'close';
        removeBtn.appendChild(removeIcon);
        removeBtn.className = 'mg-blot-remove';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            node.remove();
        });

        // Header row: pin icon + place name
        const header = document.createElement('div');
        header.className = 'mg-blot-head';
        const pin = document.createElement('span');
        pin.className = 'material-symbols-outlined';
        pin.textContent = 'place';
        const titleEl = document.createElement('div');
        titleEl.className = 'mg-blot-title';
        titleEl.textContent = parsed.name || '(이름 없음)';
        header.appendChild(pin);
        header.appendChild(titleEl);

        // Body: address + extras
        const body = document.createElement('div');
        body.className = 'mg-blot-body';
        if (parsed.address) {
            const addrLine = document.createElement('div');
            addrLine.textContent = `📍 ${parsed.address}`;
            body.appendChild(addrLine);
        }
        if (parsed.phone) {
            const phoneLine = document.createElement('div');
            phoneLine.textContent = `📞 ${parsed.phone}`;
            body.appendChild(phoneLine);
        }
        const extras: string[] = [];
        if (parsed.mapEmbedUrl) extras.push('🗺️ 지도');
        if (parsed.hours) extras.push('🕐 운영시간');
        if (parsed.website) extras.push('🌐 홈페이지');
        if (extras.length > 0) {
            const extraLine = document.createElement('div');
            extraLine.className = 'mg-blot-extra';
            extraLine.textContent = extras.join('  ·  ');
            body.appendChild(extraLine);
        }

        container.appendChild(removeBtn);
        container.appendChild(header);
        container.appendChild(body);
        node.appendChild(container);

        node.contentEditable = 'false';
        return node;
    }

    static value(node: HTMLElement) {
        return node.getAttribute('data-payload');
    }
}
// @ts-ignore
LocationBlot.blotName = 'location';
// @ts-ignore
LocationBlot.tagName = 'div';
// @ts-ignore
LocationBlot.className = 'magazine-location';

// @ts-ignore
ReactQuill.Quill.register(DividerBlot);
// @ts-ignore
ReactQuill.Quill.register(SliderBlot);
// @ts-ignore
ReactQuill.Quill.register(LocationBlot);

// Custom Toolbar Icons
const icons = ReactQuill.Quill.import('ui/icons') as any;
icons['divider'] = '<svg viewBox="0 0 18 18"> <line class="ql-stroke" x1="3" x2="15" y1="9" y2="9"></line> </svg>';
icons['slider'] = '<svg viewBox="0 0 18 18"> <rect class="ql-stroke" height="10" width="12" x="3" y="4"></rect> <circle class="ql-fill" cx="6" cy="7" r="1"></circle> <polyline class="ql-even ql-fill" points="5 12 5 11 7 9 8 10 9.4 8 13.4 12 5 12"></polyline> </svg>';
icons['location'] = '<svg viewBox="0 0 18 18"> <path class="ql-stroke" d="M9,1 C5.5,1 3,3.5 3,7 C3,11 9,17 9,17 C9,17 15,11 15,7 C15,3.5 12.5,1 9,1 Z" fill="none"></path> <circle class="ql-fill" cx="9" cy="7" r="2"></circle> </svg>';


export const AdminMagazineManage: React.FC = () => {
    const { user } = useUser();
    const accountRef = useRef(user?.id); accountRef.current = user?.id;
    const [editorContent, setEditorContent] = useState('');

    const quillRef = useRef<ReactQuill>(null);
    const quillHostRef = useRef<HTMLDivElement>(null);
    const getQuill = React.useCallback(() => quillRef.current?.getEditor(), []);
    const findBlot = React.useCallback((node: Node) => (ReactQuill.Quill as any).find(node) as { format: (name: string, value: string | null) => void } | null, []);
    const savedRange = useRef<ReactQuill.Range | null>(null);

    // Inline location modal state (for embedded LocationBlot)
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
    const [locationModalForm, setLocationModalForm] = useState({
        name: '',
        address: '',
        phone: '',
        website: '',
        mapEmbedUrl: '',
        mapQuery: '',
        hours: '',
    });

    // View Mode: 'list' | 'edit'
    const [viewMode, setViewMode] = useState<'list' | 'edit'>('list');
    const [editingMagazine, setEditingMagazine] = useState<Magazine | null>(null);

    // Tab: 'magazines' | 'categories'
    const [activeTab, setActiveTab] = useState<'magazines' | 'categories'>('magazines');

    // Data State
    const [magazines, setMagazines] = useState<Magazine[]>([]);
    const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
    const [magazineCategories, setMagazineCategories] = useState<MagazineCategory[]>([]);


    // Search & Filter State
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [newCategoryName, setNewCategoryName] = useState('');
    const [categoryBusy, setCategoryBusy] = useState(false);
    const [renaming, setRenaming] = useState<{ id: string; draft: string } | null>(null);
    const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
    const [orderBusy, setOrderBusy] = useState(false);
    const [tagDraft, setTagDraft] = useState('');
    const coverInput = useRef<HTMLInputElement>(null), authorInput = useRef<HTMLInputElement>(null);

    // Form State
    const [formData, setFormData] = useState<Partial<Magazine>>({
        title: '',
        description: '',
        content: '',
        category: '여행 팁',
        image: '',
        tag: '',
        author: '',
        authorImage: '',
        isFeatured: false,
        isActive: false,
        order: 0,
    });
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [recovery, setRecovery] = useState<MagazineDraftRead>({ kind: 'empty' });
    const [draftNotice, setDraftNotice] = useState('');
    const [draftSavedAt, setDraftSavedAt] = useState('');
    const activeRef = useRef(false), mountedRef = useRef(true), savedRef = useRef(false);
    const saveLock = useRef(false), uploadLock = useRef(false), sessionRef = useRef(0);
    const pendingRef = useRef(false), scopeRef = useRef<MagazineDraftScope | null>(null);
    const baselineRef = useRef<MagazineDraftForm>({});
    const revisionRef = useRef<string | undefined>(undefined), storedRef = useRef('');
    const formRef = useRef<MagazineDraftForm>({});
    formRef.current = { ...formData, content: editorContent };
    activeRef.current = viewMode === 'edit';
    const dirty = activeRef.current && magazineDraftFingerprint(formRef.current) !== magazineDraftFingerprint(baselineRef.current);
    const editorLocked = saving || uploading || pendingRef.current || !scopeRef.current || scopeRef.current.userId !== user?.id;
    const flushMagazineDraft = React.useCallback((notify = true): MagazineDraftResult => {
        if (!activeRef.current || savedRef.current || pendingRef.current) return { ok: true };
        const fingerprint = magazineDraftFingerprint(formRef.current), base = magazineDraftFingerprint(baselineRef.current);
        if (fingerprint === base) {
            if (scopeRef.current && revisionRef.current) {
                let removed: MagazineDraftResult;
                try { removed = removeMagazineDraft(window.localStorage, scopeRef.current, revisionRef.current); } catch { removed = { ok: false, error: '이전 매거진 초안을 정리하지 못했습니다.' }; }
                if (!removed.ok) { if (notify && mountedRef.current) setDraftNotice(removed.error); return removed; }
                revisionRef.current = undefined; storedRef.current = '';
                if (notify && mountedRef.current) setDraftSavedAt('');
            }
            return { ok: true };
        }
        if (fingerprint === storedRef.current) return { ok: true };
        if (!scopeRef.current) return { ok: false, error: '관리자 계정 확인 후 매거진 초안을 보관할 수 있습니다.' };
        let result: MagazineDraftResult;
        try { result = writeMagazineDraft(window.localStorage, scopeRef.current, formRef.current, base); }
        catch { result = { ok: false, error: '브라우저 저장소를 사용할 수 없어 매거진 초안을 보관하지 못했습니다.' }; }
        if (result.ok) {
            storedRef.current = fingerprint; revisionRef.current = result.revision || revisionRef.current;
            if (notify && mountedRef.current && result.savedAt) { setDraftSavedAt(result.savedAt); setDraftNotice(''); }
        } else if (notify && mountedRef.current) setDraftNotice(result.error);
        return result;
    }, []);
    const canLeaveEditor = () => {
        if (saveLock.current || uploadLock.current) { setDraftNotice('저장·사진 업로드가 끝난 뒤 이동해 주세요.'); return false; }
        const result = flushMagazineDraft();
        return result.ok || window.confirm(result.error + '\n초안을 보관하지 못한 상태로 이동할까요?');
    };
    const blockedReason = useRef({ busy: false, error: '' });
    const handledNavigation = useRef('');
    const blocker = useBlocker(React.useCallback(({ currentLocation, nextLocation }) => {
        if (!activeRef.current || (currentLocation.pathname === nextLocation.pathname && currentLocation.search === nextLocation.search)) return false;
        const result = flushMagazineDraft();
        blockedReason.current = { busy: saveLock.current || uploadLock.current, error: result.ok ? '' : result.error };
        return blockedReason.current.busy || !result.ok;
    }, [flushMagazineDraft]));
    useEffect(() => {
        if (blocker.state === 'unblocked') { handledNavigation.current = ''; return; }
        if (blocker.state !== 'blocked' || handledNavigation.current === blocker.location.key) return;
        handledNavigation.current = blocker.location.key;
        if (blockedReason.current.busy) { setDraftNotice('저장·사진 업로드가 끝난 뒤 이동해 주세요.'); blocker.reset(); }
        else adminConfirmLeave(blocker, blockedReason.current.error + '\n초안을 보관하지 못한 상태로 이동할까요?');
    }, [blocker]);
    useEffect(() => {
        mountedRef.current = true;
        const unload = (event: BeforeUnloadEvent) => { const result = flushMagazineDraft(false); if (activeRef.current && (saveLock.current || uploadLock.current || !result.ok)) { event.preventDefault(); event.returnValue = ''; } };
        window.addEventListener('beforeunload', unload);
        const pageHide = () => { flushMagazineDraft(false); }; window.addEventListener('pagehide', pageHide);
        return () => { flushMagazineDraft(false); mountedRef.current = false; sessionRef.current++; window.removeEventListener('beforeunload', unload); window.removeEventListener('pagehide', pageHide); };
    }, [flushMagazineDraft]);
    const formFingerprint = magazineDraftFingerprint(formRef.current);
    useEffect(() => { if (viewMode !== 'edit') return; const timer = window.setTimeout(() => flushMagazineDraft(), 650); return () => window.clearTimeout(timer); }, [viewMode, formFingerprint, flushMagazineDraft]);
    const beginEditor = (form: MagazineDraftForm, magazineId: string | null) => {
        if (!user?.id || user.role !== 'admin') { setDraftNotice('관리자 로그인 상태를 확인해 주세요.'); return; }
        sessionRef.current++; savedRef.current = false; storedRef.current = ''; revisionRef.current = undefined;
        baselineRef.current = structuredClone(form); scopeRef.current = { userId: user.id, magazineId };
        let loaded: MagazineDraftRead;
        try { loaded = readMagazineDraft(window.localStorage, scopeRef.current, form); }
        catch { loaded = { kind: 'error', error: '브라우저 저장소에서 매거진 초안을 확인하지 못했습니다.' }; }
        pendingRef.current = loaded.kind !== 'empty'; setRecovery(loaded); setDraftSavedAt(''); setDraftNotice('');
        setFormData(structuredClone(form)); setEditorContent(form.content || ''); setViewMode('edit');
    };
    const discardRecovery = () => {
        if (saveLock.current || uploadLock.current || !scopeRef.current) return;
        let result: MagazineDraftResult;
        try { result = removeMagazineDraft(window.localStorage, scopeRef.current); } catch { result = { ok: false, error: '초안을 삭제하지 못했습니다.' }; }
        if (!result.ok) { setDraftNotice(result.error); return; }
        pendingRef.current = false; storedRef.current = ''; revisionRef.current = undefined; setRecovery({ kind: 'empty' }); setDraftSavedAt(''); setDraftNotice('');
        setFormData(structuredClone(baselineRef.current)); setEditorContent(baselineRef.current.content || '');
    };
    const runUpload = async (work: () => Promise<void>) => {
        if (saveLock.current || uploadLock.current || pendingRef.current || !activeRef.current || scopeRef.current?.userId !== accountRef.current) return;
        uploadLock.current = true; setUploading(true);
        try { await work(); } finally { uploadLock.current = false; if (mountedRef.current) setUploading(false); }
    };

    // 붙여넣거나 끌어다 놓은 사진은 본문에 글자로 들어온다 → 바로 올리고 주소로 바꾼다. 실패하면 저장할 때 다시 올린다.
    const failedEmbeds = useRef(0);
    const handleEditorChange = (html: string, _delta: unknown, source: string) => {
        setEditorContent(html);
        const count = embeddedImageCount(html);
        if (count < failedEmbeds.current) failedEmbeds.current = count;
        if (source !== 'user' || count <= failedEmbeds.current) return;
        const range = quillRef.current?.getEditor().getSelection();
        void runUpload(async () => {
            const session = sessionRef.current;
            try {
                const content = await uploadEmbeddedImages(html, (file) => uploadImage(file, 'magazine-content'));
                if (!mountedRef.current || sessionRef.current !== session || scopeRef.current?.userId !== accountRef.current) return;
                failedEmbeds.current = 0;
                setEditorContent(content);
                if (range) window.setTimeout(() => { if (sessionRef.current === session) quillRef.current?.getEditor().setSelection(range.index, range.length); }, 0);
            } catch (error) {
                console.error('Pasted image upload failed:', error);
                failedEmbeds.current = count;
                adminNotify('붙여넣은 사진을 올리지 못했어요. 저장할 때 다시 올릴게요.');
            }
        });
    };

    // Editor Handlers
    const handleImageHandler = React.useCallback(() => {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();

        input.onchange = async () => {
            const file = input.files?.[0];
            if (file) {
                await runUpload(async () => {
                const session = sessionRef.current;
                try {
                    const url = await uploadImage(file, 'magazine-content');
                    if (!mountedRef.current || sessionRef.current !== session || (scopeRef.current && scopeRef.current.userId !== accountRef.current)) return;
                    const quill = quillRef.current?.getEditor();
                    if (quill) {
                        const range = quill.getSelection();
                        quill.insertEmbed(range?.index || 0, 'image', url);
                    }
                } catch (error) {
                    console.error('Image upload failed:', error);
                    adminNotify('이미지 업로드 실패');
                }
                });
            }
        };
    }, []);

    const handleDivider = () => {
        if (saveLock.current || uploadLock.current || pendingRef.current) return;
        const quill = quillRef.current?.getEditor();
        if (quill) {
            const range = quill.getSelection();
            if (range) {
                quill.insertEmbed(range.index, 'divider', true);
                quill.setSelection(range.index + 1, 0);
            }
        }
    };

    const handleSlider = () => {
        if (saveLock.current || uploadLock.current || pendingRef.current) return;
        const quill = quillRef.current?.getEditor();
        if (quill) {
            // Save current selection before losing focus to file input
            savedRange.current = quill.getSelection();
        }
        const input = document.createElement('input');
        input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
        input.onchange = () => { void handleSliderFiles(Array.from(input.files || [])); };
        input.click();
    };

    const handleSliderFiles = async (files: File[]) => {
        if (files && files.length > 0) {
            await runUpload(async () => {
            const session = sessionRef.current;
            try {
                const uploadedUrls: string[] = [];
                for (let i = 0; i < files.length; i++) {
                    const url = await uploadImage(files[i], 'magazine-slider');
                    uploadedUrls.push(url);
                }

                const quill = quillRef.current?.getEditor();
                if (!mountedRef.current || sessionRef.current !== session || (scopeRef.current && scopeRef.current.userId !== accountRef.current)) return;
                if (quill) {
                    // Use saved selection or fall back to end of document
                    const range = savedRange.current || { index: quill.getLength(), length: 0 };

                    if (range) {
                        if (uploadedUrls.length === 0) {
                            adminNotify('이미지 업로드에 실패했습니다.');
                            return;
                        }

                        const index = range.index;

                        // 1. Insert Custom Slider Blot
                        quill.insertEmbed(index, 'slider', uploadedUrls.join(','));

                        // 2. Insert TWO newlines after the slider to guarantee a new editable paragraph
                        //    First newline closes the embed's block, second creates a fresh <p>
                        quill.insertText(index + 1, '\n\n');

                        // 3. Force focus and move cursor to the new paragraph
                        quill.focus();
                        quill.setSelection(index + 2, 0);
                    }
                }
            } catch (error) {
                console.error('Slider images upload failed:', error);
                adminNotify('슬라이더 이미지 업로드 실패');
            }
            });
        }
    };

    // Open location modal — saves cursor position so we can insert at the right spot
    const handleLocation = () => {
        if (saveLock.current || uploadLock.current || pendingRef.current) return;
        const quill = quillRef.current?.getEditor();
        if (quill) {
            savedRange.current = quill.getSelection();
        }
        setLocationModalForm({
            name: '',
            address: '',
            phone: '',
            website: '',
            mapEmbedUrl: '',
            mapQuery: '',
            hours: '',
        });
        setIsLocationModalOpen(true);
    };

    const insertLocationBlot = () => {
        if (saveLock.current || uploadLock.current || pendingRef.current) return;
        if (!locationModalForm.name && !locationModalForm.address && !locationModalForm.mapEmbedUrl) {
            adminNotify('장소 이름 / 주소 / 지도 임베드 중 하나는 입력해주세요.');
            return;
        }
        const quill = quillRef.current?.getEditor();
        if (!quill) return;

        const range = savedRange.current || { index: quill.getLength(), length: 0 };
        const payload = encodeURIComponent(JSON.stringify(locationModalForm));
        const index = range.index;

        quill.insertEmbed(index, 'location', payload);
        // Insert two newlines so the cursor lands on a fresh paragraph below the block
        quill.insertText(index + 1, '\n\n');
        quill.focus();
        quill.setSelection(index + 2, 0);

        setIsLocationModalOpen(false);
    };

    // Custom Toolbar Options with registered blot names
    const modules = useMemo(() => ({
        uploader: { mimetypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] },
        toolbar: {
            container: [
                [{ header: [1, 2, 3, false] }],
                ['bold', 'italic', 'underline', 'strike', 'blockquote'],
                [{ list: 'ordered' }, { list: 'bullet' }],
                [{ color: [] }, { background: [] }],
                [{ align: [] }],
                ['link', 'image', 'video'],
                ['divider', 'slider', 'location'], // Custom buttons
                ['clean']
            ],
            handlers: {
                image: handleImageHandler,
                divider: handleDivider,
                slider: handleSlider,
                location: handleLocation
            }
        }
    }), [handleImageHandler]);


    // Fetch data from API
    const fetchMagazines = async () => {
        try {
            // 본문은 글을 열 때(handleEdit) 받는다
            const data = await api.magazines.summary();
            if (Array.isArray(data)) {
                setMagazines(data.map((m: any) => ({
                    id: m.id,
                    title: m.title,
                    description: m.subtitle || m.description || '', // Map subtitle
                    content: '',
                    category: m.category,
                    image: m.thumbnail || m.image || '', // Map thumbnail
                    tag: m.tag,
                    author: m.author || '',
                    authorImage: m.author_image || m.authorImage || '',
                    isFeatured: m.is_featured,
                    isActive: isPublishedMagazine(m),
                    order: m.order,
                    createdAt: m.created_at,
                    updatedAt: m.updated_at,
                })));
                setListState('ready');
            } else setListState('error');
        } catch (error) {
            console.error('Error fetching magazines:', error);
            setListState('error');
        }
    };

    const fetchCategories = async () => {
        try {
            const data = await api.categories.list('magazine');
            if (Array.isArray(data)) {
                const magazineCats = data.filter((c: any) => c.type === 'magazine');
                setMagazineCategories(magazineCats.map((c: any) => ({
                    id: c.id,
                    name: c.name,
                    order: c.order,
                    isActive: c.is_active,
                    type: c.type
                })));
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    useEffect(() => {
        fetchMagazines();
        fetchCategories();
    }, []);

    const categories = magazineCategories?.map(c => c.name) || [];

    // Sync default category
    useEffect(() => {
        if (viewMode !== 'edit' && categories.length > 0 && !categories.includes(formData.category || '')) {
            setFormData(prev => ({ ...prev, category: categories[0] }));
        }
    }, [categories, formData.category, viewMode]);

    // Filter Logic
    const filteredMagazines = magazines?.filter(magazine => {
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch = !q || `${magazine.title} ${magazine.description}`.toLowerCase().includes(q);
        const matchesCategory = filterCategory === 'all' || magazine.category === filterCategory;
        const matchesStatus = statusFilter === 'all' || (statusFilter === 'published' ? magazine.isActive : !magazine.isActive);
        return matchesSearch && matchesCategory && matchesStatus;
    });

    // 순서는 거르지 않은 전체 목록에서만 바꾼다. 바꾸면 모든 글에 1부터 차례 번호를 다시 매겨 바뀐 글만 저장한다(새 글은 0 → 맨 앞).
    const isReorderable = searchQuery.trim() === '' && filterCategory === 'all' && statusFilter === 'all';
    const moveMagazine = async (index: number, step: number) => {
        const target = index + step;
        if (orderBusy || !isReorderable || target < 0 || target >= magazines.length) return;
        const list = [...magazines];
        [list[index], list[target]] = [list[target], list[index]];
        const changed = list.map((m, i) => ({ m, order: i + 1 })).filter(({ m, order }) => m.order !== order);
        setOrderBusy(true);
        setMagazines(list.map((m, i) => ({ ...m, order: i + 1 })));
        try {
            for (const { m, order } of changed) await api.magazines.update(m.id, { order });
        } catch (error) {
            adminNotify(`순서를 저장하지 못했어요: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setOrderBusy(false);
            void fetchMagazines();
        }
    };

    const handleImageUpload = async (files: File[]) => {
        const file = files[0];
        if (file) {
            await runUpload(async () => {
            const session = sessionRef.current;
            try {
                const url = await uploadImage(file, 'magazines');
                if (!mountedRef.current || sessionRef.current !== session || (scopeRef.current && scopeRef.current.userId !== accountRef.current)) return;
                setFormData(prev => ({ ...prev, image: url }));
            } catch (error) {
                console.error('Magazine image upload failed:', error);
                adminNotify('이미지 업로드 실패');
            }
            });
        }
    };

    const handleAuthorImageUpload = async (files: File[]) => {
        const file = files[0];
        if (!file) return;
        await runUpload(async () => {
        const session = sessionRef.current;
        try {
            const url = await uploadImage(file, 'magazine-authors');
            if (!mountedRef.current || sessionRef.current !== session || accountRef.current !== user?.id) return;
            setFormData(prev => ({ ...prev, authorImage: url }));
        } catch (error) {
            console.error('Magazine author image upload failed:', error);
            adminNotify('저자 사진 업로드 실패');
        }
        });
    };

    const resetForm = (saved = false) => {
        if (!saved && !canLeaveEditor()) return false;
        sessionRef.current++; activeRef.current = false; scopeRef.current = null; pendingRef.current = false;
        setRecovery({ kind: 'empty' }); setDraftNotice(''); setDraftSavedAt('');
        setFormData({
            title: '',
            description: '',
            content: '',
            category: categories[0] || '여행 팁',
            image: '',
            tag: '',
            author: '',
            authorImage: '',
            isFeatured: false,
            isActive: false,
            order: 0
        });
        setEditorContent('');
        setEditingMagazine(null);
        setViewMode('list');
        return true;
    };

    const handleCreateNew = () => {
        if (!canLeaveEditor()) return;
        setEditingMagazine(null);
        beginEditor({ title: '', description: '', content: '', category: categories[0] || '여행 팁', image: '', tag: '', author: '', authorImage: '', isFeatured: false, isActive: false, order: 0 }, null);
    };

    const handleEdit = async (magazine: Magazine) => {
        if (!canLeaveEditor()) return;
        const session = ++sessionRef.current;
        try {
            const fresh = magazineFromApi(await api.magazines.get(magazine.id));
            if (accountRef.current !== user?.id) return;
            if (!mountedRef.current || sessionRef.current !== session || (scopeRef.current && scopeRef.current.userId !== accountRef.current)) return;
            setEditingMagazine(fresh); beginEditor(fresh, fresh.id);
        } catch { if (mountedRef.current) setDraftNotice('매거진 원본을 불러오지 못했습니다. 목록을 새로고침한 뒤 다시 선택해 주세요.'); }
    };

    const handleDelete = async (id: string) => {
        if (await adminConfirm('정말 삭제하시겠습니까?')) {
            try {
                await api.magazines.delete(id);
                fetchMagazines();
            } catch (error) {
                console.error('Error deleting magazine:', error);
                adminNotify('삭제 중 오류가 발생했습니다.');
            }
        }
    };

    const handleSubmit = async (publish?: boolean) => {
        if (saveLock.current || uploadLock.current || pendingRef.current || !scopeRef.current || scopeRef.current.userId !== user?.id) return;
        if (!formRef.current.title?.trim()) { adminNotify('제목을 입력해주세요.'); return; }
        saveLock.current = true; setSaving(true);
        const session = sessionRef.current;
        const scope = { ...scopeRef.current };
        flushMagazineDraft();
        const ownedRevision = revisionRef.current;
        try {
            if (editingMagazine) {
                const latest = magazineFromApi(await api.magazines.get(editingMagazine.id));
                if (!mountedRef.current || sessionRef.current !== session || accountRef.current !== scope.userId) return;
                if (magazineDraftFingerprint(latest) !== magazineDraftFingerprint(baselineRef.current) && !await adminConfirm('편집 중 서버의 매거진 원본이 변경되었습니다. 현재 작성 내용으로 덮어쓸까요?')) return;
            }
            let content = editorContent;
            if (embeddedImageCount(content)) {
                try { content = await uploadEmbeddedImages(content, (file) => uploadImage(file, 'magazine-content')); }
                catch (error) { throw new Error(`본문 사진을 올리지 못했어요. ${error instanceof Error ? error.message : ''}`.trim()); }
                if (!mountedRef.current || sessionRef.current !== session || accountRef.current !== scope.userId) return;
                setEditorContent(content);
            }

            if (!formData.title?.trim()) {
                adminNotify('제목을 입력해주세요.');
                return;
            }


            const magazineData = {
                title: formData.title || '',
                subtitle: formData.description || '', // Map description to subtitle
                content: content,
                category: formData.category || '여행 팁',
                thumbnail: formData.image || '', // Map image to thumbnail
                tag: formData.tag,
                author: formData.author || '',
                author_image: formData.authorImage || '',
                is_featured: formData.isFeatured || false,
                is_published: publish === undefined ? formData.isActive === true : publish,
                order: editingMagazine ? Number(formData.order) || 0 : 0,
                updated_at: new Date().toISOString()
            };

            if (editingMagazine) {
                await api.magazines.update(editingMagazine.id, magazineData);
            } else {
                await api.magazines.create({
                    ...magazineData,
                    id: crypto.randomUUID(),
                    created_at: new Date().toISOString()
                });
            }

            if (!mountedRef.current || sessionRef.current !== session || (scopeRef.current && scopeRef.current.userId !== accountRef.current)) return;
            savedRef.current = true;
            const removed = ownedRevision ? removeMagazineDraft(window.localStorage, scope, ownedRevision) : { ok: true as const };
            if (!removed.ok) setDraftNotice(removed.error);
            adminNotify(removed.ok ? '저장되었습니다!' : '저장되었습니다. 브라우저 초안 정리에는 실패했습니다.');
            fetchMagazines();
            resetForm(true);
        } catch (error: any) {
            console.error('Error saving magazine:', error);
            adminNotify(`저장 실패: ${error.message || '저장 중 오류가 발생했습니다.'}`);
            flushMagazineDraft();
        } finally { saveLock.current = false; if (mountedRef.current && sessionRef.current === session) setSaving(false); else if (mountedRef.current) setSaving(false); }
    };

    // Update editor content when formData loaded
    useEffect(() => {
        if (viewMode === 'edit' && formData.content) {
            setEditorContent(formData.content);
        }
    }, [viewMode, formData.content]);

    // Category CRUD logic
    const renameCategory = async (cat: MagazineCategory, nextName: string) => {
        const name = nextName.trim();
        if (!name || name === cat.name) { setRenaming(null); return; }
        if (magazineCategories.some(c => c.id !== cat.id && c.name === name)) { adminNotify('이미 같은 이름의 카테고리가 있어요.'); return; }
        if (categoryBusy) return;
        setCategoryBusy(true);
        try {
            await api.categories.update(cat.id, { name });
            const posts = magazines.filter(m => m.category === cat.name);
            for (const post of posts) {
                const raw: any = await api.magazines.get(post.id);
                // PUT은 글 전체를 바꾼다 — 원본 칸을 그대로 두고 카테고리만 바꿔 보낸다
                await api.magazines.update(post.id, { ...raw, category: name, is_published: isPublishedMagazine(raw) });
            }
            setRenaming(null);
            if (filterCategory === cat.name) setFilterCategory(name);
            fetchCategories(); if (posts.length) fetchMagazines();
        } catch (error) {
            adminNotify(`이름을 바꾸지 못했어요: ${error instanceof Error ? error.message : String(error)}`);
        } finally { setCategoryBusy(false); }
    };

    const handleDeleteCategory = async (cat: MagazineCategory) => {
        const count = magazines?.filter(m => m.category === cat.name).length || 0;
        if (count > 0) {
            adminNotify('이 카테고리에 매거진이 있어 삭제할 수 없습니다.');
            return;
        }
        if (await adminConfirm('이 카테고리를 삭제하시겠습니까?')) {
            await api.categories.delete(cat.id);
            fetchCategories();
        }
    };

    const handleToggleCategoryActive = async (cat: MagazineCategory) => {
        await api.categories.update(cat.id, { is_active: !cat.isActive });
        fetchCategories();
    };

    const moveCategoryOrder = async (index: number, direction: 'up' | 'down') => {
        if (!magazineCategories) return;
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= magazineCategories.length) return;

        const current = magazineCategories[index];
        const target = magazineCategories[targetIndex];

        await api.categories.update(current.id, { order: target.order });
        await api.categories.update(target.id, { order: current.order });
        fetchCategories();
    };

    // Quick add from the category tab — same request as the modal; new categories start visible.
    const handleQuickAddCategory = async () => {
        const name = newCategoryName.trim();
        if (!name || categoryBusy) return;
        if (magazineCategories.some(c => c.name === name)) {
            adminNotify('이미 같은 이름의 카테고리가 있습니다.');
            return;
        }
        setCategoryBusy(true);
        try {
            const maxOrder = magazineCategories?.length ? Math.max(...magazineCategories.map(c => c.order)) : 0;
            await api.categories.create({
                id: `mag-cat-${Date.now()}`,
                name,
                is_active: true,
                order: maxOrder + 1,
                type: 'magazine',
                icon: 'article',
                description: ''
            });
            setNewCategoryName('');
            fetchCategories();
        } catch (error) {
            adminNotify(`카테고리 추가 실패: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setCategoryBusy(false);
        }
    };

    const locationDialog = (
        <AdminDialog open={isLocationModalOpen} onClose={() => setIsLocationModalOpen(false)} title="위치 카드 삽입" onSubmit={insertLocationBlot} submitLabel="본문에 삽입">
            <AdminField label="장소 이름">
                {(id) => <AdminTextInput id={id} value={locationModalForm.name} onChange={(e) => setLocationModalForm(prev => ({ ...prev, name: e.target.value }))} placeholder="예: 칭기스칸 박물관" />}
            </AdminField>
            <AdminField label="주소">
                {(id) => <AdminTextArea id={id} minRows={2} value={locationModalForm.address} onChange={(e) => setLocationModalForm(prev => ({ ...prev, address: e.target.value }))} placeholder="Sambuu St, Ulaanbaatar 15141, Mongolia" />}
            </AdminField>
            <div className="mg-two">
                <AdminField label="전화">
                    {(id) => <AdminTextInput id={id} type="tel" value={locationModalForm.phone} onChange={(e) => setLocationModalForm(prev => ({ ...prev, phone: e.target.value }))} placeholder="+976 xxxx xxxx" />}
                </AdminField>
                <AdminField label="홈페이지">
                    {(id) => <AdminTextInput id={id} type="url" value={locationModalForm.website} onChange={(e) => setLocationModalForm(prev => ({ ...prev, website: e.target.value }))} placeholder="https://..." />}
                </AdminField>
            </div>
            <AdminField label="Google 지도 임베드" hint="iframe 코드 또는 src URL">
                {(id, describedBy) => <AdminTextArea id={id} aria-describedby={describedBy} className="mg-mono" minRows={2} value={locationModalForm.mapEmbedUrl} onChange={(e) => setLocationModalForm(prev => ({ ...prev, mapEmbedUrl: e.target.value }))} placeholder='Google 지도 → "공유" → "지도 임베드" → HTML 복사' />}
            </AdminField>
            <AdminField label="길찾기 검색어" hint="좌표 또는 주소">
                {(id, describedBy) => <AdminTextInput id={id} aria-describedby={describedBy} value={locationModalForm.mapQuery} onChange={(e) => setLocationModalForm(prev => ({ ...prev, mapQuery: e.target.value }))} placeholder="47.918,106.917 or place name" />}
            </AdminField>
            <AdminField label="운영시간" hint="요일별 1줄씩">
                {(id, describedBy) => <AdminTextArea id={id} aria-describedby={describedBy} className="mg-mono" minRows={4} value={locationModalForm.hours} onChange={(e) => setLocationModalForm(prev => ({ ...prev, hours: e.target.value }))} placeholder={'월: 09:00 - 17:00\n화: 09:00 - 17:00\n일: 휴무'} />}
            </AdminField>
        </AdminDialog>
    );

    const formatCardDate = (value?: string) => {
        if (!value) return '';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return value.slice(0, 10).replace(/-/g, '.');
        return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
    };
    /** ‘ | ’ 뒤 글은 목록에서 부제로 보인다(디자인 ‘매거진 작성’ 안내) */
    const splitTitle = (title: string) => { const i = title.indexOf('|'); return i < 0 ? [title.trim(), ''] : [title.slice(0, i).trim(), title.slice(i + 1).trim()]; };
    const tagList = (value?: string) => [...new Set((value || '').split(/[,#]/).map(t => t.trim()).filter(Boolean))];
    const setTags = (tags: string[]) => setFormData(prev => ({ ...prev, tag: tags.join(', ') }));
    const addTag = () => { const v = tagDraft.replace(/^#/, '').trim(); setTagDraft(''); if (v && !tagList(formData.tag).includes(v)) setTags([...tagList(formData.tag), v]); };

    const willPublish = !!formData.isActive;
    const wasPublished = !!editingMagazine?.isActive;
    const saveLabel = saving ? '저장 중…' : uploading ? '사진 업로드 중…' : willPublish ? (wasPublished ? '저장하기' : '발행하기') : '임시 저장';
    const switchTab = (tab: 'magazines' | 'categories') => { if (viewMode === 'edit' && !resetForm()) return; setActiveTab(tab); };
    const restoreRecovery = () => {
        if (recovery.kind !== 'draft' || saveLock.current || uploadLock.current) return;
        const restored = recovery.draft; pendingRef.current = false; revisionRef.current = restored.revision; storedRef.current = magazineDraftFingerprint(restored.form);
        setFormData(structuredClone(restored.form)); setEditorContent(restored.form.content || ''); setDraftSavedAt(restored.savedAt); setRecovery({ kind: 'empty' });
    };
    const categoryChips = [...categories, ...[...new Set(magazines.map(m => m.category))].filter(name => name && !categories.includes(name))];
    const publishedCount = magazines.filter(m => m.isActive).length;
    const textLength = editorContent.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim().length;
    const Eye = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>;
    const Cloud = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z" /><path d="M9.5 13.5l2 2 3.5-3.5" /></svg>;
    const Toggle = ({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) => (
        <button type="button" className="adm-mgx-switch" aria-pressed={on} aria-label={label} onClick={onChange}><span /></button>
    );
    const previewUrl = (id: string) => `/travel-guide/${encodeURIComponent(id)}`;

    /* ── 작성 화면 ── */
    if (viewMode === 'edit') {
        const tags = tagList(formData.tag);
        const summary = formData.description || '';
        return (
            <AdminLayout activePage="magazines" title={editingMagazine ? '매거진 수정' : '매거진 작성'} headingInBody>
                <div className="mgx is-edit">
                    <div className="mgx-bar">
                        <AdminButton variant="secondary" className="mgx-back" leading={<IconChevronLeft />} disabled={saving || uploading} onClick={() => resetForm()}>목록</AdminButton>
                        <h1>{editingMagazine ? '매거진 수정' : '매거진 작성'}</h1>
                        <span className="mgx-auto" title="이 브라우저에 관리자별 초안을 자동 보관해요. 사이트 발행·서버 임시 저장과는 별도예요."><Cloud />{draftSavedAt ? '브라우저에 자동 보관됨' : dirty ? '보관하는 중…' : '자동 보관 켜짐'}</span>
                        <span className="mgx-bar-acts">
                            {editingMagazine && <AdminButton variant="secondary" className="mgx-btn" leading={<Eye />} onClick={() => window.open(previewUrl(editingMagazine.id), "_blank", "noopener")}>미리보기</AdminButton>}
                            {willPublish && !wasPublished && <AdminButton variant="secondary" className="mgx-btn" disabled={editorLocked} onClick={() => void handleSubmit(false)}>임시 저장</AdminButton>}
                            <AdminButton variant="primary" className="mgx-btn mgx-main" loading={saving} disabled={editorLocked} onClick={() => void handleSubmit()}>{saveLabel}</AdminButton>
                        </span>
                    </div>
                    {draftNotice && <AdminMessage tone="cautionary" role="alert">{draftNotice}</AdminMessage>}
                    {recovery.kind !== 'empty' && <AdminMessage role="status" title={recovery.kind === 'draft' ? '이 문서의 보관된 초안이 있어요.' : '초안을 확인하지 못했어요.'}
                        actions={<>
                            {recovery.kind === 'draft' && <AdminButton size="sm" variant="primary" onClick={restoreRecovery}>초안 복원</AdminButton>}
                            <AdminButton size="sm" variant="secondary" disabled={saving || uploading} onClick={discardRecovery}>초안 버리기</AdminButton>
                        </>}>
                        {recovery.kind === 'draft' && <>{recovery.conflict ? '보관 후 서버 원본이 바뀌었어요. 초안을 복원하면 저장할 때 지금 작성 내용이 원본을 대신해요. ' : ''}보관 시각: {new Date(recovery.draft.savedAt).toLocaleString('ko-KR')}</>}
                        {recovery.kind === 'error' && recovery.error}
                    </AdminMessage>}

                    <fieldset className="mgx-edit" disabled={editorLocked} inert={editorLocked}>
                        <section className="mgx-paper" aria-label="본문 편집">
                            <div className="mgx-title">
                                <AdminTextArea className="mgx-title-input" aria-label="제목" minRows={1} value={formData.title || ''} placeholder="제목을 입력하세요" onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value.replace(/\n/g, ' ') }))} />
                                <span>‘ | ’ 뒤에 쓴 글은 목록에서 부제로 보여요. 예: 월별 날씨 | 지역별 기온과 옷차림</span>
                            </div>
                            <div className="mgx-quill-host" ref={quillHostRef}>
                                <ReactQuill ref={quillRef} theme="snow" value={editorContent} readOnly={editorLocked} onChange={handleEditorChange} modules={modules} className="mg-quill mgx-quill" placeholder="본문을 입력하세요. 사진은 도구 막대의 이미지 버튼으로 넣고, 사진을 누르면 크기를 바꿀 수 있어요." />
                                <MagazineImageSizer getQuill={getQuill} find={findBlot} hostRef={quillHostRef} disabled={editorLocked} />
                            </div>
                            <div className="mgx-paper-foot"><span>카테고리 · {formData.category || '없음'}</span><span>글자 수 {textLength.toLocaleString('ko-KR')}</span></div>
                        </section>

                        <aside className="mgx-aside">
                            <section className="mgx-box" aria-label="공개 설정">
                                <h2>공개 설정</h2>
                                <div className="mgx-toggle-row">
                                    <span><b>사이트에 발행</b><small>{willPublish ? '저장하면 사이트 매거진에 바로 보여요' : '끄면 임시 저장으로만 남아요'}</small></span>
                                    <Toggle on={willPublish} label="사이트에 발행" onChange={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))} />
                                </div>
                                <div className="mgx-rule" />
                                <div className="mgx-toggle-row">
                                    <span><b>인기 게시물</b><small>매거진 인기 글 자리에 먼저 보여요</small></span>
                                    <Toggle on={!!formData.isFeatured} label="인기 게시물" onChange={() => setFormData(prev => ({ ...prev, isFeatured: !prev.isFeatured }))} />
                                </div>
                            </section>

                            <section className="mgx-box" aria-label="기본 설정">
                                <h2>기본 설정</h2>
                                <label className="mgx-field"><span className="mgx-label"><b>카테고리</b></span>
                                    <AdminSelect className="mgx-select" value={formData.category} onChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                                        options={(categories.includes(formData.category || '') || !formData.category ? categories : [formData.category!, ...categories]).map(cat => ({ value: cat, label: cat }))} /></label>
                                <div className="mgx-field">
                                    <span className="mgx-label"><b>대표 이미지</b><small>16:10 권장</small></span>
                                    <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; void handleImageUpload(files); }} />
                                    <button type="button" className={`adm-mgx-cover${formData.image ? ' has-img' : ''}`} disabled={uploading} onClick={() => coverInput.current?.click()} aria-label={formData.image ? '대표 이미지 바꾸기' : '대표 이미지 올리기'}>
                                        {formData.image ? <><img src={formData.image} alt="" /><span className="mgx-cover-change">{uploading ? '올리는 중…' : '이미지 바꾸기'}</span></>
                                            : <span className="mgx-cover-empty"><IconImage /><b>{uploading ? '올리는 중…' : '이미지 올리기'}</b><small>목록 카드와 공유 미리보기에 쓰여요</small></span>}
                                    </button>
                                    {formData.image && <button type="button" className="adm-mgx-link" onClick={() => setFormData(prev => ({ ...prev, image: '' }))}>이미지 빼기</button>}
                                </div>
                                <label className="mgx-field"><span className="mgx-label"><b>요약 설명</b><small className={summary.length > 100 ? 'is-strong' : undefined}>{summary.length}/120</small></span>
                                    <AdminTextArea className="mgx-area" minRows={3} maxLength={Math.max(120, summary.length)} value={summary} placeholder="목록에서 제목 아래 두 줄로 보여요" onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} /></label>
                                <div className="mgx-field">
                                    <span className="mgx-label"><b>태그</b></span>
                                    <div className="mgx-tags">
                                        {tags.map(t => <span key={t} className="mgx-tag">#{t}<button type="button" className="adm-mgx-tag-del" aria-label={`${t} 태그 빼기`} onClick={() => setTags(tags.filter(x => x !== t))}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></span>)}
                                        <AdminTextInput className="mgx-tag-input" aria-label="태그 입력" value={tagDraft} placeholder={tags.length ? '' : '예: 은하수, 겨울여행'}
                                            onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addTag(); } }} onBlur={addTag} />
                                    </div>
                                    <small className="mgx-help">Enter로 하나씩 넣어요.</small>
                                </div>
                            </section>

                            <section className="mgx-box" aria-label="저자">
                                <h2>저자 · 감수자</h2>
                                <div className="mgx-author">
                                    <input ref={authorInput} type="file" accept="image/*" hidden onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; void handleAuthorImageUpload(files); }} />
                                    <button type="button" className={`adm-mgx-face${formData.authorImage ? ' has-img' : ''}`} aria-label={formData.authorImage ? '저자 사진 바꾸기' : '저자 사진 올리기'} disabled={uploading} onClick={() => authorInput.current?.click()}>
                                        {formData.authorImage ? <img src={formData.authorImage} alt="" /> : <IconPerson />}
                                    </button>
                                    <AdminTextInput className="mgx-input" aria-label="저자 이름" value={formData.author || ''} placeholder="예: Bolormaa Jambajamts" onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))} />
                                </div>
                                <small className="mgx-help">사진은 정사각형 얼굴 사진을 권장해요. 동그라미를 눌러 올려요.{formData.authorImage && <> <button type="button" className="adm-mgx-link" onClick={() => setFormData(prev => ({ ...prev, authorImage: '' }))}>사진 지우기</button></>}</small>
                            </section>
                        </aside>
                    </fieldset>
                </div>
                {locationDialog}
            </AdminLayout>
        );
    }

    /* ── 목록 · 카테고리 ── */
    const activeCats = magazineCategories.filter(c => c.isActive).length;
    return (
        <AdminLayout activePage="magazines" title="매거진 관리" description="사이트 매거진에 올라가는 글과 카테고리를 관리해요."
            actions={<AdminButton variant="primary" leading={<IconWrite />} onClick={handleCreateNew}>매거진 작성</AdminButton>}>
            <div className="mgx">
                <div className="mgx-tabs" role="tablist" aria-label="매거진 관리">
                    {([['magazines', '매거진 목록'], ['categories', '카테고리 관리']] as const).map(([key, label]) => (
                        <button key={key} type="button" role="tab" aria-selected={activeTab === key} className="adm-mgx-tab" onClick={() => switchTab(key)}>{label}</button>
                    ))}
                </div>
                {draftNotice && <AdminMessage tone="cautionary" role="alert">{draftNotice}</AdminMessage>}

                {activeTab === 'magazines' && (
                    <section className="mgx-card" aria-label="매거진 목록">
                        <div className="mgx-filters">
                            <div className="mgx-filter-row">
                                <AdminSegmented label="상태" value={statusFilter} onChange={(value) => setStatusFilter(value as typeof statusFilter)} className="mgx-seg"
                                    items={[{ value: 'all', label: `전체 ${magazines.length}` }, { value: 'published', label: `발행 ${publishedCount}` }, { value: 'draft', label: `임시저장 ${magazines.length - publishedCount}` }]} />
                                <AdminSearch className="mgx-search" value={searchQuery} onChange={setSearchQuery} placeholder="제목 · 내용 검색" aria-label="매거진 검색" />
                            </div>
                            <div className="mgx-chips" role="group" aria-label="카테고리">
                                {[['all', '전체', magazines.length] as const, ...categoryChips.map(cat => [cat, cat, magazines.filter(m => m.category === cat).length] as const)].map(([value, label, count]) => (
                                    <button key={value} type="button" className="adm-mgx-chip" aria-pressed={filterCategory === value} onClick={() => setFilterCategory(value)}>{label} <span>{count}</span></button>
                                ))}
                            </div>
                        </div>

                        {filteredMagazines?.length === 0 ? (
                            listState === 'loading' ? <AdminLoading />
                                : listState === 'error' && !magazines.length ? <AdminError reason="목록을 불러오지 못했어요." onRetry={() => { setListState('loading'); void fetchMagazines(); }} />
                                : magazines.length ? <p className="mgx-empty">조건에 맞는 매거진이 없어요.</p>
                                : <AdminEmpty icon={<IconBook />} title="작성된 매거진이 없어요" />
                        ) : (
                            <ol className="mgx-rows">
                                {filteredMagazines?.map((magazine, index) => {
                                    const [main, sub] = splitTitle(magazine.title || '');
                                    const no = magazines.indexOf(magazine) + 1;
                                    return (
                                        <li key={magazine.id} className="mgx-row">
                                            <span className="mgx-order">
                                                {isReorderable && <AdminIconButton size="sm" className="mgx-move" label={`${main || '매거진'} 위로`} disabled={index === 0 || orderBusy} onClick={() => void moveMagazine(index, -1)}><IconChevronUp /></AdminIconButton>}
                                                <b>{no}</b>
                                                {isReorderable && <AdminIconButton size="sm" className="mgx-move" label={`${main || '매거진'} 아래로`} disabled={index === magazines.length - 1 || orderBusy} onClick={() => void moveMagazine(index, 1)}><IconChevronDown /></AdminIconButton>}
                                            </span>
                                            <span className="mgx-cover">{magazine.image ? <img src={magazine.image} alt="" loading="lazy" /> : <IconImage aria-hidden="true" />}</span>
                                            <span className="mgx-text">
                                                <span className="mgx-meta">
                                                    <span className={`mgx-status${magazine.isActive ? ' is-on' : ''}`}><i />{magazine.isActive ? '발행' : '임시저장'}</span>
                                                    <i className="mgx-sep" aria-hidden="true" />
                                                    <b>{magazine.category || '카테고리 없음'}</b>
                                                    {!!magazine.isFeatured && <span className="mgx-hot">인기</span>}
                                                </span>
                                                <button type="button" className="adm-mgx-title" onClick={() => void handleEdit(magazine)}>
                                                    <b>{main || '제목 없음'}</b>{sub && <span>{sub}</span>}
                                                </button>
                                                <span className="mgx-excerpt">{magazine.description || '요약 설명이 없어요'}</span>
                                                <span className="mgx-by">{[magazine.author, formatCardDate(magazine.createdAt)].filter(Boolean).join(' · ')}</span>
                                            </span>
                                            <span className="mgx-acts">
                                                <AdminIconButton size="sm" className="mgx-icon" label={`${main || '매거진'} 미리보기`} onClick={() => window.open(previewUrl(magazine.id), "_blank", "noopener")}><Eye /></AdminIconButton>
                                                <AdminIconButton size="sm" className="mgx-icon" label={`${main || '매거진'} 수정`} onClick={() => void handleEdit(magazine)}><IconPencil /></AdminIconButton>
                                                <AdminIconButton size="sm" className="mgx-icon" label={`${main || '매거진'} 삭제`} onClick={() => void handleDelete(magazine.id)}><IconTrash /></AdminIconButton>
                                            </span>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                        <p className="mgx-note">{isReorderable ? '왼쪽 순서대로 사이트 매거진 목록에 보여요. 새 글은 맨 앞에 들어가요.' : '순서를 바꾸려면 상태·카테고리를 ‘전체’로, 검색어를 비워 주세요.'}</p>
                    </section>
                )}

                {activeTab === 'categories' && (
                    <section className="mgx-card mgx-cats" aria-label="카테고리 관리">
                        <div className="mgx-cats-head">
                            <div className="mgx-cats-title"><h2>매거진 카테고리 <span>{magazineCategories.length}</span></h2><small>사이트 노출 {activeCats}개 · 숨김 {magazineCategories.length - activeCats}개</small></div>
                            <form className="mgx-cat-add" onSubmit={(e) => { e.preventDefault(); void handleQuickAddCategory(); }}>
                                <AdminTextInput className="mgx-input" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="새 카테고리 이름 (예: 사진 명소)" aria-label="새 카테고리 이름" />
                                <AdminButton type="submit" className="mgx-add" leading={<IconPlus />} loading={categoryBusy} disabled={!newCategoryName.trim() || magazineCategories.some(c => c.name === newCategoryName.trim())}>추가</AdminButton>
                            </form>
                        </div>
                        <div className="mgx-cat-row is-head" role="row"><span>순서</span><span>이름</span><span className="is-right">글</span><span>사이트 노출</span><span className="is-right">관리</span></div>
                        {magazineCategories.length === 0 ? <AdminEmpty icon={<IconBook />} title="등록된 카테고리가 없어요" /> : (
                            <ol className="mgx-cat-list">
                                {magazineCategories.map((cat, index) => {
                                    const count = magazines.filter(m => m.category === cat.name).length;
                                    const editing = renaming?.id === cat.id;
                                    return (
                                        <li key={cat.id} className="mgx-cat-row">
                                            <span className="mgx-cat-move">
                                                <AdminIconButton size="sm" className="mgx-move" label={`${cat.name} 위로`} disabled={index === 0 || categoryBusy} onClick={() => void moveCategoryOrder(index, 'up')}><IconChevronUp /></AdminIconButton>
                                                <AdminIconButton size="sm" className="mgx-move" label={`${cat.name} 아래로`} disabled={index === magazineCategories.length - 1 || categoryBusy} onClick={() => void moveCategoryOrder(index, 'down')}><IconChevronDown /></AdminIconButton>
                                            </span>
                                            {editing ? (
                                                <form className="mgx-rename" onSubmit={(e) => { e.preventDefault(); void renameCategory(cat, renaming!.draft); }}>
                                                    <AdminTextInput className="mgx-input is-on" aria-label="카테고리 이름" value={renaming!.draft} autoFocus onChange={(e) => setRenaming({ id: cat.id, draft: e.target.value })} onKeyDown={(e) => { if (e.key === 'Escape') setRenaming(null); }} />
                                                    <AdminButton type="submit" size="sm" className="mgx-ok" loading={categoryBusy} disabled={!renaming!.draft.trim()}>확인</AdminButton>
                                                    <button type="button" className="adm-mgx-link" onClick={() => setRenaming(null)}>취소</button>
                                                </form>
                                            ) : (
                                                <span className={`mgx-cat-name${cat.isActive ? '' : ' is-off'}`}><b>{cat.name}</b>{!cat.isActive && <em>숨김</em>}</span>
                                            )}
                                            <span className="mgx-cat-count"><b>{count}</b>개</span>
                                            <span className="mgx-cat-vis"><Toggle on={!!cat.isActive} label={`${cat.name} 사이트 노출`} onChange={() => void handleToggleCategoryActive(cat)} /><span className={cat.isActive ? 'is-on' : undefined}>{cat.isActive ? '노출' : '숨김'}</span></span>
                                            <span className="mgx-acts">
                                                <AdminIconButton size="sm" className="mgx-icon" label={`${cat.name} 이름 수정`} onClick={() => setRenaming({ id: cat.id, draft: cat.name })}><IconPencil /></AdminIconButton>
                                                <AdminIconButton size="sm" className="mgx-icon" label={count ? '글이 있어 지울 수 없어요' : `${cat.name} 삭제`} disabled={count > 0} onClick={() => void handleDeleteCategory(cat)}><IconTrash /></AdminIconButton>
                                            </span>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                        <p className="mgx-note">위에서부터 사이트 매거진의 카테고리 탭 순서예요. 노출을 끄면 탭에서만 빠지고 글은 그대로 남아요.<br />글이 있는 카테고리는 지울 수 없어요. 먼저 글을 다른 카테고리로 옮겨 주세요. 이름을 바꾸면 그 카테고리의 글도 함께 옮겨져요.</p>
                    </section>
                )}
            </div>
            {locationDialog}
        </AdminLayout>
    );

};
