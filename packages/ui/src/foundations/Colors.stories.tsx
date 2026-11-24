import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Foundations.module.css";
import {
  type CollectionName,
  type Token,
  getCollection,
  groupTokens,
  referenceOf,
  resolveColor,
} from "./tokens";

const SEMANTIC_ORDER = ["text", "icon", "surface", "border"];
const ALIAS_ORDER = [
  "primary",
  "success",
  "warning",
  "error",
  "information",
  "neutral",
];

function colorsOf(collection: CollectionName): readonly Token[] {
  return getCollection(collection).tokens.filter((t) => t.type === "COLOR");
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Swatch({ token }: { token: Token }) {
  return (
    <span
      className={styles.swatch}
      style={{ background: `var(${token.cssName})` }}
      aria-hidden="true"
    />
  );
}

/** The referenced token (if any), then the final hex value. */
function ColorValue({ token, mode }: { token: Token; mode?: string }) {
  const reference = referenceOf(token, mode);
  return (
    <>
      {reference !== undefined && (
        <>
          <code>{reference.cssName}</code>,{" "}
        </>
      )}
      {resolveColor(token, mode)}
    </>
  );
}

function SemanticRow({ token }: { token: Token }) {
  return (
    <li className={styles.colorRow}>
      <Swatch token={token} />
      <div className={styles.colorInfo}>
        <p className={styles.tokenName}>{token.name}</p>
        <code>{token.cssName}</code>
        <dl className={styles.values}>
          <dt>Light</dt>
          <dd>
            <ColorValue token={token} mode="Light" />
          </dd>
          <dt>Dark</dt>
          <dd>
            <ColorValue token={token} mode="Dark" />
          </dd>
        </dl>
      </div>
    </li>
  );
}

function PaletteTile({ token }: { token: Token }) {
  return (
    <li className={styles.paletteTile}>
      <Swatch token={token} />
      <p className={styles.tokenName}>{token.name}</p>
      <code>{token.cssName}</code>
      <dl className={styles.values}>
        <dt>Value</dt>
        <dd>
          <ColorValue token={token} />
        </dd>
      </dl>
    </li>
  );
}

function ColorSection({
  id,
  heading,
  description,
  tokens,
  order,
  layout,
}: {
  id: string;
  heading: string;
  description: string;
  tokens: readonly Token[];
  order?: readonly string[];
  layout: "rows" | "palette";
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.heading}>
        {heading} ({tokens.length})
      </h2>
      <p className={styles.text}>{description}</p>
      {groupTokens(tokens, order).map((group) => (
        <div key={group.name} className={styles.group}>
          <h3 className={styles.subheading}>
            {capitalize(group.name)} ({group.tokens.length})
          </h3>
          <ul className={layout === "rows" ? styles.colorList : styles.palette}>
            {group.tokens.map((token) =>
              layout === "rows" ? (
                <SemanticRow key={token.cssName} token={token} />
              ) : (
                <PaletteTile key={token.cssName} token={token} />
              ),
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}

function ColorsPage() {
  return (
    <article className={styles.page}>
      <header className={styles.section}>
        <h1 className={styles.title}>Colors</h1>
        <p className={styles.text}>
          All color tokens, from the Usage layer down to the raw palette.
          Components use only the Semantic / Color tokens in the first section.
          The Alias and Primitive colors are listed to show where each value
          comes from.
        </p>
        <p className={styles.text}>
          Each swatch is painted with its CSS variable. The value next to it
          comes from <code>tokens.json</code>: first the token it refers to,
          then the final hex value.
        </p>
        <p className={styles.text}>
          Light values are active. Dark values are listed as text only, because
          dark mode is not switched on yet.
        </p>
      </header>

      <ColorSection
        id="semantic"
        heading="Semantic / Color"
        description="Usage layer. Each token refers to an Alias color and has a Light and a Dark value."
        tokens={colorsOf("Semantic / Color")}
        order={SEMANTIC_ORDER}
        layout="rows"
      />
      <ColorSection
        id="alias"
        heading="Alias colors"
        description="Color roles. Each refers to a Primitive color and has one value for all modes. Components do not use them directly. Border width and border radius are also Alias tokens; they are shown on the Spacing & Borders page."
        tokens={colorsOf("Alias")}
        order={ALIAS_ORDER}
        layout="palette"
      />
      <ColorSection
        id="primitives"
        heading="Primitive colors"
        description="The raw palette with fixed hex values. Components do not use them directly."
        tokens={colorsOf("Primitives")}
        layout="palette"
      />
    </article>
  );
}

const meta = {
  title: "Foundations/Colors",
  component: ColorsPage,
  parameters: { layout: "padded" },
} satisfies Meta<typeof ColorsPage>;

export default meta;

export const Colors: StoryObj<typeof meta> = {};
