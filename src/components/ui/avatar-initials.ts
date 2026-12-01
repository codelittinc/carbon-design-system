/** Digits, punctuation, emoji, joiners and symbols. */
const NON_LETTER = /[^\p{L}\p{M}]/gu;
/** Combining marks left without a base, and modifier letters (ʻ ʼ ー). */
const LEADING_JUNK = /^[\p{M}\p{Lm}]+/u;
/** Every Unicode space, including tabs, newlines and NBSP. */
const WHITESPACE = /\s+/u;
const EMAIL_SPLIT = /[._-]+/;
/** An address in angle brackets ("Kaio <kaio@x.com>") or a note in parentheses. */
const ASIDES = /<[^>]*>|\([^)]*\)/gu;
/** A trailing suffix that is not the family name ("Jr.", "III", "3rd", "PhD"). */
const SUFFIX = /^(jr|sr|ii|iii|iv|phd|md|mba|cpa|rn|dds|esq)$/iu;
/** A leading title that is not the given name ("Dr.", "Mrs", "Prof"). */
const TITLE = /^(dr|dra|mr|mrs|ms|mx|miss|prof|rev|sir|dame|sr|sra|srta)$/iu;
/** A word as the suffix and title checks see it: letters and digits only. */
const key = (word: string) => word.replace(/[^\p{L}\p{N}]/gu, "");
/**
 * A base character and the marks after it, in whole code points. One fixed
 * rule, not `Intl.Segmenter`: ICU versions split some scripts (Indic
 * conjuncts) differently, and the server and the browser must agree or the
 * initials mismatch on hydration.
 */
const FIRST_CHARACTER = /^\P{M}\p{M}*/u;

/** Viramas (Devanagari, Bengali, Gurmukhi, …): a dead consonant is not an initial. */
const TRAILING_VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]+$/u;

function firstGrapheme(text: string): string {
  return (text.match(FIRST_CHARACTER)?.[0] ?? "").replace(TRAILING_VIRAMA, "");
}

/**
 * The first character of a word, uppercased without a locale, so every host
 * agrees ("ilker" is "I", never the Turkish "İ"). A letter whose uppercase is
 * two ("ß" is "SS") stays as it is, so a word never gives more than one.
 */
function initial(word: string): string {
  const letter = firstGrapheme(word);
  const upper = letter.toUpperCase().normalize("NFC");
  // Georgian has no capitals for initials: Mtavruli (U+1C90–1CBF) reads wrong
  // and many fonts lack it, so a Georgian letter stays as it is.
  if (/[\u1C90-\u1CBF]/u.test(upper)) return letter;
  return firstGrapheme(upper) === upper ? upper : letter;
}

function fromWords(words: string[]): string {
  // An address left in the name (no closing bracket, or none at all) is not a word of it.
  // A suffix goes only while two words stay ("Naomasa Ii" and "Rahim Md" keep
  // their surname); a title goes whenever a word follows it ("Dr. Smith" is "S").
  // A word that starts with a digit ("2", "3rd") is never part of the name.
  const kept = words.filter((word) => key(word).length > 0 && !/^\p{N}/u.test(key(word)) && !word.includes("@"));
  while (kept.length > 2 && SUFFIX.test(key(kept[kept.length - 1]))) kept.pop();
  while (kept.length > 1 && TITLE.test(key(kept[0]))) kept.shift();
  const letters = kept
    .map((word) => word.replace(NON_LETTER, "").replace(LEADING_JUNK, ""))
    .filter((word) => word.length > 0);
  if (letters.length === 0) return "";
  if (letters.length === 1) return initial(letters[0]);
  return initial(letters[0]) + initial(letters[letters.length - 1]);
}

function fromEmail(email: string): string {
  // "<kaio@x.com" (half an address) and "@kaio" (a handle) still give "K".
  const trimmed = email.replace(/^[<@]+/u, "");
  const at = trimmed.lastIndexOf("@");
  const local = (at === -1 ? trimmed : trimmed.slice(0, at)).split("+")[0];
  return fromWords(local.split(EMAIL_SPLIT));
}

/**
 * The letters `Avatar` shows for a person, or `""` when nothing gives a
 * letter. Exported so apps and tests get the same answer.
 *
 * A name gives the first letter of its first and last word ("Mary Ann Smith"
 * is "MS", "Cher" is "C"). Before that: anything in brackets goes ("Robert
 * (Bob) Smith" is "RS", "Kaio <kaio@x.com>" is "K"), so does everything after
 * the first comma ("Jane Doe, CAM" is "JD"), and so does a word that starts
 * with a digit. A leading title goes when a word follows it ("Dr. Smith" is
 * "S"); a trailing suffix goes when two words stay ("John Smith Jr." is "JS",
 * "Naomasa Ii" is "NI"). Pass names as "First Last". An email gives the same
 * from its local part, split on `.`, `_` and `-` and cut at `+`; its domain is
 * never read. Letters are uppercased without a locale.
 */
export function deriveAvatarInitials(name?: string | null, email?: string | null): string {
  const raw = (name ?? "").normalize("NFC");
  // Everything after the first comma is dropped: it is a credential or a
  // suffix ("Jane Doe, CAM", "John Smith, Jr."). A "Smith, John" name then
  // gives "S", the surname's letter, never a wrong pair: pass "First Last".
  const cleanName = raw.replace(ASIDES, " ").split(",")[0].trim();
  const bracketed = /<([^>]*@[^>]*)>/u.exec(raw)?.[1] ?? "";
  const cleanEmail = (email ?? "").normalize("NFC").trim();
  const looksLikeEmail = cleanName.includes("@") && !/\s/u.test(cleanName);
  const fromName = looksLikeEmail ? fromEmail(cleanName) : fromWords(cleanName.split(WHITESPACE));
  // A "Smith, John" name leaves one letter; the email can do better.
  const reversed = raw.includes(",") && fromName.length === 1 ? fromEmail(cleanEmail) : "";
  return (reversed.length > 1 ? reversed : fromName) || fromEmail(bracketed) || fromEmail(cleanEmail);
}
