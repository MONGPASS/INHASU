import React, { useState } from 'react';
import type { AdminTrafficSite } from '../../../types/adminTraffic';
import { AdminButton, AdminTable, AdminTbody, AdminTd, AdminTh, AdminThead, AdminTr } from '../ui';
import { trafficReady, type AdminTrafficLoad } from './TrafficSources';
import styles from './SiteTraffic.module.css';

const numbers = new Intl.NumberFormat('ko-KR');
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const dayName = (date: string) => `${Number(date.slice(5, 7))}.${Number(date.slice(8))} (${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;

const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** 한 홈페이지의 하루: 방문자 · 유입 경로. 재지 않은 날은 0이 아니라 —. */
function SiteCells({ site }: { site: AdminTrafficSite | null }) {
    if (!site) return <><AdminTd align="right" className={styles.first}>—</AdminTd><AdminTd>측정 전</AdminTd></>;
    const rest = site.sources.slice(4).reduce((sum, source) => sum + source.visitors, 0);
    return <>
        <AdminTd align="right" nowrap className={`${styles.first} ${styles.value}`}>{numbers.format(site.visitors)}명</AdminTd>
        <AdminTd><span className={styles.sources}>
            {site.sources.slice(0, 4).map(source => <span key={source.name}>{source.name} <b>{numbers.format(source.visitors)}</b></span>)}
            {!!rest && <span>그 밖 <b>{numbers.format(rest)}</b></span>}
            {!site.sources.length && '방문자 없음'}
        </span></AdminTd>
    </>;
}

/** 홈페이지별 방문: 새 홈페이지와 구 홈페이지를 날짜마다 한 줄에 나란히. 처음에는 7일, 펼치면 14일. */
export function SiteTraffic({ load }: { load: AdminTrafficLoad }) {
    const [all, setAll] = useState(false);
    const data = trafficReady(load);
    const sites = data?.sites;
    if (!sites) return null;
    const days = [...sites].reverse().slice(0, all ? undefined : 7);
    return <section className={styles.card} aria-labelledby="dashboard-sites-title">
        <div className={styles.head}>
            <div>
                <h2 id="dashboard-sites-title">홈페이지별 방문</h2>
                <p>날짜마다 몇 명이 어디에서 들어왔는지 보여 줍니다.{!sites.some(day => day.oldSite) && ' 구 홈페이지는 방문 측정을 연결한 날부터 표시합니다.'}</p>
                <p>{clock.format(new Date(data.generatedAt))} 기준 · 매시간 업데이트</p>
            </div>
            <AdminButton variant="weak" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '7일만 보기' : '14일 보기'}</AdminButton>
        </div>
        <AdminTable label="새 홈페이지와 구 홈페이지의 날짜별 방문" cardOff className={styles.table}>
            <AdminThead>
                <AdminTr><AdminTh rowSpan={2} className={styles.stick}>날짜</AdminTh><AdminTh colSpan={2} className={styles.first}>새 홈페이지</AdminTh><AdminTh colSpan={2} className={styles.first}>구 홈페이지</AdminTh></AdminTr>
                <AdminTr>{['new', 'old'].map(site => <React.Fragment key={site}>
                    <AdminTh align="right" className={styles.first}>방문자</AdminTh><AdminTh>유입 경로</AdminTh>
                </React.Fragment>)}</AdminTr>
            </AdminThead>
            <AdminTbody>
                {days.map((day, index) => <AdminTr key={day.date}>
                    <AdminTd nowrap className={styles.stick}>{dayName(day.date)}{index === 0 && ' 오늘'}</AdminTd>
                    <SiteCells site={day.newSite} /><SiteCells site={day.oldSite} />
                </AdminTr>)}
            </AdminTbody>
        </AdminTable>
    </section>;
}
