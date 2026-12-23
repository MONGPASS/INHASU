import { lazy, useState, type ComponentType, type FunctionComponent } from 'react';
import { pageCode } from './pageCode';

/** 필요할 때 코드를 받는 화면. preload()로 미리 받아 두었으면 기다리는 화면 없이 바로 그린다. */
export type LazyPage<P extends object> = FunctionComponent<P> & { preload: () => Promise<void> };

/**
 * React.lazy는 코드가 이미 와 있어도 한 번은 멈추고, 기다리는 화면(동그라미)이 잠깐이라도 나오면 React가 0.3초를 더 기다렸다 바꾼다.
 * 그래서 이미 받은 화면은 lazy를 거치지 않는다(2026-12-23 속도 개선).
 */
export function lazyPage<P extends object = object>(load: () => Promise<{ default: ComponentType<NoInfer<P>> }>): LazyPage<P> {
    let ready: ComponentType<P> | undefined;
    const loadOnce = async () => {
        const module = await load();
        ready = module.default as ComponentType<P>;
        return module;
    };
    const Waiting = lazy(() => pageCode(loadOnce)) as unknown as ComponentType<P>;
    const Page = (props: P) => {
        // 한 번 고른 쪽을 끝까지 쓴다 — 그리는 도중에 바뀌면 화면이 처음부터 다시 만들어진다.
        const [View] = useState<ComponentType<P>>(() => ready ?? Waiting);
        return <View {...props} />;
    };
    return Object.assign(Page, { preload: async () => { if (!ready) await loadOnce(); } });
}
