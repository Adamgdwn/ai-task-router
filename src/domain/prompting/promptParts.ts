// Learner vocabulary in the order taught in the lessons. None are extra required fields.
export const promptParts = {
  Role: "What kind of helper do you need?",
  Background: "What’s happening?",
  Job: "What should it make?",
  Why: "What will you use it for?",
  Reader: "Who will read it?",
  Facts: "What can it use as evidence?",
  Limits: "What must it leave out or keep unchanged?",
  Shape: "What length, tone or format will work?",
};

export const promptPartsList = Object.keys(promptParts).join(", ");
