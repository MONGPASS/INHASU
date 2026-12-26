import type { Kit } from './kit';
import { yearsInBusiness } from './tourModel';

// 오너 디자인을 옮긴 화면 — 색·치수·움직임은 디자인 값 그대로 쓴다. 상품마다 달라지는 값은 tourModel.ts가 만든다.
/** 비교표: 숙소·운영 방식을 다른 여행사와 견준다. 모든 상품이 같다. */
export function CompareSection({ k, reviewCount }: { k: Kit; reviewCount: number }) {
    const { m, s, pick, Pic } = k;
    const now = new Date();
    const years = yearsInBusiness(now);
    return (
    <section style={s('position:relative; overflow:hidden; background:#ffffff; padding:100px 50px 110px¦44px 20px 52px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <p style={s('margin:0; font-size:28px¦15px; line-height:1.5; letter-spacing:-0.03em; color:#50565B')}>여행의 품질만큼은 절대 타협하지 않습니다</p>
            <h2 style={s('margin:14px 0 0¦8px 0 0; font-size:52px¦26px; line-height:1.3; letter-spacing:-0.045em; font-weight:700; color:#111315')}>
                {'몽골리아 은하수가 타 여행사보다 '}
                <span data-live="" className="whypop" style={s('display:block; position:relative; isolation:isolate; width:fit-content; margin:0 auto; font-size:128px¦68px; line-height:1.2; font-weight:900; letter-spacing:-0.055em; white-space:nowrap')}>
                    <span className="whybar" style={s('position:absolute; z-index:-1; left:-14px¦-7px; right:-14px¦-7px; bottom:14px¦8px; height:46px¦24px; border-radius:8px¦5px; background:#A6F0E0; transform-origin:0 50%')} />
                    <span className="whyshine" style={s('display:block; padding:0 .06em 0 0; color:transparent; background-image:linear-gradient(100deg,#02705E 44%,#14A58C 50%,#02705E 56%); background-size:300% 100%; background-position:100% 0; -webkit-background-clip:text; background-clip:text')}>압도적인 이유</span>
                </span>
            </h2>
        </div>
        <h3 data-mo="rise" style={s('margin:61px 0 28px¦26px 0 16px; font-size:42px¦22px; line-height:1.36; letter-spacing:-0.045em; font-weight:800; color:#111315')}>{m ? '숙소가 달라요' : '은하수 여행사는 숙소부터 달라요'}</h3>
        <div style={s('display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px¦10px')}>
            <div data-mo="rise" data-d="0" style={s('border-radius:22px¦14px; overflow:hidden; background:#02705E; --gk:#D5F5EC; --gv:#ffffff; --gl:rgba(255,255,255,.22)')}>
                <div style={s('height:236px¦122px; overflow:hidden')}>
                    <Pic w="400¦200" className="kb" n="ger-deck" alt="나무 데크가 있는 고급 게르" style={s('display:block; width:100%; height:236px¦122px; object-fit:cover; object-position:50% 60%')} />
                </div>
                <div style={s('padding:26px 28px 18px¦14px 14px 9px')}>
                    <div style={s('display:flex; align-items:center; justify-content:space-between; margin-bottom:18px¦10px')}>
                        <h4 style={s('margin:0; font-size:36px¦19px; line-height:1.3; letter-spacing:-0.045em; font-weight:800; color:#fff')}>고급 게르</h4>
                        <span style={s('padding:6px 14px¦3px 8px; border-radius:99px; background:#A6F0E0; color:#00332E; font-size:20px¦12px; line-height:1.4; font-weight:700; letter-spacing:-0.03em; white-space:nowrap')}>풀패키지</span>
                    </div>
                    <div style={s('border-radius:18px¦12px; background:#A6F0E0; padding:22px 10px 20px¦12px 6px 11px; text-align:center')}>
                        <div style={s('display:flex; align-items:center; justify-content:center; gap:20px¦11px')}>
                            {[
                                ['M6 3h5v8H6zM4 11h15a6.5 6.5 0 0 1-6.5 6.500H9.500zM9.5 17.500L9 21.500h7l-1.2-4.6'],
                                ['M5 21.500V7a4 4 0 0 1 8 0v1M9 11a4.5 4.5 0 0 1 9 0zM10.5 14v1.500M13.5 14v1.500M16.5 14v1.500M10.5 18.500V20M13.5 18.500V20M16.5 18.500V20'],
                            ].map((v, i) => (
                                <svg key={i} width={m ? '30' : '54'} height={m ? '30' : '54'} viewBox="0 0 24 24" fill="none" stroke="#02705E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d={v[0]} />
                                </svg>
                            ))}
                        </div>
                        {[
                            ['12px¦6px', '22px¦13px', '1.4', '600', '-0.03em', '화장실 · 샤워'],
                            ['2px¦1px', '44px¦24px', '1.25', '800', '-0.05em', '게르 내부'],
                        ].map((v, i) => (
                            <div key={i} style={s(`margin-top:${v[0]}; font-size:${v[1]}; line-height:${v[2]}; font-weight:${v[3]}; letter-spacing:${v[4]}; color:#00332E`)}>{v[5]}</div>
                        ))}
                    </div>
                    <div style={s('display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin:22px -10px 8px¦12px -6px 4px; text-align:center')}>
                        <div>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#A6F0E0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M9 2.500v5M15 2.500v5M6 7.500h12v4a6 6 0 0 1-12 0zM12 17.500v4" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#D5F5EC', '전기'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#fff', '가능'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                        <div style={s('border-left:1px solid rgba(255,255,255,.26)')}>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#A6F0E0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M2.5 9a14 14 0 0 1 19 0M5.7 12.700a9 9 0 0 1 12.6 0M9 16.200a4.3 4.3 0 0 1 6 0" />
                                    <circle cx="12" cy="19.7" r=".6" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#D5F5EC', '와이파이'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#fff', '가능'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                        <div style={s('border-left:1px solid rgba(255,255,255,.26)')}>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#A6F0E0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M12 21.500a6.5 6.5 0 0 0 6.5-6.500c0-4.5-4-6-4.5-12-3.5 2-5 5-4.7 8-1-.5-1.7-1.5-1.8-2.700C6 10 5.5 12.5 5.5 15a6.5 6.5 0 0 0 6.5 6.500z" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#D5F5EC', '난방'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#fff', '바닥 난방'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <div data-mo="rise" data-d="120" style={s('border-radius:22px¦14px; overflow:hidden; background:#EDFAF6')}>
                <Pic w="400¦200" n="ger-rocks" alt="바위산 아래 일반 게르" style={s('display:block; width:100%; height:236px¦122px; object-fit:cover; object-position:78% 100%')} />
                <div style={s('padding:26px 28px 18px¦14px 14px 9px')}>
                    <div style={s('display:flex; align-items:center; justify-content:space-between; margin-bottom:18px¦10px')}>
                        <h4 style={s('margin:0; font-size:36px¦19px; line-height:1.3; letter-spacing:-0.045em; font-weight:800; color:#111315')}>일반 게르</h4>
                        <span style={s('padding:6px 14px¦3px 8px; border-radius:99px; background:#02705E; color:#fff; font-size:20px¦12px; line-height:1.4; font-weight:700; letter-spacing:-0.03em; white-space:nowrap')}>실속형</span>
                    </div>
                    <div style={s('border-radius:18px¦12px; background:#fff; padding:22px 10px 20px¦12px 6px 11px; text-align:center')}>
                        <div style={s('display:flex; align-items:center; justify-content:center; gap:20px¦11px')}>
                            {[
                                ['M6 3h5v8H6zM4 11h15a6.5 6.5 0 0 1-6.5 6.500H9.500zM9.5 17.500L9 21.500h7l-1.2-4.6'],
                                ['M5 21.500V7a4 4 0 0 1 8 0v1M9 11a4.5 4.5 0 0 1 9 0zM10.5 14v1.500M13.5 14v1.500M16.5 14v1.500M10.5 18.500V20M13.5 18.500V20M16.5 18.500V20'],
                            ].map((v, i) => (
                                <svg key={i} width={m ? '30' : '54'} height={m ? '30' : '54'} viewBox="0 0 24 24" fill="none" stroke="#02705E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d={v[0]} />
                                </svg>
                            ))}
                        </div>
                        {[
                            ['12px¦6px', '22px¦13px', '1.4', '600', '-0.03em', '#50565B', '화장실 · 샤워'],
                            ['2px¦1px', '44px¦24px', '1.25', '800', '-0.05em', '#111315', '공용'],
                        ].map((v, i) => (
                            <div key={i} style={s(`margin-top:${v[0]}; font-size:${v[1]}; line-height:${v[2]}; font-weight:${v[3]}; letter-spacing:${v[4]}; color:${v[5]}`)}>{v[6]}</div>
                        ))}
                    </div>
                    <div style={s('display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin:22px -10px 8px¦12px -6px 4px; text-align:center')}>
                        <div>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#02705E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M9 2.500v5M15 2.500v5M6 7.500h12v4a6 6 0 0 1-12 0zM12 17.500v4" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#50565B', '전기'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#111315', '가능'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                        <div style={s('border-left:1px solid rgba(2,112,94,.2)')}>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#02705E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M2.5 9a14 14 0 0 1 19 0M5.7 12.700a9 9 0 0 1 12.6 0M9 16.200a4.3 4.3 0 0 1 6 0" />
                                    <circle cx="12" cy="19.7" r=".6" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#50565B', '와이파이'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#111315', '가능'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                        <div style={s('border-left:1px solid rgba(2,112,94,.2)')}>
                            <div style={s('display:flex; justify-content:center')}>
                                <svg width={m ? '22' : '38'} height={m ? '22' : '38'} viewBox="0 0 24 24" fill="none" stroke="#02705E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                                    <path d="M12 21.500a6.5 6.5 0 0 0 6.5-6.500c0-4.5-4-6-4.5-12-3.5 2-5 5-4.7 8-1-.5-1.7-1.5-1.8-2.700C6 10 5.5 12.5 5.5 15a6.5 6.5 0 0 0 6.5 6.500z" />
                                </svg>
                            </div>
                            {[
                                ['margin-top:8px¦4px; font-size:20px¦12px; line-height:1.4; letter-spacing:-0.045em; color:#50565B', '난방'],
                                ['font-size:24px¦13.5px; line-height:1.35; font-weight:800; letter-spacing:-0.055em; white-space:nowrap; color:#111315', '장작 화로'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>{v[1]}</div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div data-mo="rise" style={s('margin-top:18px¦10px; border-radius:22px¦14px; background:#F4F5F6; padding:28px 26px 10px¦16px 12px 5px')}>
            <div style={s('display:grid; grid-template-columns:236px repeat(5,minmax(0,1fr))¦78px repeat(5,minmax(0,1fr)); align-items:center; padding-bottom:18px¦11px')}>
                <div style={s('font-size:27px¦14px; line-height:1.3; font-weight:800; letter-spacing:-0.04em; color:#33383C')}>타 여행사</div>
                {[
                    ['M9 2.500v5M15 2.500v5M6 7.500h12v4a6 6 0 0 1-12 0zM12 17.500v4', '전기'],
                    ['M6 3h5v8H6zM4 11h15a6.5 6.5 0 0 1-6.5 6.500H9.500zM9.5 17.500L9 21.500h7l-1.2-4.6', '화장실'],
                    ['M5 21.500V7a4 4 0 0 1 8 0v1M9 11a4.5 4.5 0 0 1 9 0zM10.5 14v1.500M13.5 14v1.500M16.5 14v1.500M10.5 18.500V20M13.5 18.500V20M16.5 18.500V20', '샤워'],
                ].map((v, i) => (
                    <div key={i} style={s('display:flex; flex-direction:column; align-items:center; gap:6px¦3px; font-size:20px¦12px; line-height:1.3; letter-spacing:-0.04em; color:#50565B')}>
                        <svg width={m ? '20' : '34'} height={m ? '20' : '34'} viewBox="0 0 24 24" fill="none" stroke="#50565B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                            <path d={v[0]} />
                        </svg>
                        {v[1]}
                    </div>
                ))}
                <div style={s('display:flex; flex-direction:column; align-items:center; gap:6px¦3px; font-size:20px¦12px; line-height:1.3; letter-spacing:-0.04em; color:#50565B')}>
                    <svg width={m ? '20' : '34'} height={m ? '20' : '34'} viewBox="0 0 24 24" fill="none" stroke="#50565B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                        <path d="M2.5 9a14 14 0 0 1 19 0M5.7 12.700a9 9 0 0 1 12.6 0M9 16.200a4.3 4.3 0 0 1 6 0" />
                        <circle cx="12" cy="19.7" r=".6" />
                    </svg>
                    와이파이
                </div>
                <div style={s('display:flex; flex-direction:column; align-items:center; gap:6px¦3px; font-size:20px¦12px; line-height:1.3; letter-spacing:-0.04em; color:#50565B')}>
                    <svg width={m ? '20' : '34'} height={m ? '20' : '34'} viewBox="0 0 24 24" fill="none" stroke="#50565B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                        <path d="M12 21.500a6.5 6.5 0 0 0 6.5-6.500c0-4.5-4-6-4.5-12-3.5 2-5 5-4.7 8-1-.5-1.7-1.5-1.8-2.700C6 10 5.5 12.5 5.5 15a6.5 6.5 0 0 0 6.5 6.500z" />
                    </svg>
                    난방
                </div>
            </div>
            <div style={s('display:grid; grid-template-columns:236px repeat(5,minmax(0,1fr))¦78px repeat(5,minmax(0,1fr)); align-items:center; padding:18px 0¦11px 0; border-top:1px solid #DDE1E4')}>
                <div style={s('display:flex; align-items:center¦∅; gap:16px¦5px; flex-direction:∅¦column')}>
                    <Pic w="116¦72" n="compare-tent" alt="숲속의 텐트" style={s('display:block; flex:none; width:116px¦72px; height:80px¦48px; border-radius:12px¦8px; object-fit:cover; filter:grayscale(.75)')} />
                    <span style={s('font-size:25px¦13px; line-height:1.25; font-weight:700; letter-spacing:-0.05em; color:#33383C; text-align:∅¦center')}>텐트</span>
                </div>
                <div style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:500; letter-spacing:-0.05em; color:#50565B; text-align:center')}>
                    <svg width={m ? '13' : '22'} height={m ? '13' : '22'} viewBox="0 0 20 20" fill="none" stroke="#8A9196" strokeWidth="2.6" strokeLinecap="round" style={s('flex:none')}>
                        <path d="M4 4L16 16M16 4L4 16" />
                    </svg>
                    불가
                </div>
                <div style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:700; letter-spacing:-0.05em; color:#33383C; text-align:center')}>푸세식</div>
                {[
                    ['없음'],
                    ['불가'],
                    ['불가'],
                ].map((v, i) => (
                    <div key={i} style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:500; letter-spacing:-0.05em; color:#50565B; text-align:center')}>
                        <svg width={m ? '13' : '22'} height={m ? '13' : '22'} viewBox="0 0 20 20" fill="none" stroke="#8A9196" strokeWidth="2.6" strokeLinecap="round" style={s('flex:none')}>
                            <path d="M4 4L16 16M16 4L4 16" />
                        </svg>
                        {v[0]}
                    </div>
                ))}
            </div>
            <div style={s('display:grid; grid-template-columns:236px repeat(5,minmax(0,1fr))¦78px repeat(5,minmax(0,1fr)); align-items:center; padding:18px 0¦11px 0; border-top:1px solid #DDE1E4')}>
                <div style={s('display:flex; align-items:center¦∅; gap:16px¦5px; flex-direction:∅¦column')}>
                    <Pic w="116¦72" n="compare-nomad-ger" alt="초원의 유목민 게르" style={s('display:block; flex:none; width:116px¦72px; height:80px¦48px; border-radius:12px¦8px; object-fit:cover; filter:grayscale(.75)')} />
                    <span style={s('font-size:25px¦13px; line-height:1.25; font-weight:700; letter-spacing:-0.05em; color:#33383C; text-align:∅¦center')}>
                        {m ? '유목민 게르' : <>유목민<br />게르</>}
                    </span>
                </div>
                {[
                    ['제한적'],
                    ['공용'],
                ].map((v, i) => (
                    <div key={i} style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:700; letter-spacing:-0.05em; color:#33383C; text-align:center')}>{v[0]}</div>
                ))}
                {[
                    ['없음'],
                    ['불가'],
                ].map((v, i) => (
                    <div key={i} style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:500; letter-spacing:-0.05em; color:#50565B; text-align:center')}>
                        <svg width={m ? '13' : '22'} height={m ? '13' : '22'} viewBox="0 0 20 20" fill="none" stroke="#8A9196" strokeWidth="2.6" strokeLinecap="round" style={s('flex:none')}>
                            <path d="M4 4L16 16M16 4L4 16" />
                        </svg>
                        {v[0]}
                    </div>
                ))}
                <div style={s('display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px¦3px; font-size:22px¦12.5px; line-height:1.25; font-weight:700; letter-spacing:-0.05em; color:#33383C; text-align:center')}>장작 화로</div>
            </div>
        </div>
        <p style={s('margin:18px 0 0¦10px 0 0; font-size:19px¦12px; line-height:1.55; letter-spacing:-0.02em; color:#50565B')}>※ 고급 게르가 없는 지역에서는 일반 게르 등 그 지역 숙소에서 묵어요.</p>
        <div style={s('position:relative; margin:96px -50px 0¦50px -20px 0; overflow:hidden; background:#020B1C; color:#fff; text-align:center')}>
            <Pic h="900¦480" className="kb" n="milkyway-dune" alt="모래언덕 위로 뜬 은하수" style={s('position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:58% 100%')} />
            <div style={s('position:absolute; inset:0; background:linear-gradient(180deg,rgba(2,11,28,.78) 0%,rgba(2,11,28,.42) 34%,rgba(2,11,28,.5) 62%,rgba(2,11,28,.86) 100%)')} />
            <div style={s('position:relative; padding:100px 50px 330px¦54px 20px 176px')}>
                <h3 data-mo="rise" style={s('margin:0; font-size:58px¦29px; line-height:1.36; letter-spacing:-0.045em; font-weight:800')}>여행을 맡기는 곳이 달라요</h3>
                <p data-mo="rise" style={s('margin:18px 0 0¦9px 0 0; font-size:30px¦16px; line-height:1.5; letter-spacing:-0.035em')}>
                    {'오랜 시간 쌓아 온 경험, '}
                    <b style={s('font-weight:800')}>숫자로 남은 기록입니다.</b>
                </p>
                <div data-mo="pop" data-d="150" style={s('margin-top:84px¦44px; white-space:nowrap; filter:drop-shadow(0 0 34px rgba(120,240,214,.45))¦drop-shadow(0 0 18px rgba(120,240,214,.45))')}>
                    <span className="whyshine" style={s('display:inline-flex; align-items:flex-end; color:transparent; background-image:linear-gradient(100deg,#A6F0E0 43%,#ffffff 50%,#A6F0E0 57%); background-size:300% 100%; background-position:100% 0; -webkit-background-clip:text; background-clip:text')}>
                        {[
                            ['padding:20px 28px 0 0¦10px 14px 0 0; font-family:Montserrat,Pretendard,sans-serif; font-size:400px¦200px; line-height:.76; font-weight:900; letter-spacing:-0.07em', String(years)],
                            ['font-size:128px¦64px; line-height:.92; font-weight:900; letter-spacing:-0.05em; padding-right:.06em', '년차'],
                        ].map((v, i) => (
                            <span key={i} style={s(v[0])}>{v[1]}</span>
                        ))}
                    </span>
                </div>
                <div data-mo="rise" data-live="" style={s('margin-top:70px¦38px')}>
                    <svg viewBox="0 0 760 210" style={s('display:block; width:100%; height:auto; overflow:visible')}>
                        <path className="tenline" d="M34 176L112 150L186 164L262 126L338 138L414 98L490 112L566 70L640 80L720 34" pathLength="1" strokeDasharray="1" fill="none" stroke="#A6F0E0" strokeWidth={m ? '4' : '2.5'} strokeLinejoin="round" opacity=".85" />
                        {[
                            ['0.00s', '34', '176', '14', 'M34 159Q36.0 174.0 51 176Q36.0 178.0 34 193Q32.0 178.0 17 176Q32.0 174.0 34 159z¦M34 154.75Q36.5 173.4 55.25 176Q36.5 178.6 34 197.25Q31.4 178.6 12.75 176Q31.4 173.4 34 154.75z', '#fff'],
                            ['0.32s', '112', '150', '9', 'M112 138Q113.4 148.6 124 150Q113.4 151.4 112 162Q110.6 151.4 100 150Q110.6 148.6 112 138z¦M112 135.0Q113.8 148.2 127.0 150Q113.8 151.8 112 165.0Q110.2 151.8 97.0 150Q110.2 148.2 112 135.0z', '#fff'],
                            ['0.64s', '186', '164', '9', 'M186 152Q187.4 162.6 198 164Q187.4 165.4 186 176Q184.6 165.4 174 164Q184.6 162.6 186 152z¦M186 149.0Q187.8 162.2 201.0 164Q187.8 165.8 186 179.0Q184.2 165.8 171.0 164Q184.2 162.2 186 149.0z', '#fff'],
                            ['0.96s', '262', '126', '9', 'M262 114Q263.4 124.6 274 126Q263.4 127.4 262 138Q260.6 127.4 250 126Q260.6 124.6 262 114z¦M262 111.0Q263.8 124.2 277.0 126Q263.8 127.8 262 141.0Q260.2 127.8 247.0 126Q260.2 124.2 262 111.0z', '#fff'],
                            ['1.28s', '338', '138', '9', 'M338 126Q339.4 136.6 350 138Q339.4 139.4 338 150Q336.6 139.4 326 138Q336.6 136.6 338 126z¦M338 123.0Q339.8 136.2 353.0 138Q339.8 139.8 338 153.0Q336.2 139.8 323.0 138Q336.2 136.2 338 123.0z', '#fff'],
                            ['1.60s', '414', '98', '9', 'M414 86Q415.4 96.6 426 98Q415.4 99.4 414 110Q412.6 99.4 402 98Q412.6 96.6 414 86z¦M414 83.0Q415.8 96.2 429.0 98Q415.8 99.8 414 113.0Q412.2 99.8 399.0 98Q412.2 96.2 414 83.0z', '#fff'],
                            ['1.92s', '490', '112', '9', 'M490 100Q491.4 110.6 502 112Q491.4 113.4 490 124Q488.6 113.4 478 112Q488.6 110.6 490 100z¦M490 97.0Q491.8 110.2 505.0 112Q491.8 113.8 490 127.0Q488.2 113.8 475.0 112Q488.2 110.2 490 97.0z', '#fff'],
                            ['2.24s', '566', '70', '9', 'M566 58Q567.4 68.6 578 70Q567.4 71.4 566 82Q564.6 71.4 554 70Q564.6 68.6 566 58z¦M566 55.0Q567.8 68.2 581.0 70Q567.8 71.8 566 85.0Q564.2 71.8 551.0 70Q564.2 68.2 566 55.0z', '#fff'],
                            ['2.56s', '640', '80', '9', 'M640 68Q641.4 78.6 652 80Q641.4 81.4 640 92Q638.6 81.4 628 80Q638.6 78.6 640 68z¦M640 65.0Q641.8 78.2 655.0 80Q641.8 81.8 640 95.0Q638.2 81.8 625.0 80Q638.2 78.2 640 65.0z', '#fff'],
                            ['2.88s', '720', '34', '14', 'M720 12Q722.6 31.4 742 34Q722.6 36.6 720 56Q717.4 36.6 698 34Q717.4 31.4 720 12z¦M720 6.5Q723.3 30.7 747.5 34Q723.3 37.3 720 61.5Q716.7 37.3 692.5 34Q716.7 30.7 720 6.5z', '#A6F0E0'],
                        ].map((v, i) => (
                            <g key={i} className="tenstar" style={s(`animation-delay:${v[0]}`)}>
                                <circle cx={v[1]} cy={v[2]} r={v[3]} fill="#A6F0E0" opacity=".22" />
                                <path d={pick(v[4])} fill={v[5]} />
                            </g>
                        ))}
                    </svg>
                    <div style={s('display:flex; justify-content:space-between; margin-top:8px¦4px')}>
                        {[
                            ['left', '#fff', '2017', '현지 여행사 설립'],
                            ['right', '#A6F0E0', String(now.getFullYear()), `몽골 투어 ${years}년차`],
                        ].map((v, i) => (
                            <div key={i} style={s(`text-align:${v[0]}`)}>
                                <div style={s(`font-family:Montserrat,Pretendard,sans-serif; font-size:38px¦20px; line-height:1.15; font-weight:800; letter-spacing:-0.03em; color:${v[1]}`)}>{v[2]}</div>
                                <div style={s('margin-top:6px¦3px; font-size:23px¦13px; line-height:1.4; font-weight:600; letter-spacing:-0.03em; color:#fff')}>{v[3]}</div>
                            </div>
                        ))}
                    </div>
                </div>
                {reviewCount > 0 && <>
                    <div data-mo="rise" style={s('margin-top:56px¦30px; font-size:30px¦16px; line-height:1.4; font-weight:600; letter-spacing:-0.035em')}>
                    {'홈페이지 고객 후기 '}
                    <span style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:62px¦32px; line-height:1; font-weight:800; letter-spacing:-0.04em; vertical-align:-6px¦-3px; margin:0 4px 0 8px¦0 2px 0 4px')}>{reviewCount}</span>
                    건
                </div>
                <div style={s('margin-top:12px¦6px; font-size:18px¦12px; line-height:1.4; color:#D3DEE8')}>{`후기 수는 ${now.getFullYear()}년 ${now.getMonth() + 1}월 홈페이지 기준`}</div>
                </>}
            </div>
        </div>
        <div style={s('position:relative; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px¦10px; margin-top:-230px¦-122px')}>
            <div data-mo="rise" data-d="0" style={s('border-radius:26px¦16px; background:#fff; box-shadow:0 18px 50px rgba(2,11,28,.22)¦0 10px 28px rgba(2,11,28,.22); padding:38px 30px 32px¦20px 15px 17px; text-align:center')}>
                <div style={s('display:flex; align-items:center; justify-content:center; width:124px¦66px; height:124px¦66px; margin:0 auto; border-radius:50%; background:#02705E')}>
                    <svg width={m ? '36' : '68'} height={m ? '36' : '68'} viewBox="0 0 24 24" fill="none" stroke="#A6F0E0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                        <path d="M4 4.500h4.200l1.8 4.7-2.3 1.700a13 13 0 0 0 5.4 5.400l1.7-2.3 4.7 1.800V20a1.5 1.5 0 0 1-1.6 1.500C10.5 21 3 13.5 2.5 6A1.5 1.5 0 0 1 4 4.500zM14.5 3a7 7 0 0 1 6.5 6.500M14.5 6.700a3.3 3.3 0 0 1 2.8 2.8" />
                    </svg>
                </div>
                <div style={s('margin-top:22px¦11px; font-size:24px¦13.5px; line-height:1.4; font-weight:700; letter-spacing:-0.03em; color:#02705E')}>상담</div>
                <h4 style={s('margin:6px 0 0¦3px 0 0; font-size:50px¦26px; line-height:1.34; letter-spacing:-0.055em; font-weight:800; color:#111315')}>
                    <span style={s('padding:0 10px¦0 5px; background:linear-gradient(transparent 56%,#A6F0E0 56%,#A6F0E0 94%,transparent 94%)')}>한국 대리점</span>
                    <br />
                    운영
                </h4>
            </div>
            <div data-mo="rise" data-d="120" style={s('border-radius:26px¦16px; background:#fff; box-shadow:0 18px 50px rgba(2,11,28,.22)¦0 10px 28px rgba(2,11,28,.22); padding:38px 30px 32px¦20px 15px 17px; text-align:center')}>
                <div style={s('display:flex; align-items:center; justify-content:center; width:124px¦66px; height:124px¦66px; margin:0 auto; border-radius:50%; background:#02705E')}>
                    <svg width={m ? '36' : '68'} height={m ? '36' : '68'} viewBox="0 0 24 24" fill="none" stroke="#A6F0E0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={s('flex:none')}>
                        {[
                            ['M12 21.500s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z'],
                            ['M8.7 9.700l2.3 2.3 4.3-4.5'],
                        ].map((v, i) => (
                            <path key={i} d={v[0]} />
                        ))}
                    </svg>
                </div>
                <div style={s('margin-top:22px¦11px; font-size:24px¦13.5px; line-height:1.4; font-weight:700; letter-spacing:-0.03em; color:#02705E')}>운영</div>
                <h4 style={s('margin:6px 0 0¦3px 0 0; font-size:50px¦26px; line-height:1.34; letter-spacing:-0.055em; font-weight:800; color:#111315')}>
                    <span style={s('padding:0 10px¦0 5px; background:linear-gradient(transparent 56%,#A6F0E0 56%,#A6F0E0 94%,transparent 94%)')}>현지 직접</span>
                    <br />
                    운영
                </h4>
            </div>
        </div>
        <div data-mo="rise" style={s('margin-top:44px¦24px; border-radius:26px¦16px; background:#F1F2F3; padding:34px 0 40px¦18px 0 21px')}>
            <div style={s('text-align:center; font-size:28px¦15px; line-height:1.4; font-weight:800; letter-spacing:-0.04em; color:#33383C')}>타 여행사</div>
            <div data-live="" style={s('display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin-top:24px¦13px')}>
                {[
                    ['0s', '전화 상담 어려움'],
                    ['0.7s', '중간 대리 과정'],
                ].map((v, i) => (
                    <div key={i} style={s('display:flex; flex-direction:column; align-items:center; text-align:center')}>
                        <div className="nohit" style={s(`animation-delay:${v[0]}; display:flex; align-items:center; justify-content:center; width:116px¦62px; height:116px¦62px; border-radius:50%; background:#fff; box-shadow:0 6px 20px rgba(17,19,21,.08)¦0 3px 11px rgba(17,19,21,.08)`)}>
                            <svg className="nox" width={m ? '33' : '62'} height={m ? '33' : '62'} viewBox="0 0 24 24" fill="none" stroke="#E5484D" strokeWidth="3.6" strokeLinecap="round">
                                <path pathLength="1" style={s(`animation-delay:${v[0]}`)} d="M5 5L19 19" />
                                <path pathLength="1" style={s(`animation-delay:${v[0]}`)} d="M19 5L5 19" />
                            </svg>
                        </div>
                        <div style={s('position:relative; margin-top:22px¦12px; font-size:32px¦17px; line-height:1.35; font-weight:700; letter-spacing:-0.045em; color:#50565B; white-space:nowrap')}>{v[1]}</div>
                    </div>
                ))}
            </div>
        </div>
    </section>
    );
}
