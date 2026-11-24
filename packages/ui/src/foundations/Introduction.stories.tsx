import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Foundations.module.css";
import {
  type CollectionName,
  getCollection,
  tokenData,
  toCssName,
} from "./tokens";

const LAYERS: readonly {
  readonly collection: CollectionName;
  readonly layer: string;
  readonly contents: string;
}[] = [
  {
    collection: "Primitives",
    layer: "1 Primitives",
    contents: "Colors, the numeric scale, font families and font weights",
  },
  {
    collection: "Alias",
    layer: "2 Alias",
    contents:
      "Color roles (primary, success, warning, error, information, neutral), border width and border radius",
  },
  {
    collection: "Semantic / Color",
    layer: "3 Usage",
    contents: "Text, icon, surface and border colors",
  },
  {
    collection: "Semantic / Typography",
    layer: "3 Usage",
    contents: "Font size, line height and paragraph spacing",
  },
];

const NAMING_EXAMPLES = [
  "text/body",
  "font weight/semi bold",
  "border radius/lg",
];

function IntroductionPage() {
  return (
    <article className={styles.page}>
      <header className={styles.section}>
        <h1 className={styles.title}>Design tokens</h1>
        <p className={styles.text}>
          Design tokens are the named values of the KitaConnect design system:
          colors, type sizes, spacing, border widths and border radii. They are
          designed in Figma, exported to{" "}
          <code>packages/tokens/src/tokens.json</code> and generated into CSS
          custom properties in <code>packages/tokens/dist/tokens.css</code>.
          Components use these variables instead of raw values.
        </p>
        <p className={styles.text}>
          Last export from Figma: {tokenData.exportedOn}.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="layers">
        <h2 id="layers" className={styles.heading}>
          Three layers
        </h2>
        <p className={styles.text}>
          The tokens are organized in three layers and four Figma collections. A
          layer may only refer to the layer directly below it.
        </p>
        <div
          className={styles.tableWrap}
          role="region"
          aria-label="Token layers table"
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Layer</th>
                <th scope="col">Collection</th>
                <th scope="col">Contents</th>
                <th scope="col">Modes</th>
                <th scope="col">Tokens</th>
              </tr>
            </thead>
            <tbody>
              {LAYERS.map(({ collection, layer, contents }) => {
                const data = getCollection(collection);
                return (
                  <tr key={collection}>
                    <td>{layer}</td>
                    <th scope="row">{collection}</th>
                    <td>{contents}</td>
                    <td>
                      {data.modes.length > 1
                        ? data.modes.join(", ")
                        : "One mode"}
                    </td>
                    <td>{data.tokens.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="usage">
        <h2 id="usage" className={styles.heading}>
          Which tokens components use
        </h2>
        <ul className={styles.list}>
          <li>
            Colors come from Semantic / Color. Font sizes, line heights and
            paragraph spacing come from Semantic / Typography.
          </li>
          <li>
            Components do not use Primitives or Alias directly. Until semantic
            tokens exist, there are three temporary exceptions:
            <ul className={styles.list}>
              <li>
                Spacing uses the Primitives scale (<code>--kc-scale-*</code>).
              </li>
              <li>
                Border width and border radius come from Alias (
                <code>--kc-border-width-*</code>,{" "}
                <code>--kc-border-radius-*</code>).
              </li>
              <li>
                Font family and font weight come from Primitives (
                <code>--kc-font-family-*</code>, <code>--kc-font-weight-*</code>
                ).
              </li>
            </ul>
          </li>
          <li>
            CSS and TSX never contain raw color, font, spacing, radius or shadow
            values.
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="naming">
        <h2 id="naming" className={styles.heading}>
          Naming
        </h2>
        <p className={styles.text}>
          Each CSS variable is <code>--kc-</code> followed by the Figma name in
          lowercase. Slashes and spaces become hyphens.
        </p>
        <ul className={styles.list}>
          {NAMING_EXAMPLES.map((name) => (
            <li key={name}>
              <code>{name}</code> becomes <code>{toCssName(name)}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="modes">
        <h2 id="modes" className={styles.heading}>
          Modes and units
        </h2>
        <ul className={styles.list}>
          <li>
            Light colors are set on <code>:root</code>. Dark colors are set
            under <code>[data-theme="dark"]</code>, but dark mode is not
            switched on yet.
          </li>
          <li>
            Typography is mobile first: the Mobile values apply by default, and
            the Desktop values from a viewport width of 768px.
          </li>
          <li>
            Font size, line height and paragraph spacing are in rem (1rem =
            16px). The scale, border width and border radius are in px.
          </li>
          <li>
            The Figma variable "Device Size" only documents the design widths.
            It is not a CSS variable.
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="font">
        <h2 id="font" className={styles.heading}>
          Font
        </h2>
        <p className={styles.text}>
          The typeface is Inter (variable, weights 100 to 900, SIL Open Font
          License 1.1), stored in <code>packages/tokens/fonts</code>. It is
          loaded in one place, <code>@kitaconnect/tokens/fonts.css</code>.
          Storybook imports it in <code>.storybook/preview.ts</code>, and the
          app will import the same file.
        </p>
      </section>

      <section className={styles.section} aria-labelledby="update">
        <h2 id="update" className={styles.heading}>
          Updating the tokens
        </h2>
        <ol className={styles.list}>
          <li>
            Export the variables from the Figma library as described in{" "}
            <code>docs/decisions/0002-design-tokens.md</code>.
          </li>
          <li>
            Replace <code>packages/tokens/src/tokens.json</code> with the new
            export. Never edit it by hand.
          </li>
          <li>
            Run <code>pnpm tokens:build</code>. It validates the export and
            regenerates <code>packages/tokens/dist/tokens.css</code>, which is
            also never edited by hand.
          </li>
          <li>
            Commit both files together. CI runs <code>pnpm tokens:check</code>{" "}
            and fails if the CSS is out of date.
          </li>
        </ol>
      </section>
    </article>
  );
}

const meta = {
  title: "Foundations/Introduction",
  component: IntroductionPage,
  parameters: { layout: "padded" },
} satisfies Meta<typeof IntroductionPage>;

export default meta;

export const Introduction: StoryObj<typeof meta> = {};
