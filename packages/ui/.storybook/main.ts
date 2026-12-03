import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y"],
  features: {
    // Hide Storybook's onboarding checklist and its menu link.
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
  core: {
    // No usage data is sent. The first "boot" event is stopped by
    // STORYBOOK_DISABLE_TELEMETRY in the package.json scripts.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
  typescript: {
    // The default, written out on purpose: it keeps the react-docgen-typescript
    // plugin (and its minimatch dependency) inactive.
    reactDocgen: "react-docgen",
  },
};

export default config;
