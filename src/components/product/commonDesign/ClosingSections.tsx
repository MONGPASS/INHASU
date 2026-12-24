import type { Kit } from './kit';
import { useFlowStyle } from './motion';
import type { ReviewWall } from './reviewPicks';
import type { CommonTour, Shot } from './tourModel';

// 오너 디자인을 옮긴 화면 — 색·치수·움직임은 디자인 값 그대로 쓴다. 상품마다 달라지는 값은 tourModel.ts가 만든다.

export function AndSection({ k }: { k: Kit }) {
    const { s } = k;
    return (
    <section style={s('background:#fff; padding:110px 0 70px¦60px 0 38px; text-align:center')}>
        <div data-mo="rise">
            {[
                ['font-family:Montserrat,Pretendard,sans-serif; font-size:40px¦24px; line-height:1; font-weight:700; color:#06C4A0', '+'],
                ['margin-top:18px¦10px; font-size:98px¦52px; line-height:1.25; font-weight:900; letter-spacing:-0.05em; color:#111315', '그리고,'],
            ].map((v, i) => (
                <div key={i} style={s(v[0])}>{v[1]}</div>
            ))}
        </div>
        <div style={s('width:3px¦2px; height:96px¦54px; margin:22px auto 0¦12px auto 0; background:linear-gradient(#06C4A0,rgba(6,196,160,0))')} />
    </section>
    );
}

export function NightSection({ k }: { k: Kit }) {
    const { s, Pic } = k;
    return (
    <section style={s('background:#02100E')}>
        <div data-live="" style={s('position:relative; height:760px¦440px; overflow:hidden')}>
            <Pic h="900¦480" className="kb" n="milkyway-gers" alt="은하수 아래 나란히 선 게르" style={s('position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:44% 60%; filter:brightness(1.2)')} />
            <div style={s('position:absolute; inset:0; background:radial-gradient(ellipse 60% 34% at 50% 44%,rgba(2,16,14,.5),rgba(2,16,14,0)),linear-gradient(rgba(2,16,14,0) 70%,rgba(2,16,14,.5))')} />
            {[
                ['-10%', '2%', '1s'],
                ['66%', '3%', '4.2s'],
            ].map((v, i) => (
                <div key={i} className="shoot" style={s(`position:absolute; left:${v[0]}; top:${v[1]}; width:170px¦95px; height:3px¦2px; border-radius:9px; background:linear-gradient(90deg,rgba(255,255,255,0),#fff); opacity:0; animation-delay:${v[2]}`)} />
            ))}
            <div data-mo="rise" style={s('position:absolute; left:0; right:0; top:180px¦98px; text-align:center; color:#fff; text-shadow:0 2px 14px rgba(0,0,0,.65)')}>
                <div style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:20px¦12.5px; font-weight:700; letter-spacing:.24em')}>MILKY WAY</div>
                <h2 style={s('margin:16px 0 0¦9px 0 0; font-size:62px¦34px; line-height:1.28; font-weight:900; letter-spacing:-0.045em')}>
                    밤하늘에 빛나는
                    <br />
                    은하수까지
                </h2>
                <div style={s('width:54px¦32px; height:4px¦3px; margin:26px auto 0¦14px auto 0; background:#06C4A0')} />
                <p style={s('margin:24px 0 0¦13px 0 0; font-size:26px¦15.5px; line-height:1.65; font-weight:600; letter-spacing:-0.03em')}>
                    도시 불빛이 닿지 않는 몽골의 밤이라
                    <br />
                    고개만 들면 은하수가 펼쳐져요.
                </p>
            </div>
        </div>
        <div style={s('display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px¦4px; padding-top:6px¦4px')}>
            {[
                ['milkyway-camp', '은하수 아래 나란한 게르 캠프', '50% 60%'],
                ['milkyway-traveler', '게르 앞에서 은하수를 바라보는 여행자', '70% 60%'],
            ].map((v, i) => (
                <Pic w="428¦213" key={i} n={v[0]} alt={v[1]} style={s(`display:block; width:100%; height:330px¦170px; object-fit:cover; object-position:${v[2]}`)} />
            ))}
        </div>
    </section>
    );
}

export function PlaceSection({ k, places }: { k: Kit; places: CommonTour['places'] }) {
    const { s, Pic } = k;
    // 큰 칸 1 · 작은 칸 2가 번갈아 놓인다. 짝이 없으면 큰 칸으로 남긴다.
    const rows: CommonTour['places']['tiles'][] = [];
    for (let at = 0; at < places.tiles.length;) {
        const size = rows.length % 2 && places.tiles.length - at > 1 ? 2 : 1;
        rows.push(places.tiles.slice(at, at + size));
        at += size;
    }
    return (
    <section style={s('position:relative; overflow:hidden; background:#fff; padding:130px 50px 130px¦72px 22px 72px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>{places.title[0]}</span>
                <br />
                {places.title[1]}
            </h2>
        </div>
        <div style={s('height:48px¦26px')} />
        {rows.map((row, r) => (
            <div key={r} style={s(row.length > 1 ? 'display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px¦10px; margin-top:16px¦10px' : 'margin-top:16px¦10px')}>
                {row.map((tile, i) => (
                    <div key={tile.name} data-mo="rise" data-d={i * 150} style={s('position:relative; overflow:hidden')}>
                        <Pic w={row.length > 1 ? '372¦190' : undefined} className={row.length > 1 ? undefined : 'kb'} n={tile.photo} alt={tile.name} style={s(`display:block; width:100%; height:${row.length > 1 ? '340px¦196px' : '420px¦220px'}; object-fit:cover; object-position:${tile.pos}`)} />
                        <div style={s('position:absolute; left:0; right:0; bottom:0; padding:80px 24px 22px¦48px 13px 12px; background:linear-gradient(rgba(12,14,16,0),rgba(12,14,16,.78)); color:#fff')}>
                            <div style={s('font-size:28px¦17px; font-weight:700; letter-spacing:-0.03em')}>{tile.name}</div>
                            {tile.line && <div style={s('margin-top:5px¦2px; font-size:19px¦12.5px; line-height:1.5; letter-spacing:-0.03em')}>{tile.line}</div>}
                        </div>
                    </div>
                ))}
            </div>
        ))}
        <p style={s('margin:28px 0 0¦16px 0 0; text-align:center; font-size:18px¦12.5px; color:#666C71')}>※ 자세한 코스는 일정표에서 확인해 주세요.</p>
    </section>
    );
}

export function EndingSection({ k, ending }: { k: Kit; ending: CommonTour['ending'] }) {
    const { m, s, Pic } = k;
    return (
    <section style={s('position:relative; background:#fff; padding:110px 0 0¦62px 0 0; text-align:center')}>
        <p style={s('margin:0; font-size:34px¦19.5px; line-height:1.55; letter-spacing:-0.035em; color:#111315')}>
            {`${ending.stayWord}, 우리만의 차량,`}
            <br />
            그리고 말이 통하는 가이드까지 갖췄기에
        </p>
        <svg width="16" height={m ? '42' : '64'} viewBox="0 0 16 64" style={s('display:block; margin:56px auto¦30px auto')}>
            <rect x="1" y="0" width="14" height="40" rx="7" fill="#06C4A0" />
            <circle cx="8" cy="56" r="7" fill="#06C4A0" />
        </svg>
        <div style={s('font-size:38px¦21px; letter-spacing:-0.03em; color:#02705E')}>은하수와 함께라면</div>
        <h2 style={s('margin:18px 0 0¦10px 0 0; font-size:62px¦33px; line-height:1.36; letter-spacing:-0.04em; font-weight:800; color:#111315')}>
            몽골은 고생이 아니라
            <br />
            ‘쉬러 가는 여행’입니다.
        </h2>
        <div style={s('margin-top:64px¦34px')}>
            <Pic n={ending.shot.photo} alt={ending.shot.alt} style={s('display:block; width:100%; height:640px¦320px; object-fit:cover; object-position:50% 50%; -webkit-mask-image:linear-gradient(transparent,#000 24%); mask-image:linear-gradient(transparent,#000 24%)')} />
        </div>
    </section>
    );
}

export function ExperienceSection({ k, experiences }: { k: Kit; experiences: CommonTour['experiences'] }) {
    const { m, s, Pic } = k;
    const flow = useFlowStyle(experiences.items.length * (m ? 196 : 316));
    // 칸이 적으면 한 바퀴 도는 동안 오른쪽이 비지 않게 한 벌 더 잇는다
    const sets = experiences.items.length < 4 ? [0, 1, 2] : [0, 1];
    return (
    <section style={s('background:#fff; padding:20px 0 130px¦8px 0 72px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>보기만 하기엔 아쉬워서</span>
                <br />
                {`직접 해 보는 ${experiences.count} 가지`}
            </h2>
        </div>
        <div className="flow" style={s('margin-top:56px¦30px; overflow:hidden')}>
            <div className="track" style={{ ...s('display:flex; width:max-content; padding-left:50px¦22px'), ...flow }}>
                {sets.map((set) => (
                    <div key={set} aria-hidden={set > 0 || undefined} style={s('display:flex; flex:0 0 auto')}>
                        {experiences.items.map((item) => (
                            <div key={item.title} style={s('position:relative; flex:0 0 300px¦0 0 186px; height:380px¦236px; margin-right:16px¦10px; overflow:hidden')}>
                                <Pic w="380¦236" n={item.photo} alt={set ? '' : item.title} style={s('display:block; width:100%; height:380px¦236px; object-fit:cover; object-position:50% 55%')} />
                                <div style={s('position:absolute; left:0; right:0; bottom:0; padding:70px 20px 20px¦44px 13px 13px; background:linear-gradient(rgba(12,14,16,0),rgba(12,14,16,.78)); color:#fff')}>
                                    <div style={s('font-size:27px¦17px; font-weight:700; letter-spacing:-0.03em')}>{item.title}</div>
                                    <div style={s('margin-top:3px; font-size:19px¦12.5px; letter-spacing:-0.03em')}>{item.line}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    </section>
    );
}

const STARS = [0, 22, 44, 66, 88];
const STAR = 'M10 1l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L10 15l-5.6 3.2 1.3-6.3L1 7.6l6.3-.7z';

export function ReviewWallSection({ k, wall }: { k: Kit; wall: ReviewWall }) {
    const { m, s } = k;
    return (
    <section style={s('position:relative; overflow:hidden; background:#EFEFED; padding:130px 50px 110px¦72px 22px 60px')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>직접 다녀온 분들의 이야기</span>
                <br />
                실제 고객 후기로 확인하세요.
            </h2>
        </div>
        <div style={s('position:relative; margin:76px -50px 0¦40px -22px 0; padding:74px 84px 90px¦46px 34px 54px; overflow:hidden')}>
            <div aria-hidden="true" style={s('position:absolute; left:56px¦18px; right:56px¦18px; top:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:48px¦20px; color:#BCC0C2; user-select:none')}>
                {wall.columns.map((column, c) => (
                    <div key={c} style={s('display:grid; align-content:start; gap:70px¦38px')}>
                        {column.slice(0, m ? 3 : 4).map((review) => (
                            <div key={review.id}>
                                <div style={s('display:flex; align-items:center; gap:12px¦7px')}>
                                    <span style={s('flex:0 0 40px¦0 0 24px; height:40px¦24px; border-radius:50%; background:#D9DBDB')} />
                                    <div>
                                    <svg width={m ? '54' : '92'} height={m ? '9.8' : '16.7'} viewBox="0 0 110 20" style={s('flex:0 0 auto')}>
                                        {STARS.slice(0, review.rating).map((x) => <path key={x} transform={`translate(${x},0)`} d={STAR} fill="#9FD3C8" />)}
                                    </svg>
                                        <div style={s('font-size:15px¦9.5px; line-height:1.4')}>{`${review.name} · ${review.date}`}</div>
                                    </div>
                                </div>
                                <p style={s('margin:18px 0 0¦10px 0 0; font-size:17px¦10.5px; line-height:1.75; letter-spacing:-0.02em; word-break:break-all')}>{review.text}</p>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
            <div style={s('position:relative; display:grid; gap:40px¦24px')}>
                {wall.quotes.map((quote) => (
                    <div key={quote.id} data-mo="pop" data-d="120" style={s('box-sizing:border-box; padding:34px 40px 32px¦20px 20px 19px; border-radius:24px¦16px; background:#fff; box-shadow:0 6px 18px rgba(20,28,28,.16)¦0 3px 11px rgba(20,28,28,.16); text-align:center')}>
                        <p style={s('margin:0 auto; max-width:620px¦300px; font-size:29px¦17px; line-height:1.5; letter-spacing:-0.035em; font-weight:500; color:#666C71; text-wrap:balance')}>
                            {quote.parts.map((part, i) => part.strong ? <b key={i} style={s('font-weight:700; color:#111315')}>{part.text}</b> : part.text)}
                        </p>
                        <div style={s('display:flex; align-items:center; justify-content:center; gap:10px¦6px; margin-top:14px¦8px')}>
                            <svg width={m ? '76' : '124'} height={m ? '13.8' : '22.5'} viewBox="0 0 110 20" role="img" aria-label={`별점 ${quote.rating}점`} style={s('flex:0 0 auto')}>
                                        {STARS.slice(0, quote.rating).map((x) => <path key={x} transform={`translate(${x},0)`} d={STAR} fill="#06C4A0" />)}
                                    </svg>
                            <span style={s('font-size:23px¦14px; line-height:1.3; color:#111315')}>{quote.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
        <p style={s('margin:20px 0 0¦12px 0 0; text-align:center; font-size:18px¦12.5px; color:#50565B')}>{wall.source}</p>
    </section>
    );
}

export function PerkSection({ k, perks, count }: { k: Kit; perks: CommonTour['perks']; count: string }) {
    const { s, Pic } = k;
    return (
    <section style={s('position:relative¦relative; overflow:hidden¦hidden; background:#ffffff¦∅; padding:130px 50px 130px¦72px 22px 72px; background-color:∅¦#ffffff')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                <span style={s('font-weight:400')}>은하수와 떠나는 분께만</span>
                <br />
                {`${count} 가지를 더 드려요`}
            </h2>
        </div>
        <div style={s('display:grid¦flex; grid-template-columns:repeat(3,minmax(0,1fr))¦∅; gap:16px¦12px; margin-top:64px¦∅; margin:∅¦34px -22px 0; padding:∅¦0 22px 18px; overflow-x:∅¦auto; overscroll-behavior-x:∅¦contain; scroll-snap-type:∅¦x mandatory; scroll-padding:∅¦0 22px; -webkit-overflow-scrolling:∅¦touch; scrollbar-width:∅¦thin; scrollbar-color:∅¦#14A58C transparent')}>
            {perks.map((perk, i) => (
                <div key={perk.name} data-mo="pop" data-d={(i % 3) * 140} style={s('background:#fff; flex:∅¦0 0 250px; scroll-snap-align:∅¦start')}>
                    <div>
                        <Pic w="260¦190" n={perk.photo} alt={perk.name} style={s('display:block; width:100%; height:200px¦190px; object-fit:cover; object-position:50% 50%')} />
                    </div>
                    <div style={s('padding:22px 10px 26px¦16px 10px 19px; text-align:center')}>
                        <div style={s('font-size:23px¦18px; font-weight:700; letter-spacing:-0.035em; color:#111315')}>{perk.name}</div>
                        <div style={s('margin-top:4px; font-size:19px¦14.5px; color:#50565B')}>{perk.text}</div>
                    </div>
                </div>
            ))}
        </div>
    </section>
    );
}

const LEFT = ['520px¦256px', '330px¦162px'];
const LEFT_END = ['430px¦212px', '300px¦148px', '300px¦148px'];
const RIGHT = ['470px¦232px', '300px¦148px', '420px¦207px', '340px¦168px', '300px¦148px'];

/** 특별한 순간: 일정 아래에 놓는 사진 모음 */
export function MomentSection({ k, moments }: { k: Kit; moments: { left: Shot[]; right: Shot[] } }) {
    const { s, Pic } = k;
    return (
    <section style={s('background:#fff; padding:100px 40px 110px¦50px 18px 54px')}>
        <div style={s('display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr); gap:16px¦8px; align-items:start')}>
            <div style={s('display:flex; flex-direction:column; gap:16px¦8px')}>
                {moments.left.slice(0, 2).map((shot, i) => (
                    <div key={shot.photo} data-mo="rise" data-d="0" style={s(`height:${LEFT[i]}; border-radius:16px¦11px; overflow:hidden; background:#EFFEF9`)}>
                        <Pic w="390¦196" n={shot.photo} alt={shot.alt} style={s(`display:block; width:100%; height:${LEFT[i]}; object-fit:cover; object-position:${shot.pos ?? '50% 50%'}`)} />
                    </div>
                ))}
                <div data-mo="rise" style={s('padding:36px 4px 30px¦18px 2px 15px; text-align:left; font-size:38px¦19px; line-height:1.28; font-weight:900; letter-spacing:-0.045em; color:#14A58C')}>
                    마음도 몸도 힐링되는<br />몽골에서,<br />아름다운 추억을<br />만들어 보세요.
                </div>
                {moments.left.slice(2).map((shot, i) => (
                    <div key={shot.photo} data-mo="rise" data-d="0" style={s(`height:${LEFT_END[i]}; border-radius:16px¦11px; overflow:hidden; background:#EFFEF9`)}>
                        <Pic w="390¦196" n={shot.photo} alt={shot.alt} style={s(`display:block; width:100%; height:${LEFT_END[i]}; object-fit:cover; object-position:${shot.pos ?? '50% 50%'}`)} />
                    </div>
                ))}
            </div>
            <div style={s('display:flex; flex-direction:column; gap:16px¦8px')}>
                <div data-mo="rise" style={s('padding:44px 4px 34px¦20px 2px 17px; text-align:right; font-size:56px¦27px; line-height:1.28; font-weight:900; letter-spacing:-0.045em; color:#14A58C')}>
                    함께 경험하는<br />몽골의<br />특별한 순간
                </div>
                {moments.right.map((shot, i) => (
                    <div key={shot.photo} data-mo="rise" data-d="120" style={s(`height:${RIGHT[i]}; border-radius:16px¦11px; overflow:hidden; background:#EFFEF9`)}>
                        <Pic w="390¦196" n={shot.photo} alt={shot.alt} style={s(`display:block; width:100%; height:${RIGHT[i]}; object-fit:cover; object-position:${shot.pos ?? '50% 50%'}`)} />
                    </div>
                ))}
            </div>
        </div>
    </section>
    );
}
