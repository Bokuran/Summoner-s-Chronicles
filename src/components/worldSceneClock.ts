import { hourAt, nextDayPhase } from './worldDaylight.ts';
import { weatherAt, nextWeatherOffset } from './worldWeather.ts';
export function createWorldSceneClock(now: () => number) {
    let dayOffset = 12, weatherOffset = 0;
    const hour = (time: number) => hourAt(time, dayOffset);
    const weather = (time: number) => weatherAt(time, weatherOffset);
    return { hour, weather, advanceDay() { const time = now(); dayOffset += nextDayPhase(hour(time)) - hour(time); }, advanceWeather() { weatherOffset = nextWeatherOffset(now(), weatherOffset); } };
}
// One clock for all scene remounts; not persisted and not part of game time.
export const worldSceneClock = createWorldSceneClock(() => performance.now());
