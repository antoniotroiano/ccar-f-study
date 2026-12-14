/* The question dialog that replaces window.confirm. The safe choice (cancel) has the focus first.
   Escape and a tap beside the dialog cancel. Tab stays inside. Safe areas: the CSS pads the backdrop with the insets.
   The focus goes back to the control that asked. */
import { useEffect, useId, useRef, type KeyboardEvent } from "react";

export interface ConfirmOptions {
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface ConfirmRequest extends ConfirmOptions {
  question: string;
  resolve: (answer: boolean) => void;
}

const DEFAULT_CONFIRM_LABEL = "Continue";
const DEFAULT_CANCEL_LABEL = "Cancel";

interface ConfirmDialogProps {
  request: ConfirmRequest;
}

export function ConfirmDialog({ request }: ConfirmDialogProps) {
  const { question, resolve } = request;
  const dialog = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const textId = useId();

  useEffect(() => {
    const asker = document.activeElement;
    cancelButton.current?.focus();
    return () => {
      if (asker instanceof HTMLElement && asker.isConnected) asker.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      resolve(false);
      return;
    }
    if (event.key !== "Tab" || !dialog.current) return;
    const buttons = Array.from(dialog.current.querySelectorAll<HTMLElement>("button"));
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <div className="dialog-backdrop" onClick={() => resolve(false)}>
      <div
        ref={dialog}
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-describedby={textId}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <p id={textId} className="dialog-text">
          {question}
        </p>
        <div className="dialog-actions">
          <button
            ref={cancelButton}
            className="button secondary"
            type="button"
            onClick={() => resolve(false)}
          >
            {request.cancelLabel ?? DEFAULT_CANCEL_LABEL}
          </button>
          <button className="button" type="button" onClick={() => resolve(true)}>
            {request.confirmLabel ?? DEFAULT_CONFIRM_LABEL}
          </button>
        </div>
      </div>
    </div>
  );
}
