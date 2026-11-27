import type { Question } from "./questions";
import type { Lang } from "./types";
import { guWords, guRoman } from "./guNumbers";

// Hindi names are indexed by value. Common Roman spellings are aliases below.
const hindi = `शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे`.split(" ");
const roman = `shunya ek do teen chaar paanch chhah saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachis chabbis sattais atthais untis tees iktis battis taitis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chawalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athhattar unyasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanave banave tiranave chauranave panchanave chhiyanave sattanave atthanave ninyanave`.split(" ");
const aliases: Record<string, number> = { char:4, पाँच:5, chhe:6, cheh:6, छः:6, gyara:11, bara:12, chauda:14, chowdah:14, chaudha:14, chaubees:24, chobis:24, chhabbis:26, chhabbees:26, athais:28, athaais:28, chautis:34, chauttees:34, chavalis:44, chawalees:44, chiyalis:46, chiyalees:46, bayaasi:82, byasi:82 };
const words = new Map<string, number>();
hindi.forEach((word, n) => words.set(word, n)); roman.forEach((word, n) => words.set(word, n));
Object.entries(aliases).forEach(([word, n]) => words.set(word, n));
const small = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
small.forEach((word, n) => words.set(word, n));
const tens: Record<string, number> = { twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90 };
Object.entries(tens).forEach(([word, n]) => words.set(word, n));
type Token = { value: number; start: number; end: number };
const guMap=new Map<string,number>(); guWords.forEach((word,n)=>guMap.set(word,n)); guRoman.forEach((word,n)=>guMap.set(word,n));
Object.entries({"ચુંમાળીસ":44,"છેતાળીસ":46,"chhetalis":46,"chhavvis":26,"atthavish":28}).forEach(([word,n])=>guMap.set(word,n));
function numbers(text: string, lang?:Lang): Token[] {
  const tokens = Array.from(text.matchAll(/[a-z]+|[\u0900-\u097f\u0a80-\u0aff]+|[0-9]+/giu));
  const result: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]; const word = token[0]; let value = /^\d+$/.test(word) ? Number(word) : (lang === "gu" || /[\u0a80-\u0aff]/.test(word) ? guMap.get(word) ?? words.get(word) : words.get(word));
    if (value === undefined || value < 0) continue;
    let end = token.index! + word.length;
    if (tens[word] && tokens[i + 1] && /^[\s-]+$/.test(text.slice(end, tokens[i + 1].index))) {
      const unit = words.get(tokens[i + 1][0]);
      if (unit !== undefined && unit > 0 && unit < 10 && small.includes(tokens[i + 1][0])) { value += unit; end = tokens[++i].index! + tokens[i][0].length; }
    }
    result.push({ value, start: token.index!, end });
  }
  return result;
}
export function extractAnswer(transcript: string, question: Question, lang?:Lang): { value: number | null; ambiguous: boolean } {
  const text = transcript.toLowerCase().replace(/[\u0966-\u096f\u0ae6-\u0aef]/g, d => String(d.charCodeAt(0) - (d.charCodeAt(0) >= 0x0ae6 ? 0x0ae6 : 0x0966)));
  // An explanation after a leading answer is not a list of competing answers.
  const first = numbers(text,lang)[0];
  const leading = first && /^\s*$/.test(text.slice(0, first.start));
  let segment = text;
  if (leading && first.value !== question.a && first.value !== question.b) segment = text.split(/[,;]|\b(?:because|kyunki|kyonki|kyon|since)\b|क्योंकि/iu)[0];
  else {
    const cue = /(?:\b(?:answer|jawab|uttar|is|hai|equals)\b|जवाब|उत्तर|है|જવાબ|ઉત્તર|છે|=)\s*(?:(?:is|hai|है|છે)\s*)?/iu.exec(text);
    if (cue) segment = text.slice(cue.index + cue[0].length).split(/[,;]|\b(?:because|kyunki|kyonki|since)\b|क्योंकि/iu)[0];
  }
  let candidates = numbers(segment,lang);
  const nonOperands = candidates.filter(n => n.value !== question.a && n.value !== question.b);
  if (nonOperands.length) candidates = nonOperands;
  else if (candidates.length !== 1) candidates = [];
  const distinct = new Set(candidates.map(n => n.value));
  return { value: candidates[0]?.value ?? null, ambiguous: distinct.size > 1 };
}
