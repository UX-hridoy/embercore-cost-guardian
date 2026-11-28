"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/** One option of a select or of a choice. */
type SettingOption = {
  /** What is reported when this option is chosen: "ask-first". */
  value: string;
  /** The words shown: "Ask first". */
  label: string;
  /** This option cannot be chosen. Say why in the row's description. */
  disabled?: boolean;
};

type SettingRowBaseProps = {
  /** The name of the setting: "Warn me". It becomes the control's label. */
  title: string;
  /** The help line under the title: "Guardian sends an alert." Read with the control. */
  description?: string;
  /** Extra classes for the row itself. */
  className?: string;
};

type SettingRowControlProps =
  | {
      /** No control: a title and a description only. */
      control?: "none";
    }
  | {
      /** An on/off switch that takes effect at once. */
      control: "switch";
      /** Whether it is on. */
      checked: boolean;
      /** Called with the new state when the person switches it. */
      onCheckedChange: (checked: boolean) => void;
      /** Cannot be changed. */
      disabled?: boolean;
    }
  | {
      /** A list of options that opens under a button, 180px wide. */
      control: "select";
      /** The chosen option's `value`. */
      value: string;
      /** Called with the new `value` when the person chooses. */
      onValueChange: (value: string) => void;
      /** The options, in the order shown. */
      options: readonly SettingOption[];
      /** Shown until something is chosen. */
      placeholder?: string;
      /** What is wrong, in words: shown in red under the control. */
      error?: string;
      /** Cannot be opened. */
      disabled?: boolean;
    }
  | {
      /** A single-line text field, 180px wide. */
      control: "input";
      /** The text in the field, exactly as typed: "80%". */
      value: string;
      /** Called with the new text on every keystroke. */
      onValueChange: (value: string) => void;
      /** Shown while the field is empty. */
      placeholder?: string;
      /**
       * What is wrong, in words: "Must be below 95%." Shown in red under
       * the field, which also gets a red outline. The row grows to fit.
       */
      error?: string;
      /** Cannot be typed in. */
      disabled?: boolean;
      /**
       * Anything else the field needs: `name`, `inputMode`, `autoComplete`,
       * `onBlur`. The row sets the id and the accessibility attributes
       * itself, so those cannot be passed here.
       */
      inputProps?: Omit<
        ComponentProps<"input">,
        | "id"
        | "value"
        | "onChange"
        | "placeholder"
        | "disabled"
        | "aria-invalid"
        | "aria-describedby"
        | "aria-labelledby"
        | "aria-label"
      >;
    }
  | {
      /** Two or three options side by side, one of which is always chosen. */
      control: "choice";
      /** The chosen option's `value`. */
      value: string;
      /** Called with the new `value` when the person chooses another option. */
      onValueChange: (value: string) => void;
      /** The options, left to right. An option can be `disabled`. */
      options: readonly SettingOption[];
      /** The whole choice cannot be changed. */
      disabled?: boolean;
    }
  | {
      /** One quiet button that acts on this row: "Remove". */
      control: "button";
      /** The words on the button: "Remove". */
      actionLabel: string;
      /** Called when the button is pressed. */
      onAction: () => void;
      /** Cannot be pressed. */
      disabled?: boolean;
    };

type SettingRowProps = SettingRowBaseProps & SettingRowControlProps;

/** The ids one row hands to its parts, so they can point at each other. */
type SettingRowIds = {
  title: string;
  control: string;
  error: string;
  /** The description's id, when the row has a description. */
  description: string | undefined;
};

/** Joins the ids that exist into one `aria-describedby` value, or nothing. */
function joinIds(...ids: (string | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(" ") || undefined;
}

/**
 * The 180px column that holds a select or an input, with its error message
 * 8px below. The message is 14/20 in `text-destructive`, as on screen 04.2.
 */
function SettingField({
  error,
  errorId,
  children,
}: {
  error: string | undefined;
  errorId: string;
  children: ReactNode;
}) {
  return (
    <div data-slot="setting-row-field" className="flex w-45 shrink-0 flex-col gap-2">
      {children}
      {error !== undefined ? (
        <p id={errorId} data-slot="setting-row-error" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Draws the kit control a row asks for, wired to the row's title, description and error. */
function SettingControl({ props, ids }: { props: SettingRowControlProps; ids: SettingRowIds }) {
  switch (props.control) {
    case "switch":
      return (
        <Switch
          id={ids.control}
          checked={props.checked}
          onCheckedChange={props.onCheckedChange}
          disabled={props.disabled}
          aria-describedby={ids.description}
        />
      );
    case "select": {
      const hasError = props.error !== undefined;
      return (
        <SettingField error={props.error} errorId={ids.error}>
          <Select value={props.value} onValueChange={props.onValueChange} disabled={props.disabled}>
            <SelectTrigger
              id={ids.control}
              aria-invalid={hasError || undefined}
              aria-describedby={joinIds(ids.description, hasError ? ids.error : undefined)}
              className="w-full"
            >
              <SelectValue placeholder={props.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {props.options.map((option) => (
                <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingField>
      );
    }
    case "input": {
      const { onValueChange } = props;
      const hasError = props.error !== undefined;
      return (
        <SettingField error={props.error} errorId={ids.error}>
          <Input
            {...props.inputProps}
            id={ids.control}
            value={props.value}
            onChange={(event) => onValueChange(event.target.value)}
            placeholder={props.placeholder}
            disabled={props.disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={joinIds(ids.description, hasError ? ids.error : undefined)}
          />
        </SettingField>
      );
    }
    case "choice": {
      const { onValueChange } = props;
      return (
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={props.value}
          /* Pressing the chosen option again would clear it; one must stay chosen. */
          onValueChange={(next) => {
            if (next) onValueChange(next);
          }}
          disabled={props.disabled}
          aria-labelledby={ids.title}
          aria-describedby={ids.description}
          className="shrink-0"
        >
          {props.options.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      );
    }
    case "button":
      return (
        <Button
          id={ids.control}
          type="button"
          variant="ghost"
          size="sm"
          onClick={props.onAction}
          disabled={props.disabled}
          /* Its own words, then the row's title: "Remove prod-inference". */
          aria-labelledby={`${ids.control} ${ids.title}`}
          aria-describedby={ids.description}
        >
          {props.actionLabel}
        </Button>
      );
    default:
      return null;
  }
}

/**
 * One setting on the Guardrails page: what it is on the left, its control
 * on the right, and a `border-subtle` line below. The last row of a group
 * has no line, worked out from its position.
 *
 * The row draws the control itself from the `control` prop, using the kit
 * components at the sizes Figma gives them. That is what keeps the wiring
 * impossible to forget:
 * - the title is the control's label. Clicking it focuses or switches a
 *   switch, select or input; a choice and a button are named by it.
 * - the description is read with the control (`aria-describedby`)
 * - an `error` shows under the control in red, marks the control invalid
 *   (`aria-invalid`) and is read with it too
 * - every id is generated here, so two rows never clash
 *
 * It holds no state and checks nothing: values and change handlers come
 * from the screen, and so does any error message.
 *
 * Height: 73px with a description (72px for the last row), 97px with an
 * error. Long titles and descriptions wrap.
 */
function SettingRow({ title, description, className, ...controlProps }: SettingRowProps) {
  const id = useId();
  const ids: SettingRowIds = {
    title: `${id}-title`,
    control: `${id}-control`,
    error: `${id}-error`,
    description: description === undefined ? undefined : `${id}-description`,
  };
  const control = controlProps.control ?? "none";

  /* A switch, select or input is a form field: a real `<label>` points at it. */
  const isFormField = control === "switch" || control === "select" || control === "input";

  return (
    <div
      data-slot="setting-row"
      data-control={control}
      className={cn(
        "border-border-subtle flex items-center gap-6 border-b py-4 last:border-b-0",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {isFormField ? (
          <Label id={ids.title} htmlFor={ids.control} className="leading-5">
            {title}
          </Label>
        ) : (
          <Label asChild className="leading-5">
            <span id={ids.title}>{title}</span>
          </Label>
        )}
        {description === undefined ? null : (
          <p
            id={ids.description}
            data-slot="setting-row-description"
            className="text-caption text-muted-foreground"
          >
            {description}
          </p>
        )}
      </div>
      <SettingControl props={controlProps} ids={ids} />
    </div>
  );
}

export { SettingRow };
export type { SettingOption, SettingRowProps };
