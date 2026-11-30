"use client";
/**
 * SkinPicker (founder, Nov 30, 2026): Settings › Preferences › Skins. One radio card per skin (DESIGN §8), each with its
 * name, one line on how it looks and a small swatch of its canvas, raised surface, text and accent. The swatch reads
 * fixed tokens (`--swatch-<skin>-*`), so both cards keep their own colors whichever skin is on. Controlled: `onChange`
 * gets the skin chosen and the parent saves it; the skin itself is a token set on the root (tokens.css), never here.
 */
import { useId, type CSSProperties } from "react";
import { SKINS, type Skin } from "@foundmill/shared/constants";
import { cn } from "../../lib/cn";
import { RadioCard, RadioGroup } from "./RadioGroup";

export const SKIN_META: Record<Skin, { label: string; description: string }> = {
  classic: { label: "Classic", description: "The original look: a dark canvas with lit panels." },
  pastel: { label: "Pastel", description: "Bright and soft: a light canvas, white panels and pastel accents." },
};

/** The group's visible name, and its accessible name. */
export const SKIN_PICKER_LABEL = "Skin";

function Swatch({ skin }: { skin: Skin }) {
  const v = (part: string): CSSProperties => ({ background: `var(--swatch-${skin}-${part})` });
  return (
    <span aria-hidden className="mt-2 flex h-control-md w-full overflow-hidden rounded-sm border border-line-strong" data-testid={`skin-swatch-${skin}`} style={v("canvas")}>
      <span className="m-1.5 flex flex-1 flex-col justify-center gap-1 rounded-xs px-2" style={v("surface")}>
        <span className="h-1 w-3/5 rounded-pill" style={v("text")} />
        <span className="h-1 w-2/5 rounded-pill" style={v("accent")} />
      </span>
    </span>
  );
}

export interface SkinPickerProps {
  value: Skin;
  onChange: (skin: Skin) => void;
  disabled?: boolean;
  className?: string;
}

export function SkinPicker({ value, onChange, disabled, className }: SkinPickerProps) {
  const legend = useId();
  return (
    <div className={cn("flex flex-col gap-2", className)} data-testid="skin-picker">
      <h3 id={legend} className="sr-only">
        {SKIN_PICKER_LABEL}
      </h3>
      <RadioGroup
        value={value}
        onValueChange={(next) => {
          if ((SKINS as readonly string[]).includes(next)) onChange(next as Skin);
        }}
        aria-labelledby={legend}
        disabled={disabled}
        className="grid-cols-2"
      >
        {SKINS.map((skin) => (
          <RadioCard
            key={skin}
            value={skin}
            label={SKIN_META[skin].label}
            description={
              <>
                {SKIN_META[skin].description}
                <Swatch skin={skin} />
              </>
            }
            data-testid={`skin-${skin}`}
          />
        ))}
      </RadioGroup>
    </div>
  );
}
