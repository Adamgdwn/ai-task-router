import { useState } from "react";
import { promptParts } from "../domain/prompting/promptParts";
import { examplesByPart, parts, type PromptPart } from "./practice";

type Props = {
  focus?: PromptPart;
  onEdit: (part?: PromptPart) => void;
  hasText: boolean;
};

export function PromptPractice({ focus, onEdit, hasText }: Props) {
  const [selected, setSelected] = useState(focus);
  return <div className="guidePractice">
    <p>Which detail would change the answer most?</p>
    <div className="guideParts" role="group" aria-label="Choose a prompt part">
      {parts.map(part => <button type="button" key={part} aria-pressed={selected === part}
        onClick={() => setSelected(part)}>{part}</button>)}
    </div>
    {selected && <div className="guideExample" aria-live="polite">
      <strong>{promptParts[selected]}</strong>
      <p>For example, “{examplesByPart[selected]}”</p>
      <button type="button" onClick={() => onEdit(selected)}>Work on {selected}</button>
    </div>}
    {hasText && <button className="guideEdit" type="button" onClick={() => onEdit()}>Edit my prompt</button>}
    <p>Afterwards, check the answer against your facts.</p>
  </div>;
}
