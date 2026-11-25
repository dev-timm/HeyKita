import type { Preview } from "@storybook/react-vite";
import "@kitaconnect/tokens/tokens.css";
import "@kitaconnect/tokens/fonts.css";

const preview: Preview = {
  parameters: {
    a11y: {
      // "todo": accessibility violations are shown in the a11y panel but do not
      // fail. Switch to "error" from the Button component onwards.
      test: "todo",
    },
    options: {
      // Sidebar order of the foundation pages.
      storySort: {
        order: [
          "Foundations",
          [
            "Introduction",
            "Colors",
            "Typography",
            "Spacing, Borders & Type Scale",
          ],
        ],
      },
    },
  },
};

export default preview;
