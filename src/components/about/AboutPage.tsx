import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ConnectSection } from '../home/ConnectSection';
import { PARTNERS } from '../home/homeContent';
import { useReveal } from '../product/commonDesign/motion';
import { SIcon } from '../site-seed/seed';
import { BOARD, CARE, EVENTS, FILM, HERO, HISTORY, PEOPLE, PLACES, STORY, type AboutPhoto } from './aboutContent';
import './about.css';

/**
 * 여행사 소개(/about, 2026-12-24 오너 요청). 머리·바닥은 Layout이 그리고 여기는 본문만 그린다.
 * 순서: 첫 화면(사진 3장) → 어떤 여행사인지·영상 → 만든 사람(2026-12-26 오너 요청으로 영상 바로 아래) → 본사·대리점·여행지 → 선입견을 깨는 준비(숙소 포함) → 여행지 → 행사·전시 연혁과 협업한 업체(2026-12-28 오너 요청으로 여행 내용 뒤) → 문의·SNS(홈과 같은 부품).
 */
function Photo({ photo, sizes, eager = false }: { photo: AboutPhoto; sizes: string; eager?: boolean }) {
    const file = (w: number) => `${photo.base}-${w}.webp`;
    return (
        <img src={file(photo.widths[photo.widths.length - 1])} srcSet={photo.widths.map((w) => `${file(w)} ${w}w`).join(', ')} sizes={sizes} alt={photo.alt}
            loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" style={photo.at ? { objectPosition: photo.at } : undefined} />
    );
}

const lines = (list: string[], accent?: string) => list.map((line) => <span key={line} className={line === accent ? 'ln point' : 'ln'}>{line}</span>);

function Head({ title, text, accent }: { title: string[]; text: ReactNode; accent?: string }) {
    return (
        <div className="head">
            <h2 data-mo="">{lines(title, accent)}</h2>
            <p data-mo="" data-d="100">{text}</p>
        </div>
    );
}

/** 첫 화면: 사진 3장이 6초마다 바뀐다. 아래 단추로 고르고, 단추에 손을 대고 있는 동안은 멈춘다. 둘째·셋째 사진은 2.5초 뒤에 받는다. */
function Hero() {
    const [at, setAt] = useState(0);
    const [rest, setRest] = useState(false);
    useEffect(() => {
        const timer = window.setTimeout(() => setRest(true), 2500);
        return () => window.clearTimeout(timer);
    }, []);
    return (
        <section className="hero" aria-label="몽골리아 은하수">
            {HERO.slides.map((slide, i) => (i === 0 || rest) && (
                <div key={slide.en} className="slide" data-on={i === at || undefined} aria-hidden={i !== at}>
                    <Photo photo={slide.photo} sizes="(max-aspect-ratio: 3/2) 150svh, 100vw" eager={i === 0} />
                </div>
            ))}
            <div className="shade" />
            <div className="col">
                <h1>{lines(HERO.title)}</h1>
                <p>{lines(HERO.text)}</p>
                <div className="picks">
                    {HERO.slides.map((slide, i) => (
                        <button key={slide.en} type="button" aria-pressed={i === at} onClick={() => { setRest(true); setAt(i); }}>
                            <span className="bar">{i === at && <i onAnimationEnd={() => setAt((at + 1) % HERO.slides.length)} />}</span>
                            <b>{slide.label}</b>
                            <span className="en">{slide.en}</span>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    );
}

const SOUND_OFF = 'M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5zM16 9.6l4.8 4.8M20.8 9.6 16 14.4';

/**
 * 영상: 화면에 절반 넘게 들어오면 소리 없이 저절로 틀고 끝나면 처음부터 되풀이한다(2026-12-24 오너 요청). 브라우저가 소리 있는 자동 재생을 막으므로 소리는 누르면 켠다.
 * 유튜브 재생기는 그때 불러온다(첫 화면 속도). ‘동작 줄이기’ 기기에서는 예전처럼 사진만 보이고 눌러야 튼다.
 * 사이트 전체의 no-referrer를 이 재생기에만 푼다(유튜브가 요구).
 */
function Film() {
    const frame = useRef<HTMLDivElement>(null);
    const [mode, setMode] = useState<'photo' | 'silent' | 'loud'>('photo');
    useEffect(() => {
        const el = frame.current;
        if (!el || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const seen = new IntersectionObserver((entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            seen.disconnect();
            setMode((now) => (now === 'photo' ? 'silent' : now));
        }, { threshold: 0.5 });
        seen.observe(el);
        return () => seen.disconnect();
    }, []);
    const src = `https://www.youtube-nocookie.com/embed/${FILM.id}?autoplay=1&loop=1&playlist=${FILM.id}&rel=0&playsinline=1${mode === 'silent' ? '&mute=1&controls=0' : ''}`;
    return (
        <figure className="film" data-mo="">
            <div className="frame" ref={frame}>
                {mode === 'photo' ? (
                    <button type="button" className="still" onClick={() => setMode('loud')} aria-label="여행사 소개 영상 재생">
                        <Photo photo={FILM.photo} sizes="(min-width: 1120px) 1056px, 100vw" />
                        <span className="go">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 4.8v14.4L19.4 12z" /></svg>
                        </span>
                    </button>
                ) : (
                    <iframe key={mode} src={src} title={FILM.title} referrerPolicy="strict-origin-when-cross-origin"
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                )}
                {mode === 'silent' && (
                    <button type="button" className="hear" onClick={() => setMode('loud')}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SOUND_OFF} /></svg>
                        소리 켜기
                    </button>
                )}
            </div>
            <figcaption>
                <span>{FILM.title}<span className="num">{FILM.length}</span></span>
                <a href={FILM.url} target="_blank" rel="noopener noreferrer">유튜브에서 보기<SIcon name="chevronRight" size={16} stroke={2} /></a>
            </figcaption>
        </figure>
    );
}

export function AboutPage({ compact }: { compact: boolean }) {
    const root = useRef<HTMLDivElement>(null);
    useReveal(root);
    return (
        <div ref={root} className="mwab">
            <Hero />

            <section className="dark">
                <div className="col">
                    <div className="head story">
                        <h2 data-mo="">{lines(STORY.title, STORY.accent)}</h2>
                        <div data-mo="" data-d="100">
                            <strong className="years"><b className="num">{STORY.years}</b><b>{STORY.yearsUnit}</b>{STORY.yearsText}</strong>
                            <p>{STORY.text}</p>
                        </div>
                    </div>
                    <Film />
                </div>
            </section>

            <section className="people">
                <div className="col">
                    <Head title={PEOPLE.title} text={PEOPLE.text} />
                    <ul>
                        {PEOPLE.list.map((p, i) => (
                            <li key={p.en} data-mo="" data-d={i * 90}>
                                <img src={`${p.photo}-${p.widths[1]}.webp`} srcSet={p.widths.map((w) => `${p.photo}-${w}.webp ${w}w`).join(', ')} sizes="(min-width: 1024px) 336px, 112px" width={p.widths[1]} height={p.height} alt={`${p.role} ${p.name}`} loading="lazy" decoding="async" />
                                <div>
                                    <span className="role">{p.role}</span>
                                    <h3>{p.name}<span className="en">{p.en}</span></h3>
                                    {p.lines.map((line) => <p key={line}>{line}</p>)}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="dark facts" aria-label="본사와 한국 대리점, 여행지">
                <div className="col">
                    <dl className="board">
                        {BOARD.map((row, i) => (
                            <div key={row.label} data-mo="" data-d={i * 90}>
                                <dt>{row.label}</dt>
                                <dd className="place">{row.place}</dd>
                                <dd className="what">{row.text}</dd>
                                <dd className="act">
                                    {row.link?.to && <Link to={row.link.to}>{row.link.label}<SIcon name="chevronRight" size={16} stroke={2} /></Link>}
                                    {row.link?.href && <a href={row.link.href} target="_blank" rel="noopener noreferrer">{row.link.label}<SIcon name="chevronRight" size={16} stroke={2} /></a>}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            <section className="care">
                <div className="col">
                    <div className="side"><Head title={CARE.title} text={CARE.text} accent={CARE.accent} /></div>
                    <ol>
                        {CARE.list.map((item) => (
                            <li key={item.name} data-mo="">
                                <div className="pic"><Photo photo={item.photo} sizes="(min-width: 1024px) 600px, 100vw" /></div>
                                <p className="doubt">“{item.doubt}”</p>
                                <h3>{item.title}</h3>
                                <p>{item.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="places" aria-label="여행지">
                {PLACES.map((place) => (
                    <Link key={place.en} to={place.to}>
                        <Photo photo={place.photo} sizes="(min-width: 1024px) 50vw, 300px" />
                        <span className="txt">
                            <span className="en">{place.en}</span>
                            <b>{place.name}</b>
                            <span className="sub">{place.text}</span>
                        </span>
                        <span className="arrow"><SIcon name="arrowRight" size={20} stroke={2} /></span>
                    </Link>
                ))}
            </section>

            <section className="events">
                <div className="col">
                    <Head title={EVENTS.title} text={EVENTS.text} accent={EVENTS.accent} />
                    <div className="log">
                        {HISTORY.map((group) => (
                            <section key={group.year} aria-label={`${group.year}년`}>
                                <h3 className="year" data-mo="">{group.year}</h3>
                                <ol>
                                    {group.list.map((item) => (
                                        <li key={item.title} data-mo="">
                                            <span className="month">{item.month}</span>
                                            <div className={item.photos.length > 1 ? 'shots many' : 'shots'}>
                                                {item.photos.map((photo) => <div key={photo.base} className="pic"><Photo photo={photo} sizes="150px" /></div>)}
                                            </div>
                                            <div className="about">
                                                <span className="kind">{item.kind}</span>
                                                <h4>{item.title}</h4>
                                                {item.place && <p>{item.place}</p>}
                                                {item.jobs && <ul className="did">{item.jobs.map((job) => <li key={job}>{job}</li>)}</ul>}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        ))}
                    </div>
                    <ul className="jobs" data-mo="">{EVENTS.items.map((item) => <li key={item}><SIcon name="checkMark" size={18} stroke={2} />{item}</li>)}</ul>
                    <h3 className="with" data-mo="">{EVENTS.partners}</h3>
                    <ul className="logos" data-mo="">
                        {PARTNERS.map((partner) => <li key={partner.name}><img src={partner.image} alt={partner.name} loading="lazy" decoding="async" /></li>)}
                    </ul>
                </div>
            </section>

            <ConnectSection compact={compact} partners={false} />
        </div>
    );
}
