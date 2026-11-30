import React from 'react';
import { AdminFileButton, AdminTextInput, IconUpload } from '../ui';
import { safeVideoLink, videoThumb, youtubeId, type HomeVideo } from '../../home/homeSettings';

interface Props {
    video: HomeVideo;
    index: number;
    onChange: (id: string, field: keyof HomeVideo, value: string) => void;
    onUpload: (file: File | undefined, id: string) => void;
}

/** 목록 줄·편집판이 함께 쓰는 연결 상태 한 줄. */
export function videoStatus(video: HomeVideo) {
    const link = video.url.trim();
    if (!link) return { bad: false, text: '링크 없음 · ‘준비 중’으로 보여요' };
    if (!safeVideoLink(link)) return { bad: true, text: 'https:// 로 시작하는 주소를 적어 주세요' };
    return youtubeId(link) ? { bad: false, text: '유튜브 영상 연결됨' } : { bad: false, text: '유튜브 주소가 아니라 썸네일은 기본 사진이에요' };
}

/**
 * 홈 화면 관리 ‘영상’ 편집판(2026-11-30 디자인 ‘관리자 — 홈 화면 관리’): 왼쪽 16:9 썸네일 · 오른쪽 링크·제목·해시태그.
 * 썸네일은 유튜브 링크에서 자동으로 가져오고(직접 올린 사진이 있으면 그 사진), 링크가 없으면 홈에 ‘준비 중’으로 보인다.
 */
export const HomeVideosEditor: React.FC<Props> = ({ video, index, onChange, onUpload }) => {
    const link = video.url.trim();
    const yt = youtubeId(link);
    const status = videoStatus(video);
    return (
        <div className="hmx-video">
            <div className="hmx-shot">
                <span className="hmx-shot-label">썸네일<em>{video.image ? '직접 올린 사진' : yt ? '유튜브에서 자동' : '기본 사진'}</em></span>
                <div className="hmx-img is-video">
                    <img src={videoThumb(video, index)} alt="" loading="lazy" />
                    <span className="hmx-play" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9 7l8 5-8 5z" /></svg></span>
                    <span className="hmx-img-tools">
                        <AdminFileButton size="sm" accept="image/*" className="hmx-up" aria-label={`영상 #${index + 1} 썸네일 변경`} leading={<IconUpload />} onFiles={(files) => onUpload(files[0], video.id)}>바꾸기</AdminFileButton>
                    </span>
                </div>
                {video.image && <button type="button" className="adm-hmx-plain is-start" onClick={() => onChange(video.id, 'image', '')}>{yt ? '유튜브 썸네일로 되돌리기' : '올린 사진 지우기'}</button>}
            </div>
            <div className="hmx-fields">
                <label className="hmx-field"><span className="hmx-label"><span>영상 링크</span></span>
                    <AdminTextInput className="hmx-input" invalid={status.bad} value={video.url} placeholder="https://www.youtube.com/watch?v=..." onChange={(e) => onChange(video.id, 'url', e.target.value)} />
                    <span className={`hmx-help${status.bad ? ' is-strong' : ''}`}>{status.bad ? status.text : '유튜브 주소를 붙여 넣으면 썸네일이 자동으로 바뀌어요. 비우면 ‘준비 중’으로 보여요.'}</span></label>
                <label className="hmx-field"><span className="hmx-label"><span>제목 <em>(필수)</em></span></span>
                    <AdminTextInput className="hmx-input" value={video.title} maxLength={80} placeholder="예: 초원을 달리는 몽골 승마 투어" onChange={(e) => onChange(video.id, 'title', e.target.value)} /></label>
                <label className="hmx-field"><span className="hmx-label"><span>해시태그 문구</span></span>
                    <AdminTextInput className="hmx-input" value={video.tags} maxLength={80} placeholder="#홉스굴여행 #몽골바다" onChange={(e) => onChange(video.id, 'tags', e.target.value)} /></label>
            </div>
        </div>
    );
};
