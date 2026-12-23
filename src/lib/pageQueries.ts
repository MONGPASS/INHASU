import type { QueryClient } from '@tanstack/react-query';
import { HORSE_THEME } from '../constants/themePages';
import { categoryQuery, categoryToursQuery } from '../components/category/categoryQueries';
import { heroBannersQuery } from '../hooks/useHeroBanners';
import { homeDataQuery, homeMagazinesQuery } from '../hooks/useHomeData';
import { homeSettingsQuery } from '../hooks/useHomeSettings';
import { hasSeed } from './preparedData';

/**
 * 첫 문서가 담아 온 자료로 화면 자료를 채운 뒤에 그리기 시작한다. 그러지 않으면 빈 화면이 한 번 그려졌다가
 * 자료가 들어오며 아래 내용이 밀려 내려간다. 담겨 온 자료가 없으면 기다리지 않는다(화면이 스스로 받는다).
 */
export async function fillFromSeed(client: QueryClient, pathname: string): Promise<void> {
    if (!hasSeed(pathname)) return;
    const path = pathname.replace(/\/+$/, '') || '/';
    const jobs: Promise<unknown>[] = [];
    if (path === '/' || path === '/products') {
        jobs.push(client.prefetchQuery(homeDataQuery), client.prefetchQuery(homeMagazinesQuery), client.prefetchQuery(heroBannersQuery), client.prefetchQuery(homeSettingsQuery));
    }
    const slug = path.match(/^\/category\/([\w-]+)$/)?.[1];
    if (slug) {
        // 승마는 분류 자료를 담아 오지 않는다(코드에 있는 테마) — 없는 분류를 서버에 물어보느라 늦어지지 않게 바로 넣는다
        if (slug === HORSE_THEME.id) client.setQueryData(categoryQuery(slug).queryKey, HORSE_THEME as never);
        else jobs.push(client.prefetchQuery(categoryQuery(slug)));
        jobs.push(client.prefetchQuery(categoryToursQuery(slug)));
    }
    await Promise.all(jobs);
}
