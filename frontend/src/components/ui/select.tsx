"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

function Select({
  children,
  ...props
}: React.ComponentProps<typeof BaseSelect.Root>) {
  return <BaseSelect.Root {...props}>{children}</BaseSelect.Root>;
}

function SelectTrigger({
  className,
  children,
  ...props
}: BaseSelect.Trigger.Props) {
  return (
    <BaseSelect.Trigger
      className={cn(
        "flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm",
        "placeholder:text-muted-foreground",
        "focus:outline-none focus:ring-1 focus:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown className="h-4 w-4 opacity-50" />
    </BaseSelect.Trigger>
  );
}

function SelectValue({
  className,
  children,
  ...props
}: BaseSelect.Value.Props) {
  return (
    <BaseSelect.Value
      className={cn("text-sm", className)}
      {...props}
    >
      {children}
    </BaseSelect.Value>
  );
}

function SelectPopover({
  className,
  children,
  ...props
}: BaseSelect.Popup.Props) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Popup
        className={cn(
          "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
          className
        )}
        {...props}
      >
        {children}
      </BaseSelect.Popup>
    </BaseSelect.Portal>
  );
}

function SelectItem({
  className,
  children,
  ...props
}: BaseSelect.Item.Props) {
  return (
    <BaseSelect.Item
      className={cn(
        "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none",
        "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </BaseSelect.Item>
  );
}

function SelectGroup({ children, ...props }: BaseSelect.Group.Props) {
  return <BaseSelect.Group {...props}>{children}</BaseSelect.Group>;
}

function SelectLabel({ className, ...props }: BaseSelect.GroupLabel.Props) {
  return (
    <BaseSelect.GroupLabel
      className={cn("px-2 py-1.5 text-sm font-semibold", className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectPopover,
  SelectItem,
  SelectGroup,
  SelectLabel,
};
