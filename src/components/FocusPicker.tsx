/* Practice: what a round is about. One choice for all questions, one domain or one scenario. It sits closed on
   the current focus, so the page stays short and the start button is within reach. */
import { useId, useState } from "react";
import type { Domain } from "../config";
import { Icon } from "./Icon";

export interface FocusOption {
  value: string; // the round focus: "all", a domain or a scenario
  code: string; // "All", "D1", "S2"
  name: string;
  domain?: Domain; // only for a domain: the colour says "belongs to this domain", the code says the rest
}

function Code({ option }: { option: FocusOption }) {
  return (
    <span className="focus-code" data-domain={option.domain}>
      {option.code}
    </span>
  );
}

function OptionList({
  label,
  options,
  focus,
  onSelect,
}: {
  label: string;
  options: FocusOption[];
  focus: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="focus-list" role="group" aria-label={label}>
      {options.map((option) => {
        const isSelected = option.value === focus;
        return (
          <button
            className="focus-option"
            type="button"
            key={option.value}
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
          >
            <span className="focus-option-head">
              <Code option={option} />
              {isSelected ? <Icon name="check" /> : null}
            </span>{" "}
            <span className="focus-option-name">{option.name}</span>
          </button>
        );
      })}
    </div>
  );
}

interface FocusPickerProps {
  all: FocusOption; // "All domains"
  domains: FocusOption[]; // empty when the catalog has one domain
  scenarios: FocusOption[]; // empty when the catalog has fewer than two scenarios
  focus: string;
  onSelect: (value: string) => void;
}

export function FocusPicker({ all, domains, scenarios, focus, onSelect }: FocusPickerProps) {
  const listId = useId();
  const current = [all, ...domains, ...scenarios].find((option) => option.value === focus) ?? all;
  const isScenarioFocus = scenarios.some((option) => option.value === focus);
  const [isOpen, setIsOpen] = useState(false);
  const [showsScenarios, setShowsScenarios] = useState(isScenarioFocus);

  function choose(value: string) {
    onSelect(value);
    setIsOpen(false);
  }

  return (
    <div className="focus-picker">
      <button
        className="focus-current"
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Code option={current} /> <span className="focus-option-name">{current.name}</span>{" "}
        <span className="focus-action">{isOpen ? "Close" : "Change"}</span>
      </button>
      {isOpen ? (
        <div id={listId}>
          <OptionList
            label="Domain filter"
            options={[all, ...domains]}
            focus={focus}
            onSelect={choose}
          />
          {scenarios.length > 0 ? (
            <>
              <button
                className="text-toggle"
                type="button"
                aria-expanded={showsScenarios}
                onClick={() => setShowsScenarios(!showsScenarios)}
              >
                By scenario
              </button>
              {showsScenarios ? (
                <OptionList
                  label="Scenario filter"
                  options={scenarios}
                  focus={focus}
                  onSelect={choose}
                />
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
