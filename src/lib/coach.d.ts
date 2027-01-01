export type Face =
  | 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'book' | 'solved' | 'recall'
  | 'inaccuracy' | 'mistake' | 'miss' | 'blunder' | 'again' | 'careful' | 'slip' | 'lost'
  | 'hello' | 'ready' | 'explain' | 'yourmove' | 'thinking' | 'hint' | 'trap' | 'hurry'
  | 'learned' | 'levelup' | 'won' | 'draw';
export type CoachApi = {
  show(face: Face): CoachApi; talk(on?: boolean): CoachApi; update(seconds: number): CoachApi;
  start(): CoachApi; stop(): CoachApi; destroy(): void; still?: boolean; svg: SVGSVGElement;
};
export function createCoach(host: Element, opt?: { id?: string; viewBox?: string; label?: string }): CoachApi;
