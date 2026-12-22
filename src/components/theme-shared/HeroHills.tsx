/** 첫 화면 아래의 하얀 언덕과 그 위를 지나는 말·낙타·사람(디자인 그림 그대로). */
const HORSE = 'M9 19C12 15 20 15 27 16.500 33 17.500 37 14 40 9.500 42 6.500 45 5 48 5L49.500 2.500 50.500 5.500C53 7.500 55.500 10.500 57.500 13.500 58 15 56.500 16.500 54.800 16 52 15 50 14.500 48.500 15.500 46.500 20 45.500 24.500 41 27L46.500 31 53 30.500 53.500 32.800 46 34 38 28.500C36.500 29 35 29 33.500 28.800L40 34.500 38.500 41 36.200 40.500 37 35.800 29 28.500C25 27.500 21 27 18.500 27.500L14 32.500 7.500 33.500 3.500 38 1.800 36.500 6 31 12 30 14.500 25.500C12.500 25 11 24 10.500 22.500L9.500 28.500 12 33 8.500 39.500 6.300 38.500 9 33.500 6.500 29 8 21C5 20 2.500 21.500 .5 24.500 .8 20.500 4 17.500 9 19Z';
const CAMEL = 'M10 26C10 20 14 19 17 19 18 11 23 10 25 17.500 27 20 30 20 31 17.500 33 9.500 38 10 40 18.500 45 20 47.500 21 49 17 50 12 51 8 54 7 57 5 62 6.500 62 9.500 62 12 58 12 56 12.500 55 19 53 26.500 47 29 46 30 45.500 31 45.700 33L47 46H44L41.500 33C34 35 26 35 20 33L19 46H16L15.500 33C11 33 10 30 10 26ZM38 32 36.500 46H39.500L42.500 32ZM22 32 23.500 46H26.500L25.500 32ZM11 24 8 33 12 27Z';
const SHADES = ['#2A2F35', '#4A5159', '#16191D', '#2A2F35', '#4A5159'];
/** 언덕을 따라 조금씩 다른 높이로 걷는다 */
const STEP = [0, 7, 3, 10, 6];
const HORSE_SIZE = { pc: [[58, 41], [54, 38], [51, 36], [58, 41], [54, 38]], mobile: [[34, 24], [31, 22], [29, 21], [34, 24], [31, 22]] };
const WALKER_SIZE = { pc: [[27, 40], [25, 37], [24, 35], [27, 40], [25, 37]], mobile: [[18, 26], [17, 25], [16, 23], [18, 26], [17, 25]] };
/** 양: [왼쪽 %, 위 %, 너비, 높이] */
const SHEEP = { pc: [[6, 46, 32, 21], [11, 37, 27, 17], [13, 54, 35, 23], [18, 42, 30, 20], [23, 34, 25, 16]], mobile: [[7, 44, 20, 13], [14, 36, 18, 11], [16, 52, 22, 14], [23, 40, 17, 11]] };

const Walker = () => (
    <>
        <path d="M14.5 25 20 41M14 25 8 41" strokeWidth="3.8" /><path d="M15.5 13.5 14.2 24" strokeWidth="7" /><path d="M8.5 13.5v8" strokeWidth="6.4" />
        <path d="M17 15.5 22 21" strokeWidth="2.8" /><path d="M22.5 17 25 41" strokeWidth="1.5" /><circle cx="17" cy="6.5" r="2.2" strokeWidth="4" /><path d="M12.5 4.2h9.5" strokeWidth="2" />
    </>
);

export function HeroHills({ herd, compact }: { herd: 'horses' | 'camels' | 'walkers'; compact: boolean }) {
    const at = compact ? 'mobile' : 'pc';
    const view = compact ? '0 0 430 90' : '0 0 860 150';
    return (
        <div className="hills" aria-hidden="true">
            <svg className="far" viewBox={view} preserveAspectRatio="none"><path d={compact ? 'M0 55 C68 9 129 18 197 59 S352 1 430 45 V90 H0Z' : 'M0 93 C137 15 258 30 395 99 S705 3 860 75 V150 H0Z'} /></svg>
            <div className={`herd ${herd}`}><div>
                {SHADES.map((shade, i) => {
                    if (herd === 'camels') return <svg key={i} viewBox="4 2 62 46" width={compact ? 38 : 62} height={compact ? 28 : 46} fill={SHADES[0]} style={{ animationDelay: `${i * 0.3}s` }}><path d={CAMEL} /></svg>;
                    const [width, height] = (herd === 'horses' ? HORSE_SIZE : WALKER_SIZE)[at][i];
                    const style = { marginBottom: STEP[i], animationDelay: `${i * 0.13}s` };
                    return herd === 'horses'
                        ? <svg key={i} viewBox="0 0 60 43" width={width} height={height} fill={shade} style={style}><path d={HORSE} /></svg>
                        : <svg key={i} viewBox="0 0 30 44" width={width} height={height} fill="none" stroke={shade} strokeLinecap="round" strokeLinejoin="round" style={style}><Walker /></svg>;
                })}
            </div></div>
            <svg className="near" viewBox={view} preserveAspectRatio="none"><path d={compact ? 'M0 27 C86 81 154 67 240 36 S369 76 430 18 V90 H0Z' : 'M0 45 C172 135 309 112 481 60 S739 127 860 30 V150 H0Z'} /></svg>
            {herd !== 'camels' && SHEEP[at].map(([x, y, width, height], i) => (
                <svg key={i} className="sheep" viewBox="3 3 38 25" width={width} height={height} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.4}s` }}>
                    <g fill="#fff"><circle cx="12" cy="13" r="7" /><circle cx="19" cy="11" r="7.5" /><circle cx="26" cy="13" r="7" /><circle cx="19" cy="16" r="7.5" /></g>
                    <g fill="#16191D"><ellipse cx="34" cy="15.5" rx="5" ry="3.9" transform="rotate(28 34 15.5)" /><path d="M10 19h2.6v8H10zM15 21h2.6v6H15zM22 21h2.6v6H22zM26.5 19h2.6v8h-2.6z" /></g>
                </svg>
            ))}
        </div>
    );
}
