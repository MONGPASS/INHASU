import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { REVIEW_OPTIONS_QUERY_KEY, useReviewOptions } from '../../hooks/useReviewOptions';
import {
    REVIEW_OPTIONS_KEY, REVIEW_OPTION_LABEL_MAX, REVIEW_OPTION_MAX, newReviewOptionId, parseReviewOptions, type ReviewOption, type ReviewOptions,
} from '../review/reviewOptions';
import { AdminButton, AdminDialog, AdminIconButton, AdminMessage, AdminTextInput, IconArrowDown, IconArrowUp, IconPlus, IconTrash, adminNotify } from './ui';
import './ReviewOptionsDialog.css';

/**
 * 후기 고르기 항목(동행 유형 · 좋았던 점) 설정 창 — 후기 관리의 ‘고르기 항목’(2026-11-27).
 * 고객이 후기를 쓸 때 고르는 목록이고, 상품 상세 ‘여행 후기’ 요약 상자가 항목별로 센다. 설정 표 `review_options` 한 칸에 저장한다.
 * 이름만 고치면 이미 받은 후기의 집계가 이어지고, 지운 항목은 요약에서 빠진다(후기에 남은 값은 지우지 않는다).
 */
type ListKey = keyof ReviewOptions;

const LISTS: { key: ListKey; title: string; hint: string; placeholder: string }[] = [
    { key: 'companions', title: '동행 유형', hint: '상품 페이지에 ‘“가족 여행”으로 좋아요’처럼 보여요. ‘… 여행’ 꼴로 적으면 자연스러워요.', placeholder: '예) 가족 여행' },
    { key: 'points', title: '좋았던 점', hint: '후기에서 고른 수를 상품 페이지 후기 요약에 보여 줘요.', placeholder: '예) 일정이 알차요' },
];

export function ReviewOptionsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const saved = useReviewOptions();
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<ReviewOptions>(saved);
    const [saving, setSaving] = useState(false);

    // 열 때마다 저장된 목록에서 다시 시작한다
    useEffect(() => {
        if (open) setDraft(saved);
    }, [open, saved]);

    const setList = (key: ListKey, next: ReviewOption[]) => setDraft((d) => ({ ...d, [key]: next }));
    const rename = (key: ListKey, i: number, label: string) => setList(key, draft[key].map((o, n) => (n === i ? { ...o, label: label.slice(0, REVIEW_OPTION_LABEL_MAX) } : o)));
    const move = (key: ListKey, i: number, dir: -1 | 1) => {
        const next = draft[key].slice();
        const j = i + dir;
        if (j < 0 || j >= next.length) return;
        [next[i], next[j]] = [next[j], next[i]];
        setList(key, next);
    };
    const remove = (key: ListKey, i: number) => setList(key, draft[key].filter((_, n) => n !== i));
    const add = (key: ListKey) => setList(key, [...draft[key], { id: newReviewOptionId(draft[key]), label: '' }]);

    const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    const blank = LISTS.some((l) => draft[l.key].some((o) => !o.label.trim()));
    const empty = LISTS.some((l) => draft[l.key].length === 0);

    const save = async () => {
        if (saving || blank || empty) return;
        const next = parseReviewOptions(draft);
        setSaving(true);
        try {
            await api.settings.saveMany({ [REVIEW_OPTIONS_KEY]: JSON.stringify(next) });
            queryClient.setQueryData(REVIEW_OPTIONS_QUERY_KEY, next);
            adminNotify('고르기 항목을 저장했어요. 후기 작성 화면과 상품 페이지에 바로 반영돼요.', 'success');
            onClose();
        } catch (error) {
            console.error('Review options save failed:', error);
            adminNotify('저장하지 못했어요. 다시 시도해 주세요.', 'error');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AdminDialog open={open} onClose={() => { if (!saving) onClose(); }} title="후기 고르기 항목" dirty={dirty}
            description="고객이 후기를 쓸 때 고르는 항목이에요. 상품 페이지 ‘여행 후기’ 요약에 항목별 수가 보여요."
            onSubmit={() => void save()} submitLabel="저장하기" submitting={saving} submitDisabled={!dirty || blank || empty}>
            <div className="rvo">
                <AdminMessage tone="info">이름만 고치면 이미 받은 후기의 수가 그대로 이어져요. 항목을 지우면 상품 페이지 요약에서 그 항목이 빠져요.</AdminMessage>
                {LISTS.map((list) => (
                    <section key={list.key} className="rvo-list" aria-label={list.title}>
                        <div className="rvo-head">
                            <h4 className="rvo-title">{list.title}</h4>
                            <span className="rvo-count">{draft[list.key].length} / {REVIEW_OPTION_MAX}</span>
                        </div>
                        <p className="rvo-hint">{list.hint}</p>
                        {draft[list.key].map((option, i) => (
                            <div key={option.id} className="rvo-row">
                                <AdminTextInput aria-label={`${list.title} ${i + 1}`} value={option.label} placeholder={list.placeholder} maxLength={REVIEW_OPTION_LABEL_MAX}
                                    onChange={(e) => rename(list.key, i, e.target.value)} />
                                <AdminIconButton size="sm" label={`${list.title} ${i + 1} 위로`} disabled={i === 0} onClick={() => move(list.key, i, -1)}><IconArrowUp /></AdminIconButton>
                                <AdminIconButton size="sm" label={`${list.title} ${i + 1} 아래로`} disabled={i === draft[list.key].length - 1} onClick={() => move(list.key, i, 1)}><IconArrowDown /></AdminIconButton>
                                <AdminIconButton size="sm" label={`${list.title} ${i + 1} 삭제`} className="rvo-danger" disabled={draft[list.key].length <= 1} onClick={() => remove(list.key, i)}><IconTrash /></AdminIconButton>
                            </div>
                        ))}
                        {draft[list.key].length < REVIEW_OPTION_MAX && (
                            <AdminButton variant="weak" size="sm" leading={<IconPlus />} onClick={() => add(list.key)}>{list.title} 추가</AdminButton>
                        )}
                    </section>
                ))}
            </div>
        </AdminDialog>
    );
}
