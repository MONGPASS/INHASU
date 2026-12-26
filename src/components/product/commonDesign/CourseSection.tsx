import type { Kit } from './kit';
import { layoutMap } from './mapLayout';
import { GRATICULE, OUTLINE } from './mapOutline';
import { yearsInBusiness, type CommonTour } from './tourModel';

// 오너 디자인을 옮긴 화면 — 색·치수·움직임은 디자인 값 그대로 쓴다. 상품마다 달라지는 값은 tourModel.ts가 만든다.
export function CourseSection({ k, course }: { k: Kit; course: CommonTour['course'] }) {
    const { m, s, Pic } = k;
    const map = layoutMap(course.stops, course.route, m);
    const f = map?.scale ?? 1;
    return (
    <section style={s('position:relative; background:#EFEFED; padding:110px 50px 120px¦58px 18px 64px')}>
        <div style={s('position:absolute; left:0; right:0; top:0; height:800px¦470px; overflow:hidden; background:#00332E')}>
            <Pic h="800¦470" n={course.photo} alt="" style={s('width:100%; height:100%; object-fit:cover; object-position:50% 60%')} />
            <div style={s('position:absolute; inset:0; background:linear-gradient(rgba(0,40,36,.74),rgba(0,40,36,.56) 55%,rgba(0,40,36,.5))')} />
        </div>
        <div data-mo="rise" style={s('position:relative; text-align:center; color:#fff')}>
            <div style={s('font-family:Montserrat,Pretendard,sans-serif; font-size:22px¦13px; font-weight:800; letter-spacing:.06em; color:#91FEE0')}>{course.eyebrow}</div>
            <h2 style={s('margin:18px 0 0¦10px 0 0; font-size:62px¦32px; line-height:1.24; font-weight:900; letter-spacing:-0.05em')}>
                {course.title[0]}
                <br />
                {course.title[1]}
            </h2>
            <p style={s('margin:24px 0 0¦13px 0 0; font-size:25px¦15px; line-height:1.65; font-weight:500; letter-spacing:-0.03em')}>
                {course.text[0]}
                <br />
                {course.text[1]}
            </p>
        </div>
        <div style={s('position:relative; margin-top:130px¦64px; padding:56px 42px 58px¦30px 16px 30px; border-radius:32px¦18px; background:#fff; box-shadow:0 20px 50px rgba(0,51,46,.14)¦0 10px 26px rgba(0,51,46,.14)')}>
            <div data-mo="rise" style={s('text-align:center; font-size:38px¦21px; line-height:1.38; font-weight:800; letter-spacing:-0.045em; color:#111315')}>
                {`${yearsInBusiness(new Date())}년차 은하수가 짠`}
                <br />
                {`${course.label} 루트를 한눈에`}
            </div>
            {map && (
            <div style={s('margin:26px 0 38px¦16px -6px 22px')}>
                <svg viewBox={map.viewBox} role="img" aria-label={`${course.label} 루트 지도: ${course.stops.map((stop) => stop.label).join(', ')}`} style={s('display:block; border-radius:18px¦12px; width:100%; height:auto; font-family:Pretendard,sans-serif')}>
                    <path vectorEffect="non-scaling-stroke" fill="none" stroke="#8A8F8D" strokeOpacity=".12" strokeWidth="1" d={GRATICULE} />
                    <path vectorEffect="non-scaling-stroke" fill="#EEF0EF" stroke="#C4CBC9" strokeWidth="2.2" strokeLinejoin="round" d={OUTLINE} />
                    <path fill="none" stroke="#06C4A0" strokeOpacity=".2" strokeWidth={3 * f} d={map.route} />
                    <path className={m ? 'dashb' : 'dasha'} fill="none" stroke="#029F85" strokeWidth={1.7 * f} strokeLinecap="round" strokeDasharray={m ? '1 7.5' : '1 5'} d={map.route} />
                    {map.marks.map((mark) => (
                        <g key={mark.label} transform={`translate(${mark.x},${mark.y})`}>
                            <text x={mark.dx} y={mark.dy} fontSize={(m ? 13 : 11) * f} fontWeight="800" fill="#111315" paintOrder="stroke" stroke="#fff" strokeWidth={3 * f} strokeLinejoin="round" dominantBaseline="central" textAnchor={mark.textAnchor}>{mark.label}</text>
                            <circle r={(m ? 8.6 : 7.6) * f} fill="#fff" stroke="#029F85" strokeWidth={1.5 * f} />
                            <text fontSize={(m ? 9.5 : 8) * f} fontWeight="900" fill="#02705E" textAnchor="middle" dominantBaseline="central">{mark.no}</text>
                        </g>
                    ))}
                </svg>
            </div>
            )}
            {course.days.map((day, i) => (
                <div key={i} data-mo="left" data-live="" data-seq={i} data-d={(i % 5) * 90} style={s(`display:grid; grid-template-columns:72px 1fr 160px¦42px 1fr 78px; gap:26px¦12px; margin-top:${i ? '34px¦22px' : '0px'}; align-items:start`)}>
                    <div style={s('position:relative; align-self:stretch')}>
                        {i < course.days.length - 1 && <div style={s('position:absolute; left:36.0px¦21.0px; top:72px¦42px; bottom:-34px¦-22px; width:3px; margin-left:-1.5px; background:#DDF5EE')}>
                            <div className="trail" style={s(`width:100%; height:100%; background:#06C4A0; animation-delay:${(i * 1.1).toFixed(1)}s`)} />
                        </div>}
                        <div className="ping" style={s(`position:relative; width:72px¦42px; height:72px¦42px; box-sizing:border-box; border-radius:50%; border:2px solid #CFD6D4; background:#fff; display:flex; align-items:center; justify-content:center; font-family:Montserrat,Pretendard,sans-serif; font-size:27px¦16px; font-weight:800; color:#111315; animation-delay:${(i * 1.1).toFixed(1)}s`)}>{i + 1}</div>
                    </div>
                    <div>
                        <h3 style={s('margin:2px 0 0¦1px 0 0; font-size:28px¦16.5px; line-height:1.35; letter-spacing:-0.04em; font-weight:800; color:#111315')}>{day.name}</h3>
                        <div style={s('margin-top:8px¦5px; font-size:21px¦13.5px; line-height:1.55; letter-spacing:-0.03em; color:#50565B')}>{day.text}</div>
                        {day.stay && <div style={s('display:inline-block; margin-top:10px¦6px; padding:6px 14px¦4px 9px; border-radius:99px; background:#F1F3F3; font-size:18px¦12px; font-weight:600; color:#50565B')}>{day.stay}</div>}
                    </div>
                    <div style={s('overflow:hidden; border-radius:14px¦9px')}>
                        <Pic w="160¦78" className="thumb" n={day.photo} alt="" style={s(`display:block; width:100%; height:130px¦74px; object-fit:cover; object-position:${day.pos}; animation-delay:${(i * 1.1).toFixed(1)}s`)} />
                    </div>
                </div>
            ))}
        </div>
        <p style={s('position:relative; margin:28px 0 0¦16px 0 0; text-align:center; font-size:18px¦12.5px; line-height:1.6; color:#666C71')}>※ 자세한 일정은 아래 일정표에서 확인해 주세요.</p>
    </section>
    );
}
