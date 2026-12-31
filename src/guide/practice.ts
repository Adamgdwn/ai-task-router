import { promptParts } from "../domain/prompting/promptParts";

export type PromptPart = keyof typeof promptParts;
export const parts = Object.keys(promptParts) as PromptPart[];

export const examplesByPart: Record<PromptPart, string> = {
  Role: "Help me as an editor who writes for beginners.",
  Background: "The timetable changed this morning.",
  Job: "Make a one-page handover.",
  Why: "The next shift needs to know what to do first.",
  Reader: "A volunteer on their first shift will read it.",
  Facts: "Use only the three dates I provide.",
  Limits: "Leave unknown dates blank and flag them for me.",
  Shape: "Use three bullets, starting with the action.",
};

type Slot = { part: PromptPart; start: number; end: number; empty: boolean };

// Recognise the lesson's labels only at the start of a line. Never infer that
// a free-form request needs every part, or that filled fields are correct.
export function promptSlots(text: string): Slot[] {
  const headings = Array.from(text.matchAll(/^([a-z]+)[ \t]*:[ \t]*/gim))
    .flatMap(match => {
      const part = parts.find(name => name.toLowerCase() === match[1].toLowerCase());
      return part ? [{ part, index: match.index, start: match.index + match[0].length }] : [];
    });
  return headings.map(({ part, start }, index) => {
    const value = text.slice(start, headings[index + 1]?.index ?? text.length).trimEnd();
    return { part, start, end: start + value.length, empty: /^(?:_+|\[\s*\]|\?+|tbd)?$/i.test(value) };
  });
}

export function firstBlank(text: string) {
  const slots = promptSlots(text);
  return slots.find(s => s.empty && s.part === "Job") ?? slots.find(s => s.empty);
}

// A learner chooses a part. Select existing words for editing or add an
// empty label. Never insert an example or truncate the learner's work.
export function prepareEdit(text: string, part: PromptPart, limit: number) {
  const slots = promptSlots(text);
  const existing = slots.find(s => s.part === part && s.empty) ?? slots.find(s => s.part === part);
  if (existing) return { text, start: existing.start, end: existing.end };
  const next = text + (text.trim() ? "\n\n" : "") + part.toUpperCase() + ": ";
  if (next.length >= limit) return undefined;
  return { text: next, start: next.length, end: next.length };
}
