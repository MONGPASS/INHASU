type Reopen = Window & { __mwReopen?: () => boolean };

/**
 * 화면을 여는 데 꼭 필요한 코드 파일을 받는다. 못 받으면 잠시 뒤 이 주소를 다시 연다(index.html의 __mwReopen, 2분 안에 여섯 번까지).
 * 다시 여는 동안에는 기다리는 화면을 그대로 두고, 더는 다시 열 수 없으면 오류를 넘겨 안내 화면(PageError)이 나오게 한다.
 * 화면을 그릴 때만 쓴다 — 미리 받기(preload)가 실패했다고 손님이 보던 화면을 새로 열면 안 된다.
 */
export const pageCode = <T>(load: () => Promise<T>): Promise<T> => load().catch((error: unknown) => {
    if ((window as Reopen).__mwReopen?.()) return new Promise<T>(() => {});
    throw error;
});
