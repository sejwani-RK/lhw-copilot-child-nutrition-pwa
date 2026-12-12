/**
 * Shared speech helpers for diet-plan audio (used by the client and by
 * /api/speak-plan).
 *
 * No major cloud TTS service ships a native Sindhi neural voice. To give
 * caregivers natural-sounding Sindhi audio we read the Sindhi text with the
 * Urdu (ur-PK) neural voice after mapping Sindhi-only letters to the Urdu
 * letters (or digraphs) that produce the closest sound. Sindhi and Urdu share
 * most of their phonology and vocabulary, so the result is clear and easily
 * understood by Sindhi speakers. A native Sindhi engine (espeak-ng "sd") is
 * used as the offline / self-hosted fallback.
 */

export type SpeechLang = "en" | "ur" | "sd";

export const SPEECH_LANGS: SpeechLang[] = ["en", "ur", "sd"];

export function isSpeechLang(value: unknown): value is SpeechLang {
  return value === "en" || value === "ur" || value === "sd";
}

/** Neural voices used by the online engine (Microsoft Edge read-aloud). */
export const EDGE_VOICES: Record<SpeechLang, string> = {
  en: "en-IN-NeerjaNeural",
  ur: "ur-PK-UzmaNeural",
  // Sindhi is spoken by the Urdu voice after transliteration (see above).
  sd: "ur-PK-UzmaNeural",
};

/** Voices for the offline espeak-ng fallback (native Sindhi supported). */
export const ESPEAK_VOICES: Record<SpeechLang, string> = {
  en: "en-us",
  ur: "ur",
  sd: "sd",
};

// Order matters: Sindhi "ک" is the aspirated /kʰ/ and must become "کھ"
// before Sindhi "ڪ" (/k/) is mapped to Urdu "ک".
const SINDHI_TO_URDU: Array<[RegExp, string]> = [
  [/ک/g, "کھ"], // kh (Sindhi khe)
  [/ڪ/g, "ک"], // k
  [/ڳ/g, "گ"], // implosive g
  [/ڱ/g, "نگ"], // velar nasal
  [/ڄ/g, "ج"], // implosive j
  [/ڃ/g, "نی"], // palatal nasal
  [/ٻ/g, "ب"], // implosive b
  [/ڀ/g, "بھ"], // bh
  [/ٿ/g, "تھ"], // th
  [/ٽ/g, "ٹ"], // retroflex t
  [/ٺ/g, "ٹھ"], // retroflex th
  [/ڊ/g, "ڈ"], // retroflex d
  [/ڏ/g, "ڈ"], // implosive d
  [/ڍ/g, "ڈھ"], // retroflex dh
  [/ڌ/g, "دھ"], // dh
  [/ڙ/g, "ڑ"], // retroflex flap
  [/ڻ/g, "ن"], // retroflex nasal
  [/ڦ/g, "پھ"], // ph
  [/ڇ/g, "چھ"], // chh
  [/ي/g, "ی"], // Arabic yeh -> Farsi/Urdu yeh
  [/ى/g, "ی"],
  [/ه/g, "ہ"], // Sindhi heh -> Urdu heh goal
  [/ك/g, "ک"], // Arabic kaf
];

/** Convert Sindhi script into Urdu script that an Urdu voice pronounces well. */
export function sindhiToUrduReadable(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SINDHI_TO_URDU) {
    out = out.replace(pattern, replacement);
  }
  // Sindhi full stop / list markers read as pauses.
  return out.replace(/۔/g, "۔ ").replace(/\s{2,}/g, " ").trim();
}

/** Text the online Urdu voice should read for a given plan language. */
export function textForNeuralVoice(text: string, lang: SpeechLang): string {
  return lang === "sd" ? sindhiToUrduReadable(text) : text;
}
