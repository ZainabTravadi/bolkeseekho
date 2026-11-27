import { extractAnswer } from "./parse";
import { forgotToReduceTens, reversedColumns, type Question } from "./questions";
import type { Diagnosis, Label, Lang } from "./types";

const guQuestions:Record<Label,string> = { borrowing:"ઉછીનું લઈને એકમ કેવી રીતે બાદ કરશો?", reversed_subtraction:"દરેક સ્થાનમાં કઈ સંખ્યામાંથી બાદ કરશો?", careless_slip:"શું તમે ગણતરી ફરી તપાસશો?", place_value:"અહીં દહાઈ અને એકમ શું દર્શાવે છે?", language_issue:"શું તમે બીજી રીતે સમજાવશો?", mastered:"તમે જવાબ કેવી રીતે મેળવ્યો?", needs_review:"તમારો જવાબ શું છે અને તમે કેવી રીતે મેળવ્યો?" };
const messages: Record<Label, { en: string; hi: string; note: string }> = {
  borrowing: { en: "How can you subtract the ones after borrowing?", hi: "उधार लेकर इकाई कैसे घटाओगे?", note: "Review reducing the tens after borrowing." },
  reversed_subtraction: { en: "Which number should you subtract from in each column?", hi: "हर खाने में किस संख्या से घटाना है?", note: "Review the order of subtraction in each column." },
  careless_slip: { en: "Can you check your calculation once more?", hi: "क्या तुम अपनी गणना फिर से जाँचोगे?", note: "Invite the student to check the calculation." },
  place_value: { en: "What do the tens and ones represent here?", hi: "यहाँ दहाई और इकाई क्या दिखाते हैं?", note: "Review tens and ones together." },
  language_issue: { en: "Can you explain your answer another way?", hi: "क्या तुम अपना जवाब दूसरे तरीके से समझाओगे?", note: "Check whether language support would help." },
  mastered: { en: "Can you explain how you found your answer?", hi: "तुमने अपना जवाब कैसे निकाला?", note: "The answer is correct; listen to the explanation." },
  needs_review: { en: "Can you tell me your answer and how you found it?", hi: "तुम्हारा जवाब क्या है और तुमने उसे कैसे निकाला?", note: "Review the response with the student." },
};
export async function diagnose(question: Question, transcript: string, opts: { lang: Lang }): Promise<Diagnosis> {
  const text = transcript.trim(); const parsed = extractAnswer(text, question, opts.lang); const answer = parsed.value;
  let label: Label = "needs_review"; let confidence = 0.3;
  if (text.length < 2 || answer === null) confidence = 0.2;
  else if (parsed.ambiguous) confidence = 0.4;
  else if (answer === question.correct) { label = "mastered"; confidence = 0.9; }
  else if (answer === forgotToReduceTens(question)) {
    label = "borrowing"; confidence = 0.8;
    if (/\b(?:borrow(?:ed|ing)?|udhaar|udhar|carry|le\s+liya|liya)\b|उधार|लिया/i.test(text) || /\b(?:1[0-9]|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|das|gyarah|barah|terah|chaudah|pandrah|solah|satrah|atharah|unnis)\b|(?:१०|११|१२|१३|१४|१५|१६|१७|१८|१९|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह|अठारह|उन्नीस)/i.test(text)) confidence = 0.9;
  } else if (answer === reversedColumns(question)) {
    label = "reversed_subtraction"; confidence = /\b(?:bada|bade|chhota|chota|bigger|smaller|ulta)\b|बड़ा|बड़े|छोटा|उल्टा/i.test(text) ? 0.9 : 0.8;
  } else if (Math.abs(answer - question.correct) === 1 || (question.correct >= 10 && answer === (question.correct % 10) * 10 + Math.floor(question.correct / 10))) {
    label = "careless_slip"; confidence = 0.65;
  } else if (/\b(?:tens|ones|das|dahai|ikai|place)\b|दहाई|इकाई/i.test(text)) { label = "place_value"; confidence = 0.6; }
  if (confidence < 0.6) label = "needs_review";
  return { answer_correct: !parsed.ambiguous && answer === question.correct, misconception: label, confidence, evidence: text.slice(0, 140), follow_up_question: opts.lang === "gu" ? guQuestions[label] : messages[label][opts.lang], teacher_note: messages[label].note };
}
