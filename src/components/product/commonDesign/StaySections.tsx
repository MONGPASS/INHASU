import { useState } from 'react';
import type { Kit } from './kit';
import { useFlowStyle, useSlider } from './motion';
import { libraryPhoto } from './photos';
import type { CommonTour, HotelCard } from './tourModel';

// 오너 디자인을 옮긴 화면 — 색·치수·움직임은 디자인 값 그대로 쓴다. 상품마다 달라지는 값은 tourModel.ts가 만든다.

/** Point 01 숙소: 일정에 저장된 숙소가 고급 게르면 고급, 일반 게르뿐이면 일반 게르 칸을 먼저 연다. */
export function StaySection({ k, stay }: { k: Kit; stay: CommonTour['stay'] }) {
    const { s } = k;
    return (
    <section style={s('position:relative¦relative; overflow:hidden¦hidden; padding:130px 50px 130px¦72px 22px 72px; background-color:#ffffff¦∅; background:∅¦#ffffff')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <div style={s('font-family:Montserrat,Pretendard,sans-serif; margin-bottom:26px¦14px; font-size:28px¦17px; line-height:1.3; font-weight:600; color:#02705E')}>Point 01</div>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                {stay.title[0]}
                <br />
                {stay.title[1]}
            </h2>
            <p style={s('margin:26px 0 0¦15px 0 0; font-size:28px¦16.5px; line-height:1.65; letter-spacing:-0.02em; font-weight:400; color:#50565B')}>
                {stay.text[0]}
                <br />
                {stay.text[1]}
            </p>
        </div>
        {(stay.kind === 'luxury' || stay.kind === 'standard') && <GerPanel k={k} first={stay.kind === 'luxury' ? 'b' : 'a'} note={stay.note} />}
        {stay.other && stay.other.photos.length > 0 && <OtherStay k={k} {...stay.other} />}
        {stay.hotel && <HotelPanel k={k} hotel={stay.hotel} />}
    </section>
    );
}

function GerPanel({ k, first, note }: { k: Kit; first: 'a' | 'b'; note: string }) {
    const { m, s, Pic } = k;
    const [on, setOn] = useState(first);
    const a = useSlider(3, 4000);
    const b = useSlider(3, 4000);
    return (
<div className="ger" data-on={on} style={s('margin-top:70px¦38px; background:#fff; padding-bottom:48px¦26px')}>
            <div style={s('padding:30px 30px 26px¦14px 12px 13px')}>
                <div style={s('display:grid; grid-template-columns:1fr 1fr; gap:8px¦5px; padding:8px¦5px; border-radius:20px¦14px; background:#EDEEEB')}>
                    {[
                        ['gb gb-a', 'a', '실속 패키지', '일반 게르'],
                        ['gb gb-b', 'b', '풀패키지', '고급 게르'],
                    ].map((v, i) => (
                        <button key={i} type="button" className={v[0]} aria-pressed={on === v[1]} onClick={() => { setOn(v[1] as 'a' | 'b'); (v[1] === 'a' ? a : b).go(0); }} style={s('padding:18px 10px 20px¦10px 6px 11px; border:0; border-radius:14px¦10px; font-family:inherit; cursor:pointer; letter-spacing:-0.035em')}>
                            <span style={s('display:block; font-size:18px¦12.5px; font-weight:500')}>{v[2]}</span>
                            <span style={s('display:block; margin-top:2px; font-size:31px¦18.5px; line-height:1.3; font-weight:800')}>{v[3]}</span>
                        </button>
                    ))}
                </div>
            </div>
            <div style={s('display:grid')}>
                <div className="gp gp-a" style={s('grid-area:1/1; min-width:0')}>
                    <div style={s('position:relative')}>
                        <div className="gt" ref={a.ref} style={s('display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none')}>
                            {[
                                ['ger-turtle-rock', '거북바위 아래 일반 게르', '60% 100%', '초원의 일반 게르'],
                                ['ger-inside', '침대와 난로가 있는 일반 게르 내부', '50% 60%', '난로가 있는 실내'],
                                ['green-steppe', '초록 언덕 아래의 일반 게르', '72% 100%', '언덕 아래 일반 게르'],
                            ].map((v, i) => (
                                <div key={i} style={s('position:relative; flex:0 0 760px¦0 0 386px; width:760px¦386px; height:600px¦330px; overflow:hidden; scroll-snap-align:start; background:#E3E4E0')}>
                                    <Pic w="760¦386" n={v[0]} alt={v[1]} style={s(`display:block; width:100%; height:600px¦330px; object-fit:cover; object-position:${v[2]}`)} />
                                    <div style={s('position:absolute; left:24px¦12px; top:24px¦12px; padding:9px 18px¦5px 11px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-size:19px¦13px; font-weight:600; letter-spacing:-0.02em')}>{v[3]}</div>
                                </div>
                            ))}
                        </div>
                        {[
                            ['-1', '이전 사진', 'position:absolute; top:270px¦144px; left:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.94); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M15 5l-7 7 7 7'],
                            ['1', '다음 사진', 'position:absolute; top:270px¦144px; right:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.94); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M9 5l7 7-7 7'],
                        ].map((v, i) => (
                            <button key={i} type="button" onClick={() => a.step(Number(v[0]))} aria-label={v[1]} style={s(v[2])}>
                                <svg width={m ? '18' : '26'} height={m ? '18' : '26'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={s('stroke-width:2.4')} stroke="#111315">
                                    <path d={v[3]} />
                                </svg>
                            </button>
                        ))}
                        <div style={s('position:absolute; right:24px¦12px; bottom:24px¦12px; padding:7px 16px¦4px 10px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-family:Montserrat,Pretendard,sans-serif; font-size:18px¦12px; font-weight:600')}>
                            <span>{a.at + 1}</span>
                            {' / 3'}
                        </div>
                    </div>
                    <div style={s('padding:44px 40px 0¦24px 14px 0; text-align:center')}>
                        <h3 style={s('margin:0; font-size:36px¦20.5px; line-height:1.35; letter-spacing:-0.045em; font-weight:800; color:#111315')}>초원 분위기를 그대로 느끼는 전통 게르</h3>
                        <p style={s('margin:10px 0 0¦6px 0 0; font-size:24px¦14.5px; line-height:1.6; letter-spacing:-0.03em; color:#50565B')}>샤워실과 화장실은 캠프 공용 시설을 써요.</p>
                        <div style={s('display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:36px¦20px; padding:32px 0¦18px 0; border-top:1px solid #D3D3CF; border-bottom:1px solid #D3D3CF')}>
                            {[
                                ['padding:0 8px¦0 3px', 'M4 20V7a3.5 3.5 0 0 1 7 0v1', 'M7 12a4 4 0 0 1 8 0z', 'M8 15v2M11 15v4M14 15v2', '온수 샤워'],
                                ['padding:0 8px¦0 3px; border-left:1px solid #D3D3CF', 'M6 3h4v8H6z', 'M6 11h13a6 6 0 0 1-6 6h-3a4 4 0 0 1-4-4z', 'M9 17v4h6v-4', '화장실'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>
                                    <svg width={m ? '28' : '44'} height={m ? '28' : '44'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#666C71">
                                        <path d={v[1]} />
                                        <path d={v[2]} />
                                        <path d={v[3]} />
                                    </svg>
                                    <div style={s('margin-top:12px¦7px; font-size:20px¦13px; color:#50565B')}>{v[4]}</div>
                                    <div style={s('margin-top:5px¦3px; font-size:27px¦16px; line-height:1.35; letter-spacing:-0.04em; font-weight:600; color:#111315')}>공용 시설</div>
                                </div>
                            ))}
                            <div style={s('padding:0 8px¦0 3px; border-left:1px solid #D3D3CF')}>
                                <svg width={m ? '28' : '44'} height={m ? '28' : '44'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#666C71">
                                    <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />
                                </svg>
                                {[
                                    ['margin-top:12px¦7px; font-size:20px¦13px; color:#50565B', '전기'],
                                    ['margin-top:5px¦3px; font-size:27px¦16px; line-height:1.35; letter-spacing:-0.04em; font-weight:600; color:#111315', '캠프마다 달라요'],
                                ].map((v, i) => (
                                    <div key={i} style={s(v[0])}>{v[1]}</div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="gp gp-b" style={s('grid-area:1/1; min-width:0')}>
                    <div style={s('position:relative')}>
                        <div className="gt" ref={b.ref} style={s('display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none')}>
                            <div style={s('position:relative; flex:0 0 760px¦0 0 386px; width:760px¦386px; height:600px¦330px; overflow:hidden; scroll-snap-align:start; background:#E3E4E0')}>
                                <Pic w="760¦386" n="ger-beds" alt="햇살이 드는 고급 게르 내부" style={s('display:block; width:100%; height:600px¦330px; object-fit:cover; object-position:50% 70%')} />
                                <div style={s('position:absolute; left:32px¦14px; bottom:32px¦14px; width:270px¦136px; height:270px¦136px; box-sizing:border-box; border-radius:50%; overflow:hidden; border:6px solid #fff¦4px solid #fff; background:#fff')}>
                                    <Pic w="270¦136" n="ger-washroom" alt="게르 안에 있는 샤워실과 양변기" style={s('display:block; width:100%; height:270px¦136px; object-fit:cover; object-position:60% 60%')} />
                                </div>
                                <div style={s('position:absolute; left:24px¦12px; top:24px¦12px; padding:9px 18px¦5px 11px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-size:19px¦13px; font-weight:600; letter-spacing:-0.02em')}>욕실이 딸린 실내</div>
                            </div>
                            {[
                                ['ger-lodge', '계단과 데크가 있는 고급 게르', '50% 60%', '나무 데크가 있는 외관'],
                                ['ger-row', '초원에 나란히 선 고급 게르', '60% 60%', '초원 위 고급 게르'],
                            ].map((v, i) => (
                                <div key={i} style={s('position:relative; flex:0 0 760px¦0 0 386px; width:760px¦386px; height:600px¦330px; overflow:hidden; scroll-snap-align:start; background:#E3E4E0')}>
                                    <Pic w="760¦386" n={v[0]} alt={v[1]} style={s(`display:block; width:100%; height:600px¦330px; object-fit:cover; object-position:${v[2]}`)} />
                                    <div style={s('position:absolute; left:24px¦12px; top:24px¦12px; padding:9px 18px¦5px 11px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-size:19px¦13px; font-weight:600; letter-spacing:-0.02em')}>{v[3]}</div>
                                </div>
                            ))}
                        </div>
                        {[
                            ['-1', '이전 사진', 'position:absolute; top:270px¦144px; left:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.94); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M15 5l-7 7 7 7'],
                            ['1', '다음 사진', 'position:absolute; top:270px¦144px; right:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.94); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M9 5l7 7-7 7'],
                        ].map((v, i) => (
                            <button key={i} type="button" onClick={() => b.step(Number(v[0]))} aria-label={v[1]} style={s(v[2])}>
                                <svg width={m ? '18' : '26'} height={m ? '18' : '26'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={s('stroke-width:2.4')} stroke="#111315">
                                    <path d={v[3]} />
                                </svg>
                            </button>
                        ))}
                        <div style={s('position:absolute; right:24px¦12px; bottom:24px¦12px; padding:7px 16px¦4px 10px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-family:Montserrat,Pretendard,sans-serif; font-size:18px¦12px; font-weight:600')}>
                            <span>{b.at + 1}</span>
                            {' / 3'}
                        </div>
                    </div>
                    <div style={s('padding:44px 40px 0¦24px 14px 0; text-align:center')}>
                        <h3 style={s('margin:0; font-size:36px¦20.5px; line-height:1.35; letter-spacing:-0.045em; font-weight:800; color:#111315')}>씻는 일도 화장실도 게르 안에서 끝</h3>
                        <p style={s('margin:10px 0 0¦6px 0 0; font-size:24px¦14.5px; line-height:1.6; letter-spacing:-0.03em; color:#50565B')}>밤에 밖으로 나갈 필요 없이 편하게 쉬어요.</p>
                        <div style={s('display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:36px¦20px; padding:32px 0¦18px 0; border-top:1px solid #D3D3CF; border-bottom:1px solid #D3D3CF')}>
                            {[
                                ['padding:0 8px¦0 3px', 'M4 20V7a3.5 3.5 0 0 1 7 0v1', 'M7 12a4 4 0 0 1 8 0z', 'M8 15v2M11 15v4M14 15v2', '온수 샤워', '게르 안'],
                                ['padding:0 8px¦0 3px; border-left:1px solid #D3D3CF', 'M6 3h4v8H6z', 'M6 11h13a6 6 0 0 1-6 6h-3a4 4 0 0 1-4-4z', 'M9 17v4h6v-4', '화장실', '게르 안 양변기'],
                            ].map((v, i) => (
                                <div key={i} style={s(v[0])}>
                                    <svg width={m ? '28' : '44'} height={m ? '28' : '44'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#02705E">
                                        <path d={v[1]} />
                                        <path d={v[2]} />
                                        <path d={v[3]} />
                                    </svg>
                                    <div style={s('margin-top:12px¦7px; font-size:20px¦13px; color:#50565B')}>{v[4]}</div>
                                    <div style={s('margin-top:5px¦3px; font-size:27px¦16px; line-height:1.35; letter-spacing:-0.04em; font-weight:800; color:#111315')}>{v[5]}</div>
                                </div>
                            ))}
                            <div style={s('padding:0 8px¦0 3px; border-left:1px solid #D3D3CF')}>
                                <svg width={m ? '28' : '44'} height={m ? '28' : '44'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="#02705E">
                                    <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />
                                </svg>
                                {[
                                    ['margin-top:12px¦7px; font-size:20px¦13px; color:#50565B', '전기'],
                                    ['margin-top:5px¦3px; font-size:27px¦16px; line-height:1.35; letter-spacing:-0.04em; font-weight:800; color:#111315', '사용 가능'],
                                ].map((v, i) => (
                                    <div key={i} style={s(v[0])}>{v[1]}</div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {note && <p style={s('margin:28px 50px 0¦16px 14px 0; text-align:center; font-size:18px¦12.5px; line-height:1.65; color:#666C71')}>{note}</p>}
        </div>
    );
}

/** 게르가 아닌 숙소(현대식 게르 등): 시설을 단정하지 않고 상품에 등록한 숙소 사진만 보여 준다. */
function OtherStay({ k, name, photos }: { k: Kit; name: string; photos: string[] }) {
    const { s, Pic } = k;
    const slider = useSlider(photos.length, 4000);
    return (
        <div data-mo="rise" style={s('margin-top:70px¦38px; background:#fff; padding-bottom:48px¦26px')}>
            <div style={s('position:relative')}>
                <div className="gt" ref={slider.ref} style={s('display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none')}>
                    {photos.map((photo) => (
                        <div key={photo} style={s('position:relative; flex:0 0 760px¦0 0 386px; width:760px¦386px; height:600px¦330px; overflow:hidden; scroll-snap-align:start; background:#E3E4E0')}>
                            <Pic w="760¦386" n={photo} alt={name} style={s(`display:block; width:100%; height:600px¦330px; object-fit:cover; object-position:${libraryPhoto(photo)?.pos ?? '50% 50%'}`)} />
                        </div>
                    ))}
                </div>
                {photos.length > 1 && <div style={s('position:absolute; right:24px¦12px; bottom:24px¦12px; padding:7px 16px¦4px 10px; border-radius:99px; background:rgba(17,19,21,.72); color:#fff; font-family:Montserrat,Pretendard,sans-serif; font-size:18px¦12px; font-weight:600')}>{`${slider.at + 1} / ${photos.length}`}</div>}
            </div>
            <h3 style={s('margin:0; padding:44px 40px 0¦24px 14px 0; text-align:center; font-size:36px¦20.5px; line-height:1.35; letter-spacing:-0.045em; font-weight:800; color:#111315')}>{name}</h3>
        </div>
    );
}

function HotelPanel({ k, hotel }: { k: Kit; hotel: HotelCard }) {
    const { s, Pic } = k;
    return (
<div data-mo="rise" style={s('margin-top:24px¦12px; background:#fff')}>
            {hotel.photos.length > 2 && <div style={s('display:grid; grid-template-columns:1.1fr 1fr; gap:10px¦6px')}>
                <div>
                    <Pic w="400¦210" n={hotel.photos[0]} alt={hotel.title} style={s('display:block; width:100%; height:420px¦226px; object-fit:cover; object-position:50% 40%')} />
                </div>
                <div style={s('display:grid; gap:10px¦6px')}>
                    {hotel.photos.slice(1, 3).map((photo) => (
                        <div key={photo}>
                            <Pic w="360¦190" n={photo} alt={`${hotel.title} 객실`} style={s('display:block; width:100%; height:205px¦110px; object-fit:cover; object-position:50% 50%')} />
                        </div>
                    ))}
                </div>
            </div>}
            {hotel.photos.length === 1 && <Pic n={hotel.photos[0]} alt={hotel.title} style={s('display:block; width:100%; height:420px¦226px; object-fit:cover')} />}
            <div style={s('padding:38px 40px 44px¦20px 16px 24px; text-align:center')}>
                <div style={s('font-size:20px¦13px; font-weight:700; color:#02705E')}>{hotel.label}</div>
                <h3 style={s('margin:8px 0 0¦4px 0 0; font-size:36px¦20px; letter-spacing:-0.035em; font-weight:800; color:#111315')}>{hotel.title}</h3>
                <p style={s('margin:12px 0 0¦7px 0 0; font-size:24px¦14.5px; line-height:1.6; letter-spacing:-0.03em; color:#50565B')}>
                    {hotel.text[0]}
                    <br />
                    {hotel.text[1]}
                </p>
            </div>
        </div>
    );
}

/** separateDriver: 2~4명이어도 기사가 따로 가는 상품(tourModel.ts의 hasSeparateDriver) */
export function CarSection({ k, separateDriver }: { k: Kit; separateDriver: boolean }) {
    const { m, s, Pic } = k;
    const cars = useSlider(7, 3000);
    return (
    <section style={s('position:relative¦relative; overflow:hidden¦hidden; background:#ffffff¦∅; padding:130px 50px 130px¦72px 22px 72px; background-color:∅¦#ffffff')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <div style={s('font-family:Montserrat,Pretendard,sans-serif; margin-bottom:26px¦14px; font-size:28px¦17px; line-height:1.3; font-weight:600; color:#02705E')}>Point 02</div>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                먼 초원길도
                <br />
                우리끼리 편안하게
            </h2>
            <p style={s('margin:26px 0 0¦15px 0 0; font-size:28px¦16.5px; line-height:1.65; letter-spacing:-0.02em; font-weight:400; color:#50565B')}>
                넓은 전용 차량으로 움직여요.
                <br />
                쉬고 싶은 곳에서 잠시 멈춰 사진도 찍고요.
            </p>
        </div>
        <div data-mo="rise" style={s('position:relative; height:430px¦250px; margin-top:70px¦38px; border-radius:24px¦16px; overflow:hidden; box-shadow:0 6px 22px rgba(17,19,21,.07)¦0 3px 14px rgba(17,19,21,.07)')}>
            <Pic h="430¦250" n="window-road" alt="차창 밖으로 보이는 초원길과 야크 떼" style={s('display:block; width:100%; height:100%; object-fit:cover; object-position:60% 62%')} />
            <div style={s('position:absolute; inset:0; background:linear-gradient(90deg,rgba(8,16,14,.82),rgba(8,16,14,.5) 46%,rgba(8,16,14,0) 78%)')} />
            <div style={s('position:absolute; left:48px¦22px; top:50%; transform:translateY(-50%); color:#fff')}>
                <div style={s('font-size:30px¦17px; line-height:1.4; letter-spacing:-0.04em; font-weight:500')}>함께 타는 다른 팀</div>
                <div data-mo="zoom" data-d="250" style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:150px¦84px; line-height:1.08; font-weight:800; letter-spacing:-0.05em')}>
                    0
                    <span style={s('font-family:Pretendard,sans-serif; font-size:62px¦34px; font-weight:800')}>팀</span>
                </div>
                <div style={s('margin-top:10px¦5px; font-size:24px¦14.5px; line-height:1.55; letter-spacing:-0.03em')}>
                    {'차 한 대를 '}
                    <b style={s('font-weight:700; color:#5CF0D2')}>우리 일행만</b>
                    {' 써요'}
                </div>
            </div>
        </div>
        <div className="cars" style={s('margin-top:20px¦12px; border-radius:24px¦16px; overflow:hidden; background:#fff; box-shadow:0 6px 22px rgba(17,19,21,.07)¦0 3px 14px rgba(17,19,21,.07)')}>
            <div style={s('position:relative; background:#EEFEF8')}>
                <div className="gt" ref={cars.ref} style={s('display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none')}>
                    {[
                        ['Vellfire', '우리 일행 전용 차량', 'car-vellfire', 'Vellfire 차량'],
                        ['Alphard', '우리 일행 전용 차량', 'car-alphard', 'Alphard 차량'],
                        ['Starex', '우리 일행 전용 차량', 'car-starex', 'Starex 차량'],
                        ['Landcruiser', '우리 일행 전용 차량', 'car-landcruiser', 'Landcruiser 차량'],
                        ['Hiace', '우리 일행 전용 차량', 'car-hiace', 'Hiace 차량'],
                        ['County', '단체 여행용', 'car-county', 'County 차량'],
                        ['Bus', '단체 여행용', 'car-coach', 'Bus 차량'],
                    ].map((v, i) => (
                        <div key={i} style={s('position:relative; flex:0 0 760px¦0 0 386px; width:760px¦386px; height:440px¦250px; overflow:hidden; scroll-snap-align:start')}>
                            <div style={s('position:absolute; z-index:1; left:0; right:0; top:34px¦18px; text-align:center')}>
                                <div style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:46px¦26px; line-height:1.2; font-weight:800; letter-spacing:-0.03em; color:#111315')}>{v[0]}</div>
                                <div style={s('margin-top:4px¦2px; font-size:21px¦13.5px; letter-spacing:-0.03em; color:#50565B')}>{v[1]}</div>
                            </div>
                            <Pic w="480¦284" n={v[2]} alt={v[3]} style={s('position:absolute; left:50%; bottom:-74px¦-49px; width:480px¦284px; height:480px¦284px; margin-left:-240px¦-142px; object-fit:contain')} />
                        </div>
                    ))}
                </div>
                {[
                    ['-1', '이전 차량', 'position:absolute; top:230px¦122px; left:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:#fff; box-shadow:0 2px 10px rgba(12,60,52,.14); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M15 5l-7 7 7 7'],
                    ['1', '다음 차량', 'position:absolute; top:230px¦122px; right:20px¦8px; width:60px¦42px; height:60px¦42px; padding:0; border:0; border-radius:50%; background:#fff; box-shadow:0 2px 10px rgba(12,60,52,.14); cursor:pointer; display:flex; align-items:center; justify-content:center', 'M9 5l7 7-7 7'],
                ].map((v, i) => (
                    <button key={i} type="button" onClick={() => cars.step(Number(v[0]))} aria-label={v[1]} style={s(v[2])}>
                        <svg width={m ? '18' : '26'} height={m ? '18' : '26'} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={s('stroke-width:2.4')} stroke="#111315">
                            <path d={v[3]} />
                        </svg>
                    </button>
                ))}
            </div>
            <div style={s('padding:22px 24px 0¦12px 10px 0; display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:8px¦5px')}>
                {[
                    ['0', 'Vellfire 보기', 'car-vellfire'],
                    ['1', 'Alphard 보기', 'car-alphard'],
                    ['2', 'Starex 보기', 'car-starex'],
                    ['3', 'Landcruiser 보기', 'car-landcruiser'],
                    ['4', 'Hiace 보기', 'car-hiace'],
                    ['5', 'County 보기', 'car-county'],
                    ['6', 'Bus 보기', 'car-coach'],
                ].map((v, i) => (
                    <button key={i} type="button" className="ct" aria-current={cars.at === i || undefined} onClick={() => cars.go(i)} aria-label={v[1]} style={s('min-width:0; height:76px¦44px; padding:0; border-radius:12px¦8px; background:#EEFEF8; overflow:hidden; cursor:pointer')}>
                        <Pic w="96¦52" n={v[2]} alt="" style={s('display:block; width:100%; height:100%; object-fit:cover')} />
                    </button>
                ))}
            </div>
            <p style={s('margin:0; padding:22px 24px 30px¦12px 14px 18px; text-align:center; font-size:19px¦12.5px; line-height:1.6; letter-spacing:-0.02em; color:#666C71')}>※ 차량은 인원과 일정에 맞춰 배정해요.</p>
        </div>
        <div style={s('margin:64px 0 24px¦36px 0 14px; text-align:center; font-size:36px¦21px; line-height:1.4; font-weight:800; letter-spacing:-0.045em; color:#111315')}>{separateDriver ? '함께하는 사람' : '인원에 맞춰 함께하는 사람'}</div>
        <div style={separateDriver ? s('width:62%¦72%; margin:0 auto') : s('display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px¦10px')}>
            {!separateDriver && (
                <div data-mo="rise" style={s('padding:34px 12px 34px¦20px 6px 20px; border-radius:24px¦16px; background:#fff; text-align:center; box-shadow:0 6px 22px rgba(17,19,21,.07)¦0 3px 14px rgba(17,19,21,.07)')}>
                    <div style={s('display:inline-block; padding:8px 24px¦5px 14px; border-radius:99px; background:#E1F6F0; font-family:Montserrat,Pretendard,sans-serif; font-size:27px¦16px; font-weight:800; letter-spacing:-0.03em; color:#02705E')}>2~4명</div>
                    <div style={s('display:flex; justify-content:center; align-items:flex-start; gap:20px¦9px; margin-top:26px¦16px; min-height:104px¦63px')}>
                        <div>
                            <svg width={m ? '38' : '62'} height={m ? '38' : '62'} viewBox="0 0 24 24" style={s('display:block; margin:0 auto')}>
                                <circle cx="12" cy="7.2" r="4.2" fill="#06C4A0" />
                                <path d="M3.5 22c0-5.6 3.6-8.6 8.5-8.600s8.5 3 8.5 8.600z" fill="#06C4A0" />
                            </svg>
                            <div style={s('margin-top:10px¦6px; font-size:22px¦13.5px; line-height:1.4; letter-spacing:-0.04em; font-weight:700; color:#111315; white-space:nowrap')}>한국어 가이드 겸 기사</div>
                        </div>
                    </div>
                    <div style={s('margin-top:16px¦10px; font-size:20px¦12.5px; line-height:1.5; letter-spacing:-0.03em; color:#50565B')}>한 명이 안내와 운전을 함께</div>
                </div>
            )}
            <div data-mo="rise" style={s('padding:34px 12px 34px¦20px 6px 20px; border-radius:24px¦16px; background:#fff; text-align:center; box-shadow:0 6px 22px rgba(17,19,21,.07)¦0 3px 14px rgba(17,19,21,.07)')}>
                <div style={s('display:inline-block; padding:8px 24px¦5px 14px; border-radius:99px; background:#E1F6F0; font-family:Montserrat,Pretendard,sans-serif; font-size:27px¦16px; font-weight:800; letter-spacing:-0.03em; color:#02705E')}>{separateDriver ? '2~6명' : '5~6명'}</div>
                <div style={s('display:flex; justify-content:center; align-items:flex-start; gap:20px¦9px; margin-top:26px¦16px; min-height:104px¦63px')}>
                    <div>
                        <svg width={m ? '38' : '62'} height={m ? '38' : '62'} viewBox="0 0 24 24" style={s('display:block; margin:0 auto')}>
                            <circle cx="12" cy="7.2" r="4.2" fill="#06C4A0" />
                            <path d="M3.5 22c0-5.6 3.6-8.6 8.5-8.600s8.5 3 8.5 8.600z" fill="#06C4A0" />
                        </svg>
                        <div style={s('margin-top:10px¦6px; font-size:22px¦13.5px; line-height:1.4; letter-spacing:-0.04em; font-weight:700; color:#111315; white-space:nowrap')}>한국어 가이드</div>
                    </div>
                    <div style={s('font-family:Montserrat,Pretendard,sans-serif; padding-top:14px¦8px; font-size:28px¦18px; line-height:1.2; font-weight:600; color:#666C71')}>+</div>
                    <div>
                        <svg width={m ? '38' : '62'} height={m ? '38' : '62'} viewBox="0 0 24 24" style={s('display:block; margin:0 auto')}>
                            <circle cx="12" cy="7.2" r="4.2" fill="#3A4A47" />
                            <path d="M3.5 22c0-5.6 3.6-8.6 8.5-8.600s8.5 3 8.5 8.600z" fill="#3A4A47" />
                        </svg>
                        <div style={s('margin-top:10px¦6px; font-size:22px¦13.5px; line-height:1.4; letter-spacing:-0.04em; font-weight:700; color:#111315; white-space:nowrap')}>기사</div>
                    </div>
                </div>
                <div style={s('margin-top:16px¦10px; font-size:20px¦12.5px; line-height:1.5; letter-spacing:-0.03em; color:#50565B')}>두 명이 안내와 운전을 따로</div>
            </div>
        </div>
    </section>
    );
}

export function MealSection({ k, meals }: { k: Kit; meals: CommonTour['meals'] }) {
    const { m, s, Pic } = k;
    const { feature } = meals;
    const flow = useFlowStyle(meals.items.length * (m ? 170 : 268));
    return (
    <section style={s('position:relative¦relative; overflow:hidden¦hidden; background:#ffffff¦∅; padding:0px 50px 130px¦0px 22px 72px; background-color:∅¦#ffffff')}>
        <div data-mo="rise" style={s('text-align:center')}>
            <div style={s('font-family:Montserrat,Pretendard,sans-serif; margin-bottom:26px¦14px; font-size:28px¦17px; line-height:1.3; font-weight:600; color:#02705E')}>Point 03</div>
            <h2 style={s('margin:0; font-size:58px¦31px; line-height:1.36; letter-spacing:-0.035em; color:#111315; font-weight:800')}>
                매 끼니가
                <br />
                여행의 즐거움이 되도록
            </h2>
            <p style={s('margin:26px 0 0¦15px 0 0; font-size:28px¦16.5px; line-height:1.65; letter-spacing:-0.02em; font-weight:400; color:#50565B')}>
                {meals.lead}
                <br />
                <span style={{ display: 'inline-block' }}>양고기 못 드시는 분과 유아식,</span>{' '}
                <span style={{ display: 'inline-block' }}>비건까지 모두 조율 가능합니다!</span>
            </p>
        </div>
        <div style={s('margin-top:70px¦38px; background:#fff; padding-bottom:56px¦30px')}>
            <div style={s('position:relative; overflow:hidden')}>
                <Pic n={feature.shot.photo} alt={feature.shot.alt} style={s('display:block; width:100%; height:540px¦270px; object-fit:cover; object-position:50% 60%')} />
                <div style={s('position:absolute; left:36px¦16px; top:32px¦14px; padding:9px 18px¦5px 11px; background:#fff; font-size:20px¦13px; font-weight:700; color:#02705E')}>{feature.badge}</div>
            </div>
            <div style={s('padding:36px 40px 0¦20px 16px 0; text-align:center')}>
                <h3 style={s('margin:0; font-size:38px¦21px; letter-spacing:-0.035em; font-weight:800; color:#111315')}>{feature.name}</h3>
                <p style={s('margin:12px 0 0¦7px 0 0; font-size:24px¦14.5px; line-height:1.6; letter-spacing:-0.03em; color:#50565B')}>
                    {feature.text[0]}
                    <br />
                    {feature.text[1]}
                </p>
            </div>
            <div className="flow" style={s('margin-top:48px¦26px; overflow:hidden')}>
                <div className="track" style={{ ...s('display:flex; width:max-content; padding-left:40px¦16px'), ...flow }}>
                    {[0, 1, 2].map((set) => (
                    <div key={set} aria-hidden={set > 0 || undefined} style={s('display:flex; flex:0 0 auto')}>
                        {meals.items.map((item) => (
                            <div key={item.name} style={s('flex:0 0 250px¦0 0 160px; margin-right:18px¦10px')}>
                                <div style={s('height:190px¦120px; overflow:hidden')}>
                                    <Pic w="300¦190" n={item.photo} alt={set ? '' : item.name} style={s('display:block; width:100%; height:190px¦120px; object-fit:cover; object-position:50% 50%')} />
                                </div>
                                <div style={s('margin-top:16px¦9px; font-size:25px¦15.5px; font-weight:700; letter-spacing:-0.03em; color:#111315')}>{item.name}</div>
                                <div style={s('margin-top:3px; font-size:19px¦12.5px; line-height:1.5; letter-spacing:-0.03em; color:#50565B')}>{item.text}</div>
                            </div>
                        ))}
                    </div>
                ))}
                </div>
            </div>
            <p style={s('margin:36px 20px 0¦20px 20px 0; text-align:center; font-size:18px¦12.5px; color:#666C71')}>※ 메뉴와 제공 시점은 상품과 일정에 따라 달라요.</p>
        </div>
    </section>
    );
}
