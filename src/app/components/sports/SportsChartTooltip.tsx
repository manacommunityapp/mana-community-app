import type { ReactNode } from "react";

export interface SportsTooltipEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
  fill?: string;
  payload?: unknown;
}

type TooltipFormatterResult = ReactNode | [ReactNode, ReactNode];

interface SportsChartTooltipProps {
  active?: boolean;
  payload?: readonly SportsTooltipEntry[];
  label?: string | number;
  labelFormatter?: (label: unknown, payload?: readonly SportsTooltipEntry[]) => ReactNode;
  formatter?: (
    value: unknown,
    name: string,
    item: SportsTooltipEntry,
    index: number,
  ) => TooltipFormatterResult;
}

const formatDefaultValue = (value: unknown): string => {
  if (value == null) return "—";
  if (typeof value === "number") return value.toLocaleString("en-IN");
  return String(value);
};

function renderValue(value: ReactNode): ReactNode {
  if (typeof value !== "string") return value;
  if (!value.includes("%")) return value;
  return value.split(/(\d+(?:\.\d+)?%)/g).map((part, index) =>
    /^\d+(?:\.\d+)?%$/.test(part) ? (
      <span key={index} style={{ fontWeight: 900, color: "#ffffff" }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * Shared dark tooltip for every Sports Analytics chart.
 * Renders explicit high-contrast colors so the popup stays readable in both
 * light and dark themes (Recharts' default item/label styling can inherit dark
 * text or themes that make values unreadable on the dark popup background).
 */
export function SportsChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  formatter,
}: SportsChartTooltipProps) {
  if (!active || !payload?.length) return null;

  const formattedLabel = labelFormatter ? labelFormatter(label, payload) : label;
  const hasLabel = formattedLabel != null && formattedLabel !== "";

  return (
    <div
      style={{
        background: "#0b1020",
        border: "1px solid rgba(129, 140, 248, 0.5)",
        borderRadius: 14,
        color: "#ffffff",
        boxShadow: "0 16px 36px -10px rgba(0, 0, 0, 0.75)",
        padding: "12px 16px",
        minWidth: 150,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      {hasLabel && (
        <div style={{ color: "#ffffff", fontWeight: 800, fontSize: 14, marginBottom: 6 }}>
          {formattedLabel}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {payload.map((entry, index) => {
          const name = String(entry.name ?? "");
          const rawValue = entry.value;
          let displayName: ReactNode = name;
          let displayValue: ReactNode = formatDefaultValue(rawValue);

          if (formatter) {
            const result = formatter(rawValue, name, entry, index);
            if (Array.isArray(result)) {
              displayValue = result[0];
              displayName = result[1] ?? name;
            } else if (result != null) {
              displayValue = result;
            }
          }

          const swatchColor = entry.color || entry.fill || "#818cf8";

          return (
            <div
              key={`${name}-${index}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#f1f5f9",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: swatchColor,
                    flexShrink: 0,
                    boxShadow: `0 0 0 2px ${swatchColor}33`,
                  }}
                />
                {displayName}
              </span>
              <span
                style={{
                  color: "#ffffff",
                  fontSize: 15,
                  fontWeight: 800,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {renderValue(displayValue)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
