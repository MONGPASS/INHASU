/** Shared recommendation from nightly moon brightness (%) and minutes of moonless astronomical darkness. */
export const MIN_DARK_MINUTES = 180;
export const MAX_MOON_BRIGHTNESS = 25;
/** @param {number} moonBrightness @param {number} darkMinutes */
export function isNightRecommended(moonBrightness, darkMinutes) {
  return moonBrightness <= MAX_MOON_BRIGHTNESS && darkMinutes >= MIN_DARK_MINUTES;
}
