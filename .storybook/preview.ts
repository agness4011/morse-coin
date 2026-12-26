import type { Preview } from "@storybook/nextjs-vite";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "../src/app/globals.css";

const preview: Preview = {
  tags: ["autodocs"],
  parameters: {
    nextjs: { appDirectory: true },
    chromatic: { viewports: [390, 1280] },
    controls: { expanded: true },
  },
};

export default preview;
