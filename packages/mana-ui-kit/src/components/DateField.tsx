import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Input, Label } from "./Input";
import { cn } from "../lib/cn";

export interface DateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  fieldClassName?: string;
}

/** Native calendar input with an associated label and accessible validation. */
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  { id, label, hint, error, required, fieldClassName, "aria-describedby": describedBy, "aria-invalid": invalid, ...props },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const messageId = (error || hint) ? controlId + "-message" : undefined;
  const description = [describedBy, messageId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", fieldClassName)}>
      <Label htmlFor={controlId}>
        {label}
        {required && <span aria-hidden="true" className="ml-0.5 text-[var(--destructive)]">*</span>}
      </Label>
      <Input
        {...props}
        ref={ref}
        id={controlId}
        type="date"
        required={required}
        aria-invalid={error ? true : invalid}
        aria-describedby={description}
      />
      {error ? (
        <p id={messageId} role="alert" className="text-xs font-medium text-[var(--destructive)]">{error}</p>
      ) : hint ? (
        <p id={messageId} className="text-xs text-[var(--muted-foreground)]">{hint}</p>
      ) : null}
    </div>
  );
});
