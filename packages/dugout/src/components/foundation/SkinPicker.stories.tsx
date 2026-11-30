import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Skin } from "@foundmill/shared/constants";
import { Panel } from "../shell/Panel";
import { Button } from "./Button";
import { Chip, ProvenanceChip } from "./Chip";
import { SkinPicker } from "./SkinPicker";

const meta = {
  title: "Foundation/SkinPicker",
  component: SkinPicker,
  parameters: {
    docs: {
      description: {
        component:
          "Settings › Preferences › Skins: one radio card per skin, each with a swatch of its own canvas, surface, text and accent. A skin changes tokens only (tokens.css); use the toolbar's Skin switch to see any story in Classic or Pastel.",
      },
    },
  },
  args: { value: "classic", onChange: () => undefined },
} satisfies Meta<typeof SkinPicker>;
export default meta;
type Story = StoryObj<typeof meta>;

function Controlled({ start }: { start: Skin }) {
  const [skin, setSkin] = useState<Skin>(start);
  return (
    <Panel title="Skins" span={8}>
      <SkinPicker value={skin} onChange={setSkin} />
    </Panel>
  );
}

/** A few of the controls that carry meaning (status, Estimate, the primary action), to check a skin at a glance. */
function Sampler() {
  return (
    <Panel title="Sampler" span={8}>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary">Approve</Button>
        <Button>Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Chip tone="good">Live</Chip>
        <Chip tone="warn">Waiting</Chip>
        <Chip tone="bad">Blocked</Chip>
        <Chip tone="info">Draft</Chip>
        <ProvenanceChip kind="estimate">$1,200</ProvenanceChip>
        <a href="#sampler" className="text-link">
          A link
        </a>
      </div>
    </Panel>
  );
}

export const Classic: Story = { render: () => <Controlled start="classic" />, globals: { skin: "classic" } };
export const Pastel: Story = { render: () => <Controlled start="pastel" />, globals: { skin: "pastel" } };
export const ClassicSampler: Story = { render: () => <Sampler />, globals: { skin: "classic" } };
export const PastelSampler: Story = { render: () => <Sampler />, globals: { skin: "pastel" } };
