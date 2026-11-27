export type Question = { id: string; a: number; b: number; correct: number; hi: string; en: string; gu: string };
export const questions: Question[] = [[52, 38], [61, 27], [73, 45], [40, 18], [83, 49]].map(([a, b]) => ({ id: `${a}-${b}`, a, b, correct: a - b, hi: `${a} में से ${b} घटाओ`, en: `Subtract ${b} from ${a}.`, gu: `${a} માંથી ${b} બાદ કરો.` }));
export function forgotToReduceTens(q: Question): number {
  return (Math.floor(q.a / 10) - Math.floor(q.b / 10)) * 10 + q.a % 10 + 10 - q.b % 10;
}
export function reversedColumns(q: Question): number {
  return Math.abs(Math.floor(q.a / 10) - Math.floor(q.b / 10)) * 10 + Math.abs(q.a % 10 - q.b % 10);
}
