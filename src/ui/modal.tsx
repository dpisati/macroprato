import * as Dialog from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";

export function Modal({
  overlayClassName = "overlay",
  onEscapeKeyDown,
  ...props
}: ComponentProps<typeof Dialog.Content> & { overlayClassName?: string }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={overlayClassName} />
      <Dialog.Content
        data-ui="modal"
        aria-describedby={undefined}
        onEscapeKeyDown={(event) => {
          // A nested menu handles the first Escape, leaving its dialog open.
          if (
            document.querySelector(
              '.transfer-menu[data-state="open"], .multi-options[data-state="open"]',
            )
          ) {
            event.preventDefault();
            return;
          }
          onEscapeKeyDown?.(event);
        }}
        {...props}
      />
    </Dialog.Portal>
  );
}
