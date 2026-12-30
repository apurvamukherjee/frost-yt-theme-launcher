const NUMBERS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const PARTS = ['', 'five', 'ten', 'quarter', 'twenty', 'twenty-five', 'half'];

/** The time as you'd say it, to the last five minutes: "It’s twenty past four". */
export function timeInWords(hour: number, minute: number): string {
  const step = Math.floor(minute / 5);
  const name = (h: number) => (h % 24 === 0 ? 'midnight' : h % 24 === 12 ? 'noon' : NUMBERS[h % 12]);
  if (step === 0) return h12(hour) ? `It’s ${name(hour)}` : `It’s ${name(hour)} o’clock`;
  const past = step <= 6;
  return `It’s ${PARTS[past ? step : 12 - step]} ${past ? 'past' : 'to'} ${name(past ? hour : hour + 1)}`;
}
const h12 = (h: number) => h % 12 === 0;

/** The digits of a clock, "9:05", and which half of the day it is when that needs saying. */
export function clockDigits(d: Date, twelve: boolean): { hours: string; minutes: string; half: string } {
  const h = d.getHours();
  return { hours: twelve ? String(h % 12 || 12) : String(h).padStart(2, '0'), minutes: String(d.getMinutes()).padStart(2, '0'), half: twelve ? (h < 12 ? 'AM' : 'PM') : '' };
}
