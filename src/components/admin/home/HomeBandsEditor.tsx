import React from 'react';
import { AdminFileButton, AdminTextArea, AdminTextInput, IconLaptop, IconMobile, IconUpload } from '../ui';
import { safeBandLink, type HomeBand } from '../../home/homeSettings';
import { BAND_PRESETS, BandPreview, BandPreviewMobile, BandSwatch, DEFAULT_BAND_BG, normalizeBandColor } from '../../home/bandColors';

interface Props {
    band: HomeBand;
    index: number;
    onChange: (id: string, field: keyof HomeBand, value: string) => void;
    onUpload: (file: File | undefined, id: string, field: 'image' | 'image2') => void;
}

/** 링크가 사이트 안 주소(/…)나 https 주소가 아니면 true — 목록 줄의 ‘링크 확인 필요’와 편집판 안내가 함께 쓴다. */
export const bandLinkBad = (link: string) => !!link.trim() && !safeBandLink(link);

/**
 * 홈 화면 관리 ‘혜택 배너’ 편집판(2026-11-30 디자인 ‘관리자 — 홈 화면 관리’): 위에 PC·휴대폰 미리보기 → 큰 사진·작은 사진 →
 * 제목·휴대폰용 제목 → 바탕색(7가지 + 직접) → 해시태그·링크. 저장·순서·삭제·업로드 잠금은 화면(AdminBannerManage)이 맡는다.
 */
export const HomeBandsEditor: React.FC<Props> = ({ band, index, onChange, onUpload }) => {
    const bad = bandLinkBad(band.link);
    const relative = /^\/https?:/i.test(band.link.trim());
    const current = normalizeBandColor(band.bg) || DEFAULT_BAND_BG;
    return (
        <div className="hmx-band">
            <div className="hmx-band-pv">
                <div className="hmx-shot"><span className="hmx-shot-label"><span><IconLaptop />PC에 보이는 모습</span></span>
                    <BandPreview bg={current} title={band.title} tags={band.tags} image={band.image} image2={band.image2} /></div>
                <div className="hmx-shot"><span className="hmx-shot-label"><span><IconMobile />휴대폰에 보이는 모습</span></span>
                    <BandPreviewMobile bg={current} title={band.titleShort.trim() || band.title} image={band.image} /></div>
            </div>
            <div className="hmx-band-photos">
                <span className="hmx-photo-row"><strong>큰 사진</strong>PC·휴대폰
                    <span className="hmx-photo-acts">
                        <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label={`혜택 배너 #${index + 1} 큰 사진 변경`} leading={<IconUpload />} onFiles={(files) => onUpload(files[0], band.id, 'image')}>{band.image ? '바꾸기' : '올리기'}</AdminFileButton>
                    </span></span>
                <span className="hmx-photo-row"><strong>작은 사진</strong>PC만 · 선택
                    <span className="hmx-photo-acts">
                        {band.image2 && <button type="button" className="adm-hmx-plain" onClick={() => onChange(band.id, 'image2', '')}>제거</button>}
                        <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label={`혜택 배너 #${index + 1} 작은 사진 변경`} leading={<IconUpload />} onFiles={(files) => onUpload(files[0], band.id, 'image2')}>{band.image2 ? '바꾸기' : '올리기'}</AdminFileButton>
                    </span></span>
            </div>
            <div className="hmx-rule" />
            <div className="hmx-cols">
                <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수)</em></span><small>두 줄 · 줄바꿈은 Enter</small></span>
                    <AdminTextArea className="hmx-area" aria-label="혜택 배너 제목" minRows={3} value={band.title} placeholder={'예: 맞춤 견적은 무료예요\n원하는 일정과 인원만 알려주세요'} onChange={(e) => onChange(band.id, 'title', e.target.value)} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>휴대폰용 제목</span></span>
                    <AdminTextArea className="hmx-area" aria-label="휴대폰용 제목" minRows={3} value={band.titleShort} placeholder="비우면 제목을 그대로 써요" onChange={(e) => onChange(band.id, 'titleShort', e.target.value)} />
                    <span className="hmx-help">한 줄에 12자 안팎이 알맞아요.</span></label>
            </div>
            <div className="hmx-field">
                <span className="hmx-label"><span>바탕색</span><small>어두운 색이면 글자가 흰색으로 바뀌어요</small></span>
                <div className="hmx-swatches" role="group" aria-label="바탕색 고르기">
                    {BAND_PRESETS.map((p) => (
                        <button key={p.id} type="button" className="adm-hmx-swatch" aria-pressed={p.color === current} onClick={() => onChange(band.id, 'bg', p.id === 'mint' ? '' : p.color)}>
                            <BandSwatch color={p.color} size={22} />{p.label}
                        </button>
                    ))}
                    <AdminTextInput className="hmx-hex" leading="직접" aria-label="색상 코드" value={band.bg} maxLength={7} placeholder="#RRGGBB"
                        invalid={!!band.bg && !normalizeBandColor(band.bg)} onChange={(e) => onChange(band.id, 'bg', e.target.value)} />
                </div>
            </div>
            <div className="hmx-cols">
                <label className="hmx-field"><span className="hmx-label"><span>해시태그 문구</span></span>
                    <AdminTextInput className="hmx-input" value={band.tags} placeholder="#한국어 상담 #빠른응답" onChange={(e) => onChange(band.id, 'tags', e.target.value)} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>링크</span></span>
                    <AdminTextInput className="hmx-input" invalid={bad} value={band.link} placeholder="비우면 눌러도 이동하지 않아요" onChange={(e) => onChange(band.id, 'link', e.target.value)} />
                    <span className={`hmx-help${bad ? ' is-strong' : ''}`}>{relative ? '주소가 ‘/https://’로 시작해요. 앞의 / 를 지워 주세요.' : bad ? '/로 시작하는 사이트 안 주소나 https:// 주소를 적어 주세요.' : '비우면 눌러도 이동하지 않아요.'}</span></label>
            </div>
        </div>
    );
};
