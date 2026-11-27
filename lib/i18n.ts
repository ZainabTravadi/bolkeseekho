import type { Lang } from "./types";

export const strings = {
  hi: {
    start:"शुरू करें", listening:"सुन रहा हूँ…", thinking:"समझ रहा हूँ…", confirm:"आपने {n} बोला?", yes:"हाँ", no:"नहीं", retry:"फिर से बोलिए, थोड़ा पास आकर", teacherWillCheck:"ठीक है, टीचर देखेंगी", praise:"शाबाश!", next:"आगे", finished:"बहुत बढ़िया!", newChild:"नया बच्चा", audioNote:"आवाज़ सेव नहीं होती", micDenied:"माइक की अनुमति नहीं मिली", voiceUnavailable:"आवाज़ उपलब्ध नहीं है", offline:"इंटरनेट नहीं है", sayAnswer:"सिर्फ जवाब की संख्या बोलें", listen:"जवाब बोलें", replay:"सवाल फिर सुनें", demo:"डेमो आवाज़ें", useMic:"माइक इस्तेमाल करें", demoNote:"नमूना जवाब चुनें", correct:"सही जवाब", borrowing:"उधार वाला जवाब", reversed:"उलटा घटाना", noisy:"अस्पष्ट जवाब", empty:"चुप्पी", followUp:"जवाब फिर बोलें", progress:"सवाल", language:"Switch to English", stars:"पूरे किए सवाल", tryAgain:"फिर कोशिश करें", feedback:"आगे बढ़ें",
  },
  en: {
    start:"Start", listening:"Listening…", thinking:"Thinking…", confirm:"Did you say {n}?", yes:"Yes", no:"No", retry:"Try again, a little closer to the microphone", teacherWillCheck:"It's okay, your teacher will check", praise:"Well done!", next:"Next", finished:"All done!", newChild:"New child", audioNote:"Audio is not saved", micDenied:"Microphone permission was denied", voiceUnavailable:"Voice is unavailable", offline:"You're offline", sayAnswer:"Say just the answer number", listen:"Say your answer", replay:"Hear the question again", demo:"Demo voices", useMic:"Use microphone", demoNote:"Choose a sample answer", correct:"Correct answer", borrowing:"Borrowing answer", reversed:"Reversed columns", noisy:"Unclear answer", empty:"Silence", followUp:"Say your answer again", progress:"Question", language:"हिन्दी में बदलें", stars:"Questions completed", tryAgain:"Try again", feedback:"Continue",
  },
} satisfies Record<Lang, Record<string,string>>;
export function copy(lang: Lang) { return strings[lang]; }
