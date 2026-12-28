import * as Radix from "@radix-ui/react-popover";
import type { ComponentProps } from "react";

export const Popover = Radix.Root;
export const PopoverAnchor = Radix.Anchor;

export function PopoverPanel(props: ComponentProps<typeof Radix.Content>) {
  return (
    <Radix.Portal>
      <Radix.Content
        data-ui="popover"
        collisionPadding={12}
        sideOffset={10}
        {...props}
      />
    </Radix.Portal>
  );
}
