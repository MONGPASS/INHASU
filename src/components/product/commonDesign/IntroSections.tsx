import type { Kit } from './kit';
import { useId } from 'react';
import { yearsInBusiness, type CommonTour, type Shot } from './tourModel';

// 오너 디자인을 옮긴 화면 — 색·치수·움직임은 디자인 값 그대로 쓴다. 상품마다 달라지는 값은 tourModel.ts가 만든다.

export function CoverSection({ k, cover }: { k: Kit; cover: CommonTour['cover'] }) {
    const { s, Pic } = k;
    // 제목이 길면 860·430 폭 안에 한 줄이 들어가도록 글자를 줄인다
    const longest = Math.max(...cover.lines.map((line) => [...line].reduce((sum, c) => sum + (c === ' ' ? 0.3 : /[ -~·]/.test(c) ? 0.6 : 0.94), 0)));
    const size = `${Math.min(104, Math.floor(760 / longest))}px¦${Math.min(55, Math.floor(386 / longest))}px`;
    return (
    <section style={s('position:relative; height:1260px¦690px; overflow:hidden; background:#00243A')}>
        <Pic h="1180¦640" className="kb" n={cover.photo} alt="" style={{ ...s('position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:50% 50%'), objectPosition: cover.pos ?? '50% 50%' }} />
        <div style={s('position:absolute; inset:0; background:linear-gradient(180deg,rgba(0,26,42,.8) 0%,rgba(0,26,42,.68) 20%,rgba(0,26,42,.62) 34%,rgba(0,26,42,.34) 52%,rgba(0,26,42,.03) 66%,rgba(0,20,32,.1) 78%,rgba(0,20,32,.5) 100%)')} />
        <div data-mo="rise" style={s('position:absolute; left:0; right:0; top:100px¦56px; text-align:center; color:#fff')}>
            <div style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:23px¦13px; font-style:italic; font-weight:800; letter-spacing:.06em; color:#91FEE0')}>{cover.eyebrow}</div>
            <h1 style={s(`margin:34px 0 0¦18px 0 0; font-size:${size}; line-height:1.14; font-weight:900; letter-spacing:-0.055em; text-shadow:0 3px 10px rgba(0,20,32,.45),0 8px 40px rgba(0,20,32,.5)`)}>
                {cover.lines.map((line) => <span key={line} style={s('display:block')}>{line}</span>)}
                <span style={s('color:#3FF2CB; display:block; font-size:56px¦32px; letter-spacing:-0.05em; margin-top:8px¦4px')}>{cover.tag}</span>
            </h1>
            <p style={s('margin:32px 0 0¦17px 0 0; font-size:30px¦17px; line-height:1.55; font-weight:600; letter-spacing:-0.03em; text-shadow:0 2px 14px rgba(0,30,50,.7)')}>
                우리 일행끼리만 떠나는
                <br />
                {cover.sub}
            </p>
        </div>
        <div style={s('position:absolute; right:44px¦20px; bottom:52px¦24px; font-family:Montserrat,Pretendard,sans-serif; font-size:28px¦16px; font-style:italic; font-weight:800; line-height:1.08; text-align:right; color:#fff; text-shadow:0 2px 12px rgba(0,30,50,.6)')}>
            MILKY WAY
            <br />
            MONGOLIA
        </div>
    </section>
    );
}

export function ReasonSection({ k, reasons, worries, stayWord }: { k: Kit; reasons: CommonTour['reasons']; worries: CommonTour['worries']; stayWord: string }) {
    const { m, s, Pic } = k;
    return (
    <section style={s('position:relative¦relative; overflow:hidden¦hidden; background:#ffffff¦∅; padding:130px 50px 130px¦72px 22px 72px; background-color:∅¦#ffffff')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>수많은 여행사 속,</span>
                <br />
                은하수를 선택하는 이유
            </h2>
        </div>
        <div style={s('height:36px¦20px')} />
        <div data-mo="rise" style={s('position:relative; margin-top:28px¦16px; border-radius:22px¦16px; overflow:hidden; background:#fff; box-shadow:0 6px 26px rgba(17,19,21,.08)¦0 3px 16px rgba(17,19,21,.08)')}>
            <svg width={m ? '74' : '128'} height={m ? '74' : '128'} viewBox="0 0 100 100" style={s('position:absolute; right:0; top:0; z-index:1')}>
                <path d="M0 0H100V100Z" fill="#111315" />
            </svg>
            <div style={s('position:absolute; z-index:2; right:25px¦14px; top:12px¦6px; font-family:Montserrat,Pretendard,sans-serif; font-size:42px¦24px; line-height:1.2; font-weight:700; color:#fff')}>1</div>
            <div style={s('position:relative; z-index:1; padding:48px 120px 0 48px¦26px 58px 0 22px')}>
                <h3 style={s('margin:0; font-size:42px¦22.5px; line-height:1.3; letter-spacing:-0.045em; font-weight:800; color:#111315')}>우리 일행만의 프라이빗 여행</h3>
                <p style={s('margin:14px 0 0¦8px 0 0; font-size:28px¦16px; line-height:1.5; letter-spacing:-0.04em; color:#33383C')}>
                    <b style={s('font-weight:700; color:#111315')}>다른 팀과 섞이지 않고</b>
                    <br />
                    처음부터 끝까지 우리끼리 다녀요.
                </p>
            </div>
            <div style={s('margin-top:8px¦4px; -webkit-mask-image:linear-gradient(transparent,#000 34%); mask-image:linear-gradient(transparent,#000 34%)')}>
                <Pic w="430¦386" n={reasons[0].photo} alt={reasons[0].alt} style={s(`display:block; width:100%; height:330px¦176px; object-fit:cover; object-position:${reasons[0].pos ?? '50% 50%'}`)} />
            </div>
        </div>
        <div data-mo="rise" style={s('position:relative; margin-top:28px¦16px; border-radius:22px¦16px; overflow:hidden; background:#fff; box-shadow:0 6px 26px rgba(17,19,21,.08)¦0 3px 16px rgba(17,19,21,.08)')}>
            <svg width={m ? '74' : '128'} height={m ? '74' : '128'} viewBox="0 0 100 100" style={s('position:absolute; right:0; top:0; z-index:1')}>
                <path d="M0 0H100V100Z" fill="#111315" />
            </svg>
            <div style={s('position:absolute; z-index:2; right:25px¦14px; top:12px¦6px; font-family:Montserrat,Pretendard,sans-serif; font-size:42px¦24px; line-height:1.2; font-weight:700; color:#fff')}>2</div>
            <div style={s('position:relative; z-index:1; padding:48px 120px 0 48px¦26px 58px 0 22px')}>
                <h3 style={s('margin:0; font-size:42px¦22.5px; line-height:1.3; letter-spacing:-0.045em; font-weight:800; color:#111315')}>직접 보고 고른 숙소</h3>
                <p style={s('margin:14px 0 0¦8px 0 0; font-size:28px¦16px; line-height:1.5; letter-spacing:-0.04em; color:#33383C')}>
                    현지 답사를 거듭하며
                    <br />
                    <b style={s('font-weight:700; color:#111315; padding:2px 8px¦1px 5px; margin-left:-8px¦-5px; background:#A6F0E0; box-decoration-break:clone; -webkit-box-decoration-break:clone')}>{`저희 눈으로 확인한 ${stayWord}`}</b>
                    에서 쉬어요.
                </p>
            </div>
            <div style={s('margin-top:8px¦4px; -webkit-mask-image:linear-gradient(transparent,#000 34%); mask-image:linear-gradient(transparent,#000 34%)')}>
                <Pic w="430¦386" n={reasons[1].photo} alt={reasons[1].alt} style={s(`display:block; width:100%; height:330px¦176px; object-fit:cover; object-position:${reasons[1].pos ?? '50% 50%'}`)} />
            </div>
        </div>
        <div data-mo="rise" style={s('position:relative; margin-top:28px¦16px; border-radius:22px¦16px; overflow:hidden; background:#fff; box-shadow:0 6px 26px rgba(17,19,21,.08)¦0 3px 16px rgba(17,19,21,.08)')}>
            <svg width={m ? '74' : '128'} height={m ? '74' : '128'} viewBox="0 0 100 100" style={s('position:absolute; right:0; top:0; z-index:1')}>
                <path d="M0 0H100V100Z" fill="#111315" />
            </svg>
            <div style={s('position:absolute; z-index:2; right:25px¦14px; top:12px¦6px; font-family:Montserrat,Pretendard,sans-serif; font-size:42px¦24px; line-height:1.2; font-weight:700; color:#fff')}>3</div>
            <div style={s('position:relative; z-index:1; padding:48px 120px 0 48px¦26px 58px 0 22px')}>
                <h3 style={s('margin:0; font-size:42px¦22.5px; line-height:1.3; letter-spacing:-0.045em; font-weight:800; color:#111315')}>한국어가 통하는 안내</h3>
                <p style={s('margin:14px 0 0¦8px 0 0; font-size:28px¦16px; line-height:1.5; letter-spacing:-0.04em; color:#33383C')}>
                    <b style={s('font-weight:700; color:#111315')}>한국 유학 경험과 가이드 자격을 갖춘</b>
                    <br />
                    현지 가이드가 함께해요.
                </p>
            </div>
            <div style={s('margin-top:8px¦4px; -webkit-mask-image:linear-gradient(transparent,#000 34%); mask-image:linear-gradient(transparent,#000 34%)')}>
                <Pic w="430¦386" n={reasons[2].photo} alt={reasons[2].alt} style={s(`display:block; width:100%; height:330px¦176px; object-fit:cover; object-position:${reasons[2].pos ?? '50% 50%'}`)} />
            </div>
        </div>
        <div style={s('margin-top:28px¦16px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr))¦minmax(0,1fr); gap:18px¦11px')}>
            {worries.map((w, i) => (
                <div key={i} data-mo="rise" data-d={!m && i % 2 ? 140 : 0} style={s('position:relative; height:399px¦118px; border-radius:22px¦16px; overflow:hidden; background:#fff; box-shadow:0 6px 22px rgba(17,19,21,.08)¦0 3px 14px rgba(17,19,21,.08)')}>
                    <div style={s(`position:absolute; left:0¦∅; right:0; bottom:0; height:232px¦∅; -webkit-mask-image:linear-gradient(transparent,#000 36%)¦linear-gradient(90deg,transparent,#000 ${w.shot.fade ?? '46%'}); mask-image:linear-gradient(transparent,#000 36%)¦linear-gradient(90deg,transparent,#000 ${w.shot.fade ?? '46%'}); top:∅¦0; width:∅¦190px`)}>
                        <Pic w="371¦190" h="232¦118" n={w.shot.photo} alt={w.shot.alt} style={s(`display:block; width:100%; height:100%; object-fit:cover; object-position:${w.shot.pos ?? '50% 50%'}`)} />
                    </div>
                    <svg width={m ? '50' : '92'} height={m ? '50' : '92'} viewBox="0 0 100 100" style={s('position:absolute; right:0; top:0; z-index:2')}>
                        <path d="M0 0H100V100Z" fill="#111315" />
                    </svg>
                    <div style={s('position:absolute; z-index:3; right:17px¦9px; top:8px¦3px; font-family:Montserrat,Pretendard,sans-serif; font-size:30px¦17px; line-height:1.2; font-weight:700; color:#fff')}>{i + 4}</div>
                    <div style={s('position:relative; z-index:1; padding:28px 20px 0 26px¦0 0 0 18px; height:∅¦118px; display:∅¦flex; flex-direction:∅¦column; justify-content:∅¦center')}>
                        <div style={s('font-size:20px¦13px; line-height:1.4; letter-spacing:-0.03em; color:#666C71')}>{w.ask}</div>
                        <h3 style={s('margin:8px 0 0¦4px 0 0; font-size:28px¦17px; line-height:1.5; letter-spacing:-0.05em; font-weight:600; color:#111315')}>
                            {w.answer[0]}
                            <br />
                            <b style={s('font-weight:800; padding:1px 7px¦1px 5px; margin-left:-7px¦-5px; background:#A6F0E0')}>{w.answer[1]}</b>
                        </h3>
                    </div>
                </div>
            ))}
        </div>
        <div style={s('margin-top:52px¦28px; text-align:center; font-family:Montserrat,Pretendard,sans-serif; font-size:17px¦11.5px; font-weight:500; letter-spacing:.04em; color:#666C71')}>SINCE 2017 | LOCAL TOUR COMPANY IN MONGOLIA</div>
    </section>
    );
}

export function BrandSection({ k, brand }: { k: Kit; brand: CommonTour['brand'] }) {
    const { s, Pic } = k;
    return (
    <section style={s('background:#fff; padding:130px 0 120px¦72px 0 64px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:72px¦38px; line-height:1.28; letter-spacing:-0.04em; font-weight:800; color:#111315')}>
                {brand.lines[0]}
                <br />
                <span style={s('color:#02705E')}>{brand.lines[1]}</span>
            </h2>
            <p style={s('margin:28px 0 0¦16px 0 0; font-size:28px¦16.5px; line-height:1.6; letter-spacing:-0.03em; color:#111315')}>
                <b>{`${yearsInBusiness(new Date())}년차,`}</b>
                {' 몽골 은하수만 전문으로 하는 현지 여행사'}
                <br />
                <b>몽골리아 은하수가 답입니다</b>
            </p>
        </div>
        <div style={s('margin-top:64px¦36px')}>
            <Pic n={brand.shot.photo} alt={brand.shot.alt} style={s(`display:block; width:100%; height:700px¦360px; object-fit:cover; object-position:${brand.shot.pos ?? '50% 60%'}`)} />
        </div>
    </section>
    );
}

export function WorrySection({ k }: { k: Kit }) {
    const { m, s } = k;
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    return (
    <section style={s('position:relative; overflow:hidden; background:linear-gradient(#DDF3ED,#F0FAF7 78%,#fff); padding:130px 50px 80px¦72px 22px 44px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>몽골 여행 걱정되시나요?</span>
                <br />
                은하수가 먼저 답할게요
            </h2>
        </div>
        <div style={s('margin-top:80px¦46px')}>
            <div style={s('display:flex; justify-content:flex-end; margin-top:52px¦31px; padding-right:30px¦14px')}>
                <div data-mo="pop" data-d="0" style={s('position:relative; filter:drop-shadow(0 7px 9px rgba(12,60,52,.16))¦drop-shadow(0 4px 6px rgba(12,60,52,.16))')}>
                    <div style={s('padding:27px 40px¦14px 18px; padding-right:70px¦40px; border-radius:99px; background:#fff; font-size:31px¦17px; line-height:1.4; letter-spacing:-0.04em; font-weight:500; color:#33393D; white-space:nowrap')}>
                        {'문의했는데 '}
                        <b style={s('font-weight:800; color:#111315; background:linear-gradient(transparent 60%,#BDEFE3 60%)')}>답장이 너무 늦어요</b>
                    </div>
                    <svg width={m ? '24' : '40'} height={m ? '20' : '34'} viewBox="0 0 40 34" style={s('position:absolute; right:74px¦42px; bottom:-29px¦-17px')}>
                        <path d="M6 0H40Q34 24 4 34Q20 18 6 0z" fill="#fff" />
                    </svg>
                    <div style={s('position:absolute; right:-26px¦-12px; top:-28px¦-18px; width:84px¦50px; height:84px¦50px')} className="bob">
                        <svg width={m ? '50' : '84'} height={m ? '50' : '84'} viewBox="0 0 64 64" style={s('display:block')}>
                            <defs>
                                <radialGradient id={`ctd-fmad-${uid}`} cx=".38" cy=".28" r=".8">
                                    {[
                                        ['0', '#FF9A7A'],
                                        ['.55', '#F0503C'],
                                        ['1', '#B92A1E'],
                                    ].map((v, i) => (
                                        <stop key={i} offset={v[0]} stopColor={v[1]} />
                                    ))}
                                </radialGradient>
                            </defs>
                            <circle cx="32" cy="32" r="30" fill={`url(#ctd-fmad-${uid})`} />
                            <ellipse cx="24" cy="10" rx="11" ry="4.5" fill="#fff" fillOpacity=".35" />
                            <path d="M15 22l12 6M49 22l-12 6" fill="none" stroke="#3B2410" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                            {[
                                ['23', '32', '5.5', '#fff'],
                                ['23', '32.8', '3', '#3B2410'],
                                ['41', '32', '5.5', '#fff'],
                                ['41', '32.8', '3', '#3B2410'],
                            ].map((v, i) => (
                                <circle key={i} cx={v[0]} cy={v[1]} r={v[2]} fill={v[3]} />
                            ))}
                            <path d="M23 48q9-8 18 0" fill="none" stroke="#3B2410" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                </div>
            </div>
            <div style={s('display:flex; justify-content:flex-start; margin-top:52px¦31px; padding-left:0px')}>
                <div data-mo="pop" data-d="350" style={s('position:relative; filter:drop-shadow(0 7px 9px rgba(12,60,52,.16))¦drop-shadow(0 4px 6px rgba(12,60,52,.16))')}>
                    <div style={s('padding:27px 40px¦14px 18px; padding-left:70px¦40px; border-radius:99px; background:#fff; font-size:31px¦17px; line-height:1.4; letter-spacing:-0.04em; font-weight:500; color:#33393D; white-space:nowrap')}>
                        {'현지에서 '}
                        <b style={s('font-weight:800; color:#111315; background:linear-gradient(transparent 60%,#BDEFE3 60%)')}>추가 요금이 자꾸 붙어요</b>
                    </div>
                    <svg width={m ? '24' : '40'} height={m ? '20' : '34'} viewBox="0 0 40 34" style={s('position:absolute; left:74px¦42px; bottom:-29px¦-17px')}>
                        <path d="M34 0H0Q6 24 36 34Q20 18 34 0z" fill="#fff" />
                    </svg>
                    <div style={s('position:absolute; left:-26px¦-12px; top:-28px¦-18px; width:84px¦50px; height:84px¦50px')} className="bob">
                        <svg width={m ? '50' : '84'} height={m ? '50' : '84'} viewBox="0 0 64 64" style={s('display:block')}>
                            <defs>
                                <radialGradient id={`ctd-fshock-${uid}`} cx=".38" cy=".28" r=".8">
                                    {[
                                        ['0', '#FFEFA6'],
                                        ['.55', '#FFCB3D'],
                                        ['1', '#E6921A'],
                                    ].map((v, i) => (
                                        <stop key={i} offset={v[0]} stopColor={v[1]} />
                                    ))}
                                </radialGradient>
                            </defs>
                            <circle cx="32" cy="32" r="30" fill={`url(#ctd-fshock-${uid})`} />
                            <ellipse cx="24" cy="10" rx="11" ry="4.5" fill="#fff" fillOpacity=".35" />
                            <path d="M4.5 26A28 28 0 0 1 59.5 26Q32 34 4.5 26z" fill="#8CC8F0" fillOpacity=".6" />
                            <path d="M15 17q5-5 10-3M49 17q-5-5-10-3" fill="none" stroke="#3B2410" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                            {[
                                ['22', '28', '7.5', '#fff'],
                                ['22', '28.8', '2.8', '#3B2410'],
                                ['42', '28', '7.5', '#fff'],
                                ['42', '28.8', '2.8', '#3B2410'],
                            ].map((v, i) => (
                                <circle key={i} cx={v[0]} cy={v[1]} r={v[2]} fill={v[3]} />
                            ))}
                            <ellipse cx="32" cy="47" rx="6.5" ry="8" fill="#3B2410" />
                        </svg>
                    </div>
                </div>
            </div>
            <div style={s('display:flex; justify-content:flex-end; margin-top:52px¦31px; padding-right:0px')}>
                <div data-mo="pop" data-d="700" style={s('position:relative; filter:drop-shadow(0 7px 9px rgba(12,60,52,.16))¦drop-shadow(0 4px 6px rgba(12,60,52,.16))')}>
                    <div style={s('padding:27px 40px¦14px 18px; padding-right:70px¦40px; border-radius:99px; background:#fff; font-size:31px¦17px; line-height:1.4; letter-spacing:-0.04em; font-weight:500; color:#33393D; white-space:nowrap')}>
                        {'몽골어를 몰라서 '}
                        <b style={s('font-weight:800; color:#111315; background:linear-gradient(transparent 60%,#BDEFE3 60%)')}>말이 안 통할까 불안해요</b>
                    </div>
                    <svg width={m ? '24' : '40'} height={m ? '20' : '34'} viewBox="0 0 40 34" style={s('position:absolute; right:74px¦42px; bottom:-29px¦-17px')}>
                        <path d="M6 0H40Q34 24 4 34Q20 18 6 0z" fill="#fff" />
                    </svg>
                    <div style={s('position:absolute; right:-26px¦-12px; top:-28px¦-18px; width:84px¦50px; height:84px¦50px')} className="bob">
                        <svg width={m ? '50' : '84'} height={m ? '50' : '84'} viewBox="0 0 64 64" style={s('display:block')}>
                            <defs>
                                <radialGradient id={`ctd-fworry-${uid}`} cx=".38" cy=".28" r=".8">
                                    {[
                                        ['0', '#FFEFA6'],
                                        ['.55', '#FFCB3D'],
                                        ['1', '#E6921A'],
                                    ].map((v, i) => (
                                        <stop key={i} offset={v[0]} stopColor={v[1]} />
                                    ))}
                                </radialGradient>
                            </defs>
                            <circle cx="32" cy="32" r="30" fill={`url(#ctd-fworry-${uid})`} />
                            <ellipse cx="24" cy="10" rx="11" ry="4.5" fill="#fff" fillOpacity=".35" />
                            <path d="M14 24q5-6 11-6M50 24q-5-6-11-6" fill="none" stroke="#3B2410" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                            {[
                                ['23', '30', '6.5', '#fff'],
                                ['23', '30.8', '3', '#3B2410'],
                                ['41', '30', '6.5', '#fff'],
                                ['41', '30.8', '3', '#3B2410'],
                            ].map((v, i) => (
                                <circle key={i} cx={v[0]} cy={v[1]} r={v[2]} fill={v[3]} />
                            ))}
                            <rect x="17" y="39" width="30" height="11" rx="5.5" fill="#fff" stroke="#3B2410" strokeWidth="2.6" />
                            <path d="M24.5 39v11M32 39v11M39.5 39v11M17.5 44.500h29" fill="none" stroke="#3B2410" strokeWidth="1.5" />
                            <path d="M53 20q5 7 0 9.500q-5-2.5 0-9.500z" fill="#6FC3F5" />
                        </svg>
                    </div>
                </div>
            </div>
            <div style={s('display:flex; justify-content:flex-start; margin-top:52px¦31px; padding-left:34px¦14px')}>
                <div data-mo="pop" data-d="1050" style={s('position:relative; filter:drop-shadow(0 7px 9px rgba(12,60,52,.16))¦drop-shadow(0 4px 6px rgba(12,60,52,.16))')}>
                    <div style={s('padding:27px 40px¦14px 18px; padding-left:70px¦40px; border-radius:99px; background:#fff; font-size:31px¦17px; line-height:1.4; letter-spacing:-0.04em; font-weight:500; color:#33393D; white-space:nowrap')}>
                        <b style={s('font-weight:800; color:#111315; background:linear-gradient(transparent 60%,#BDEFE3 60%)')}>찬물 샤워, 재래식 화장실</b>
                        은 힘들어요
                    </div>
                    <svg width={m ? '24' : '40'} height={m ? '20' : '34'} viewBox="0 0 40 34" style={s('position:absolute; left:74px¦42px; bottom:-29px¦-17px')}>
                        <path d="M34 0H0Q6 24 36 34Q20 18 34 0z" fill="#fff" />
                    </svg>
                    <div style={s('position:absolute; left:-26px¦-12px; top:-28px¦-18px; width:84px¦50px; height:84px¦50px')} className="bob">
                        <svg width={m ? '50' : '84'} height={m ? '50' : '84'} viewBox="0 0 64 64" style={s('display:block')}>
                            <defs>
                                <radialGradient id={`ctd-fcold-${uid}`} cx=".38" cy=".28" r=".8">
                                    {[
                                        ['0', '#D3F0FF'],
                                        ['.55', '#79C4F2'],
                                        ['1', '#3E86C8'],
                                    ].map((v, i) => (
                                        <stop key={i} offset={v[0]} stopColor={v[1]} />
                                    ))}
                                </radialGradient>
                            </defs>
                            <circle cx="32" cy="32" r="30" fill={`url(#ctd-fcold-${uid})`} />
                            <ellipse cx="24" cy="10" rx="11" ry="4.5" fill="#fff" fillOpacity=".35" />
                            <path d="M14 24l10-4M50 24l-10-4" fill="none" stroke="#3B2410" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                            {[
                                ['22', '30', '5.5', '#fff'],
                                ['22', '30.8', '3', '#3B2410'],
                                ['42', '30', '5.5', '#fff'],
                                ['42', '30.8', '3', '#3B2410'],
                            ].map((v, i) => (
                                <circle key={i} cx={v[0]} cy={v[1]} r={v[2]} fill={v[3]} />
                            ))}
                            <rect x="17" y="39" width="30" height="11" rx="5.5" fill="#fff" stroke="#3B2410" strokeWidth="2.6" />
                            {[
                                ['M24.5 39v11M32 39v11M39.5 39v11M17.5 44.500h29', 'none', '#3B2410', '1.5'],
                                ['M20 51l2.5 8 2.5-8zM29 51l3 10 3-10zM39 51l2.5 7 2.5-7z', '#EAF8FF', '#79C4F2', '1'],
                            ].map((v, i) => (
                                <path key={i} d={v[0]} fill={v[1]} stroke={v[2]} strokeWidth={v[3]} />
                            ))}
                        </svg>
                    </div>
                </div>
            </div>
        </div>
        <svg width="16" height={m ? '42' : '64'} viewBox="0 0 16 64" style={s('display:block; margin:84px auto 40px¦50px auto 24px')}>
            <rect x="1" y="0" width="14" height="40" rx="7" fill="#06C4A0" />
            <circle cx="8" cy="56" r="7" fill="#06C4A0" />
        </svg>
    </section>
    );
}

export function PillarSection({ k, stayWord, road }: { k: Kit; stayWord: string; road: Shot }) {
    const { m, s, Pic } = k;
    return (
    <section style={s('background:#fff; padding:120px 0 0¦66px 0 0')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>처음 가는 몽골도 괜찮도록,</span>
                <br />
                네 가지를 먼저 챙겼어요
            </h2>
        </div>
        <div style={s('display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin:64px 110px 0¦36px 36px 0; border-top:2px solid #111315; border-bottom:2px solid #111315')}>
            {[
                ['0', 'padding:56px 10px 52px¦28px 6px 26px; text-align:center; border-right:1px solid #B9BAB5; border-bottom:1px solid #B9BAB5', 'PRIVATE', '프라이빗', '우리 일행만 이동'],
                ['150', 'padding:56px 10px 52px¦28px 6px 26px; text-align:center; border-bottom:1px solid #B9BAB5', 'STAY', '숙소', `직접 확인한 ${stayWord}`],
                ['0', 'padding:56px 10px 52px¦28px 6px 26px; text-align:center; border-right:1px solid #B9BAB5', 'CAR', '이동', '인원에 맞춘 전용차'],
                ['150', 'padding:56px 10px 52px¦28px 6px 26px; text-align:center', 'GUIDE', '안내', '한국어 가이드 동행'],
            ].map((v, i) => (
                <div key={i} data-mo="rise" data-d={v[0]} style={s(v[1])}>
                    <svg width={m ? '26' : '42'} height={m ? '26' : '42'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#02705E">
                        {[
                            ['M21 11.5A9 9 0 1 1 16 4'],
                            ['M8 11.5l3.5 3.5L21 5.5'],
                        ].map((v, i) => (
                            <path key={i} d={v[0]} />
                        ))}
                    </svg>
                    <div style={s('font-family:Montserrat,Pretendard,sans-serif; margin-top:18px¦9px; font-size:20px¦12px; font-weight:500; color:#5A6065')}>{v[2]}</div>
                    <h3 style={s('margin:8px 0 0¦4px 0 0; font-size:46px¦25px; line-height:1.3; letter-spacing:-0.04em; font-weight:700; color:#111315')}>{v[3]}</h3>
                    <div style={s('margin-top:10px¦5px; font-size:28px¦16px; letter-spacing:-0.03em; color:#111315')}>{v[4]}</div>
                </div>
            ))}
        </div>
        <div style={s('margin-top:80px¦44px')}>
            <Pic n={road.photo} alt={road.alt} style={{ ...s('display:block; width:100%; height:620px¦320px; object-fit:cover'), objectPosition: road.pos ?? '50% 70%' }} />
        </div>
    </section>
    );
}
