import type { Decorator, Preview } from "@storybook/react-vite";
import { createElement } from "react";
import { BuilderViewProvider } from "../src/components/guidance/BuilderView";
import { AXE_TAGS } from "./a11y-rules";
import "../src/fonts.css";
import "../src/dugout.css";

/**
 * Builder view (docs/DESIGN.md "Builder view"): the toolbar's "Builder view" toggle. Off by default (WP-10 T13), so a reviewer
 * sees what a founder sees; switch it on to see the engine. A story can pin it with `globals.builderView`.
 */
const withBuilderView: Decorator = (Story, context) => createElement(BuilderViewProvider, { on: context.globals.builderView !== "off" }, createElement(Story));

/**
 * Skins (tokens.css "Skins"): the toolbar's "Skin" switch stamps data-skin on the preview's root, as the app does, so any
 * story shows in Classic or Pastel. A story can pin it with `globals.skin`.
 */
const withSkin: Decorator = (Story, context) => {
  const root = document.documentElement;
  if (context.globals.skin === "pastel") root.setAttribute("data-skin", "pastel");
  else root.removeAttribute("data-skin");
  return createElement(Story);
};

const preview: Preview = {
  decorators: [withBuilderView, withSkin],
  globalTypes: {
    skin: {
      description: "Skin: the token set the signed-in product is drawn in (Settings › Preferences › Skins)",
      toolbar: {
        title: "Skin",
        icon: "paintbrush",
        items: [
          { value: "classic", title: "Classic" },
          { value: "pastel", title: "Pastel" },
        ],
        dynamicTitle: true,
      },
    },
    builderView: {
      description: "Builder view: show how the platform runs the team (round of work numbers, tokens, technical columns)",
      toolbar: {
        title: "Builder view",
        icon: "wrench",
        items: [
          { value: "on", title: "Builder view on" },
          { value: "off", title: "Builder view off" },
        ],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    layout: "padded",
    backgrounds: {
      options: {
        base: { name: "Base", value: "var(--bg-base)" },
        panel: { name: "Panel", value: "var(--bg-panel)" },
        ink: { name: "Ink", value: "var(--bg-ink)" },
      },
    },
    a11y: {
      // WCAG 2.2 AA (BUILD §5.4). Colour-contrast is checked by axe against the resolved tokens. CI runs the same rules
      // over every story (a11y/stories.spec.ts) and fails on a violation not in a11y/baseline.json.
      options: { runOnly: [...AXE_TAGS] },
      test: "error",
    },
    docs: { toc: true },
    controls: { expanded: true },
    options: {
      storySort: {
        order: ["Design system", ["Welcome", "Tokens"], "Foundation"],
      },
    },
  },
  initialGlobals: {
    backgrounds: { value: "base" },
    builderView: "off",
    skin: "classic",
  },
  tags: ["autodocs"],
};

export default preview;
