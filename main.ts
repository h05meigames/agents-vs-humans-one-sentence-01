// Agents vs Humans: One Sentence on Who Ships Better Apps — make.fun bounty
// u-bryanphan-agents-vs-humans-one-sentence-on-who-ebe18faa
//
// Writes one original sentence — taking a side on whether AI agents or
// humans will ship better everyday apps by the end of 2027, and why — to
// /output/entry.txt and prints it.
//
// The sentence is held as named parts (verdict, pivot, mechanism) instead
// of one flat string literal, so each part can be reasoned about on its own
// and the entry is validated BEFORE anything is written. Validation runs
// first and the file is only written once the sentence is known good, with
// a read-back assert afterwards confirming the write landed byte-identical.
//
// v1 (draft, superseded — written first, then rejected in this session):
// "Agents will ship better everyday apps by the end of 2027, because they
// can test a thousand variations overnight while a human team is still
// arguing about the roadmap in Monday's meeting."
// Two real defects: (1) it is 186 characters, so it FAILS the gate's
// 1–180 character limit outright; (2) it is the banned cliché in a
// costume — "a thousand variations overnight" is just "AI is fast" with
// bigger numbers, the Monday-meeting joke is a cheap shot at humans
// rather than a reason, and it never says what makes the app *better* —
// more variations do not mean a better app.
//
// v2 (this file): the thesis is about who owns the feedback loop, not
// throughput. The claim is that the winning app is the one that rewrites
// itself the afternoon a user complains — quality as responsiveness to
// real friction, decided the same day the friction is felt — and that
// this is a structural property of agents, not a speed contest. The
// roadmap line is the pivot: roadmaps are the human team's instrument,
// and the sentence argues that instrument stops being the deciding one.
//
// Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Gate from the bounty kit (RULES.txt): entry.txt must be UTF-8 text of
// 1 to 180 characters, not only whitespace.
const MIN_CHARS = 1;
const MAX_CHARS = 180;

interface SentenceParts {
  verdict: string;
  pivot: string;
  mechanism: string;
}

// Each part carries no leading or trailing space; the composer below is
// the only place spacing is added, so a part can never smuggle in a
// double space or a trailing space at the end of the sentence.
const PARTS: SentenceParts = {
  verdict: "By the end of 2027 agents will ship better everyday apps,",
  pivot: "because the winner won't be the best roadmap",
  mechanism:
    "but the app that rewrites itself the afternoon a user complains.",
};

function composeSentence(parts: SentenceParts): string {
  // Join the named parts with exactly one space each. Because no part
  // has edge whitespace, the result has no double spaces and no leading
  // or trailing whitespace by construction.
  return [parts.verdict, parts.pivot, parts.mechanism].join(" ");
}

function charCount(sentence: string): number {
  // Count real characters (code points), not UTF-16 code units: a
  // sentence with characters outside the BMP must be measured the way
  // the gate measures it, or an over-long sentence could slip through a
  // `.length` check that undercounts it.
  return [...sentence].length;
}

function validateSentence(sentence: string): void {
  // Every gate rule, checked before the sentence is allowed near the disk.
  if (sentence.includes("\n") || sentence.includes("\r")) {
    throw new Error("entry sentence must be a single line");
  }
  if (sentence.trim().length === 0) {
    throw new Error("entry sentence must not be only whitespace");
  }
  if (sentence !== sentence.trim()) {
    throw new Error(
      "entry sentence must not have leading or trailing whitespace",
    );
  }
  const count = charCount(sentence);
  if (count < MIN_CHARS || count > MAX_CHARS) {
    throw new Error(
      `entry sentence must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${count}`,
    );
  }
  // The entry is one sentence: it must end on sentence-ending
  // punctuation, so a trailing fragment or a second half-sentence
  // smuggled in after a comma can never pass as the entry.
  if (!/[.!?]$/.test(sentence)) {
    throw new Error("entry sentence must end with sentence-ending punctuation");
  }
  // Exactly one sentence: count the sentence-ending marks — a period,
  // exclamation or question mark — and require exactly one, at the end.
  // (An earlier draft of this check used a paired regex, which was harder
  // to read and easier to get wrong; counting the marks says directly
  // what the rule is.)
  const enders = (sentence.match(/[.!?]/g) ?? []).length;
  if (enders !== 1) {
    throw new Error("entry sentence must be a single sentence");
  }
}

function outputDir(): string {
  // The grader sandbox provides a writable /output. Locally, fall back to
  // ./output so `node main.ts` still works and exits 0.
  const explicit = process.env.OUTPUT_DIR;
  const preferred = explicit ?? "/output";
  try {
    mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch (err) {
    // An explicitly requested directory must not fail silently: writing
    // entry.txt somewhere else while still exiting 0 would leave the
    // caller looking in an empty directory. Only the built-in default
    // may fall back to ./output.
    if (explicit !== undefined) {
      throw new Error(
        `cannot create OUTPUT_DIR ${JSON.stringify(explicit)}: ${(err as Error).message}`,
      );
    }
    const local = join(process.cwd(), "output");
    mkdirSync(local, { recursive: true });
    return local;
  }
}

// Validate first: a bad sentence must fail here, before entry.txt is touched.
const sentence = composeSentence(PARTS);
validateSentence(sentence);

const dir = outputDir();
const target = join(dir, "entry.txt");
writeFileSync(target, sentence, "utf8");

// Read-back assert: the file on disk must be byte-identical to the
// sentence that passed validation, catching a silent or partial write.
const written = readFileSync(target, "utf8");
if (written !== sentence) {
  throw new Error("entry.txt does not match the validated sentence");
}
console.log(sentence);
console.log(`(${charCount(sentence)} characters)`);
