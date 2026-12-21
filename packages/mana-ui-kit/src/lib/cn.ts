export type ClassValue = string | number | null | undefined | false | readonly ClassValue[];

/** Minimal class-name joiner with no runtime dependencies. */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) classes.push(nested);
    } else {
      classes.push(String(input));
    }
  }
  return classes.join(" ");
}
