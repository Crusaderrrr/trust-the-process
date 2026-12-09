import type { DotMode } from '../../domain/calendar';

// Per device, like the other display choices: the calendar opens in the last mode used here.
const KEY = 'ttp.calendarDots';

export const getDotMode = (): DotMode => (localStorage.getItem(KEY) === 'template' ? 'template' : 'mood');

export const setDotMode = (mode: DotMode): void => localStorage.setItem(KEY, mode);
