import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { BetterModelsPrompt } from "./BetterModelsPrompt";
import { ModelPicker } from "./ModelPicker";
import type { ModelOption } from "./types";

const meta = { title: "Agents/BetterModelsPrompt", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj;

const money = (amountMinor: number) => ({ amountMinor, currency: "USD" });
const OPTIONS: ModelOption[] = [
  { key: "opus", label: "Opus", description: "Deepest judgment; the default for the agent that plans the work.", skillDelta: null, wageDelta: money(900) },
  { key: "sonnet", label: "Sonnet", description: "Fast and capable; the default for workers.", skillDelta: null, wageDelta: money(300) },
  { key: "haiku", label: "Haiku 5.5", description: "Low cost; utility work.", skillDelta: null, wageDelta: money(-100) },
];

function Demo({ options, value, inUse, prompt }: { options: ModelOption[]; value: ModelOption["key"]; inUse: ModelOption["key"]; prompt?: boolean }) {
  const [open, setOpen] = useState(prompt ?? false);
  return (
    <div className="w-[640px]">
      <ModelPicker options={options} value={value} inUse={inUse} onChange={(m) => options.find((o) => o.key === m)?.gated && setOpen(true)} />
      <BetterModelsPrompt planLabel="Try" open={open} onOpenChange={setOpen} onSeePlans={() => setOpen(false)} onConnectKey={() => setOpen(false)} />
    </div>
  );
}

/** Try plan, Haiku 5.5 in use: Opus and Sonnet are grayed but selectable; choosing one opens the prompt. */
export const InUseHaiku: Story = { render: () => <Demo options={OPTIONS.map((o) => (o.key === "opus" || o.key === "sonnet" ? { ...o, gated: true as const } : o))} value="haiku" inUse="haiku" /> };

/** The prompt itself: two ways to Claude, and "Not now". */
export const Gated: Story = { render: () => <Demo options={OPTIONS.map((o) => (o.key === "opus" || o.key === "sonnet" ? { ...o, gated: true as const } : o))} value="haiku" inUse="haiku" prompt /> };

/** A stored Opus is kept for after an upgrade, and the team runs on Haiku 5.5 meanwhile. */
export const StoredChoiceKept: Story = { render: () => <Demo options={OPTIONS.map((o) => (o.key === "opus" || o.key === "sonnet" ? { ...o, gated: true as const } : o))} value="opus" inUse="haiku" /> };

/** Own Anthropic key connected: nothing is gated. */
export const OwnKeyConnected: Story = { render: () => <Demo options={OPTIONS} value="sonnet" inUse="sonnet" /> };
