/* 견적서 투어 차량 안내(한 페이지)에 쓰는 차량 9대 정보 — 2026-12-18 오너 승인 미리보기 그대로.
   /api/migrate-db 가 한 번만 실행한다(kv 표식 QUOTE_VEHICLE_SEED_MARK).
   - 이미 등록된 차량의 번호판·소개·기사·지역 같은 다른 칸은 그대로 둔다.
   - 하이에스 6인승·8인승을 '하이에스'(6~8인승) 하나로 합치고, 12인승은 '하이에스(12인승)'으로 이름을 바꾼다.
   - 새 사진(소형·대형버스, 12인승 외관, 랜드크루저, 푸르공)은 public/img/quote-vehicles 정적 파일이다.
     예전 사진은 지우지 않고 뒤로 보낸다(견적서는 1번=외관, 2번=내부만 쓴다). */

export const QUOTE_VEHICLE_SEED_MARK = 'migration:quote-vehicles-2026-12-18';

const IMG = name => `/img/quote-vehicles/${name}.webp`;

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const photosOf = row => [row?.img, ...(Array.isArray(row?.imgs) ? row.imgs : [])]
  .filter(x => typeof x === 'string' && x.trim());
const uniq = list => [...new Set(list.filter(Boolean))];

/** 외관·내부 사진을 맨 앞에 두고, 예전 사진은 그 뒤에 남긴다. */
const withPhotos = (row, front) => {
  const photos = uniq([...front, ...photosOf(row)]);
  return { ...row, img: photos[0], imgs: photos };
};

const INFO = {
  'Starex': { seats: '6인승', luggage: '6개', comfort: 3, recommendFor: '4~6인 가족·친구, 실속형 여행', recommendPlaces: '테를지, 중앙몽골' },
  '토요타 벨파이어': { seats: '6인승', luggage: '5-6개', comfort: 5, recommendFor: '부모님 동반·허니문, 편안함이 중요한 여행', recommendPlaces: '울란바타르 근교, 테를지' },
  '하이에스': { seats: '6~8인승', comfort: 4, standard: true, recommendFor: '짐이 많은 4~8인, 장거리 여행', recommendPlaces: '중앙몽골, 고비사막, 홉스골' },
  '토요타 알파트': { seats: '6', luggage: '대형 캐리어 4개 적재 가능', comfort: 5, standard: true, recommendFor: 'VIP·품격 있는 가족 여행', recommendPlaces: '울란바타르 근교, 테를지' },
  '소형버스': { seats: '15인승(최대 12인)', luggage: '12개', comfort: 3, recommendFor: '10~12인 단체', recommendPlaces: '울란바타르, 테를지' },
  '대형버스': { seats: '45 인승', comfort: 3, recommendFor: '20인 이상 대규모 단체', recommendPlaces: '울란바타르 시내·근교' },
  '하이에스(12인승)': { seats: '12인승', luggage: '12개', comfort: 4, recommendFor: '9~12인 단체 투어, 공항 픽업', recommendPlaces: '중앙몽골, 고비사막' },
  '푸르공': { seats: '6', comfort: 1, recommendFor: '2030, 사진 촬영용', recommendPlaces: '남고비' },
  '토요타 랜드크루저': { seats: '4', comfort: 4, recommendFor: '2~4인 소규모, 오프로드 모험', recommendPlaces: '고비사막, 홉스골, 서부 몽골' },
};

/** 등록 차량 목록(kv 'vehicles' 객체)에 승인된 차량 정보를 더한 새 객체. 원본은 바꾸지 않는다. */
export function applyQuoteVehicleSeed(library) {
  const src = isObj(library) ? library : {};
  const out = {};
  const hiace12 = src['하이에스'];          // 지금의 '하이에스'는 12인승
  const hiace8 = src['하이에스(8인승)'];
  const hiace6 = src['하이에스(6인승)'];

  for (const [name, row] of Object.entries(src)) {
    if (name === '하이에스(6인승)') continue;                 // '하이에스'로 합침
    if (name === '하이에스(8인승)') { out['하이에스'] = { ...(isObj(row) ? row : {}) }; continue; }
    if (name === '하이에스' && (hiace8 || hiace6)) { out['하이에스(12인승)'] = { ...(isObj(row) ? row : {}) }; continue; }
    out[name] = isObj(row) ? { ...row } : row;
  }
  if (!out['하이에스'] && hiace6) out['하이에스'] = { ...hiace6 };

  // 하이에스(6~8인승): 외관 = 6인승 대표 사진, 내부 = 8인승 두 번째 사진(미리보기와 같음).
  if (isObj(out['하이에스'])) {
    const ext = photosOf(hiace6)[0];
    const int = photosOf(hiace8).find(p => p !== photosOf(hiace8)[0]);
    out['하이에스'] = withPhotos(out['하이에스'], [ext || photosOf(out['하이에스'])[0], int]);
  }
  // 하이에스(12인승): 흰 배경 외관 + 하이에스 내부.
  if (isObj(out['하이에스(12인승)']) && hiace12) {
    const int = photosOf(hiace8).find(p => p !== photosOf(hiace8)[0]);
    out['하이에스(12인승)'] = withPhotos(out['하이에스(12인승)'], [IMG('h12_o'), int]);
  }
  if (isObj(out['소형버스'])) out['소형버스'] = withPhotos(out['소형버스'], [IMG('sbus_o'), IMG('sbus_i')]);
  if (isObj(out['대형버스'])) out['대형버스'] = withPhotos(out['대형버스'], [IMG('bus_o'), IMG('bus_i')]);
  out['푸르공'] = withPhotos(isObj(out['푸르공']) ? out['푸르공'] : { desc: '', luggage: '', plate: '' }, [IMG('purgon_o'), IMG('purgon_i')]);
  out['토요타 랜드크루저'] = withPhotos(isObj(out['토요타 랜드크루저']) ? out['토요타 랜드크루저'] : { desc: '', luggage: '', plate: '' }, [IMG('lc_o'), IMG('lc_i')]);

  for (const [name, info] of Object.entries(INFO)) {
    if (isObj(out[name])) out[name] = { ...out[name], ...info };
  }
  return out;
}
