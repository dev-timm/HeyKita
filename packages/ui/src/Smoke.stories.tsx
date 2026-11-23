import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Smoke.module.css";

function Smoke() {
  return <p className={styles.text}>Storybook is running.</p>;
}

const meta = {
  title: "Setup/Smoke test",
  component: Smoke,
} satisfies Meta<typeof Smoke>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
