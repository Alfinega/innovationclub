// Reads what people write to each other in a live class before others see it. Swear words are starred out.
// Sexual, hateful, threatening, bullying or grooming words stop the message. A student's phone number or email
// address is hidden. Adapted from EDUCOM's content filter. It is a net with holes: staff still read the chat.

const LEET: Record<string, string> = { "0": "o", "1": "i", "!": "i", "3": "e", "4": "a", "@": "a", "5": "s", $: "s", "7": "t", "8": "b", "+": "t" };

/** Small letters without accents, number tricks or repeated letters, so that "fuuu4" and "fua" read the same. */
const bare = (word: string) => word.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[01!34@5$78+]/g, (c) => LEET[c] ?? c).replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");

// Whole words with common endings only, so that "class" or "Scunthorpe" is never stopped.
const ENDINGS = ["", "s", "es", "ed", "er", "ers", "ing", "in", "y", "ies", "head", "face"];
const list = (words: string) => new Set(words.split(" ").flatMap((w) => ENDINGS.map((e) => bare(w + e))));
const SWEARING = list("fuck fck fuk motherfuck shit bulshit bitch bastard ashole arsehole dick wanker bolocks piss twat prick cunt slut whore");
const NEVER = list("porn porno nudes horny blowjob onlyfans boobs titie pusy dildo erotic sexting nigga fagot faggot");

const PHRASES = [
  "dont tell your parents", "dont tell ur parents", "dont tell anyone", "dont tell your mum", "dont tell your mom", "dont tell your teacher", "our little secret", "keep this between us", "this is between us",
  "send me a photo", "send me a picture", "send pics", "send a pic", "are you alone", "delete this message", "delete this chat", "meet me alone", "what are you wearing", "come to my house alone", "i will pay you to meet",
  "i will kill you", "ill kill you", "gonna kill you", "going to kill you", "kill you", "shoot you", "stab you", "bomb the school", "burn the school", "beat you up", "i know where you live",
  "kill yourself", "kys", "go die", "you should die", "nobody likes you", "everyone hates you", "you are ugly", "ur ugly", "youre ugly", "you are stupid", "you are all stupid", "ur stupid", "youre stupid", "stupid idiots", "you idiot", "you are idiots", "you are an idiot", "youre an idiot", "you are dumb", "youre dumb", "you are a loser", "you are worthless", "you are fat",
].map((p) => ` ${p.split(" ").map(bare).join(" ")} `);

const PHONE = /(?:\+?256|0)[\s-]?7\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi;
// An exclamation mark inside a word may stand for an i, but one at the end is only an exclamation mark.
const WORD = /[\p{L}\p{N}@$!+]*[\p{L}\p{N}@$+]/gu;

/** The text as others may see it, or null when it can't be sent. */
export function clean(input: string, student: boolean): string | null {
  const stream = ` ${[...input.replace(/['’`]/g, "").matchAll(WORD)].map((m) => bare(m[0])).filter(Boolean).join(" ")} `;
  if (PHRASES.some((p) => stream.includes(p))) return null;
  // Letters written apart, like "f u c k".
  const apart = (input.match(/(?:\b\p{L}\b[\s.*_-]*){3,}/gu) ?? []).map(bare);
  if (apart.some((w) => SWEARING.has(w) || NEVER.has(w))) return null;
  const words = input.match(WORD) ?? [];
  if (words.some((w) => NEVER.has(bare(w)))) return null;
  const starred = input.replace(WORD, (w) => (SWEARING.has(bare(w)) ? w[0] + "*".repeat(w.length - 1) : w));
  return student ? starred.replace(PHONE, "[number hidden]").replace(EMAIL, "[email hidden]") : starred;
}
