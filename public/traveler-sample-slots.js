const TYPES = ["\uC131\uC778", "\uC544\uB3D9", "\uC720\uC544"];
const MAX_SLOTS = 60;
function travelerTypes(counts = {}) {
  const people = [counts?.adult, counts?.child, counts?.infant];
  return TYPES.flatMap((type, i) => Array.from({ length: Math.max(0, Math.min(30, Math.floor(Number(people[i])) || 0)) }, () => type));
}
const isFilledTraveler = (t) => !!t && ["nameKo", "passportName", "phone", "passportNo"].some((key) => String(t[key] || "").trim());
const peopleKey = (rec) => ["adult", "child", "infant"].map((key) => Math.max(0, Number(rec?.[key]) || 0)).join("-");
function travelerSlots(rec, booking = rec?.booking) {
  const record = rec || {}, manual = booking?.travelerSlots;
  const byHand = manual && manual.people === peopleKey(record) && Array.isArray(manual.types) && manual.types.length > 0;
  const wanted = byHand ? manual.types.slice(0, MAX_SLOTS).map((type) => TYPES.includes(String(type)) ? String(type) : "\uC131\uC778") : travelerTypes(record);
  const filled = (Array.isArray(booking?.travelers) ? booking.travelers : []).filter(isFilledTraveler);
  const rest = wanted.slice();
  filled.forEach((t) => {
    const at = rest.indexOf(t.type || "\uC131\uC778");
    if (at >= 0) rest.splice(at, 1);
  });
  return [
    ...filled.map((traveler) => ({ type: String(traveler.type || "\uC131\uC778"), traveler })),
    ...rest.slice(0, Math.max(0, wanted.length - filled.length)).map((type) => ({ type, traveler: null }))
  ];
}
function withTravelerSlots(rec, booking, types) {
  const { travelerSlots: _previous, ...rest } = booking;
  const same = types.slice().sort().join() === travelerTypes(rec).sort().join();
  return same ? rest : { ...rest, travelerSlots: { people: peopleKey(rec), types } };
}
export {
  isFilledTraveler,
  travelerSlots,
  travelerTypes,
  withTravelerSlots
};
