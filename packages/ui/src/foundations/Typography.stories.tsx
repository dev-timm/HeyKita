import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Foundations.module.css";
import { TEXT_STYLES, type TextStyle } from "./textStyles";
import {
  type Token,
  findToken,
  getCollection,
  groupOf,
  resolveNumber,
  resolveValue,
} from "./tokens";

/** Same as the build script: 1rem = 16px. */
const PX_PER_REM = 16;
const SAMPLE = "Find the right Kita for your family. ÄÖÜ äöü ß 0123456789";
const SHORT_SAMPLE = "Aa Bb Cc ÄÖÜ äöü ß 0123456789";
/** Lightest to heaviest. Every Primitives font weight must be listed here. */
const WEIGHT_ORDER = ["regular", "medium", "semi bold", "bold", "black"];

type Mode = "Mobile" | "Desktop";

function typography(name: string): Token {
  return findToken({ collection: "Semantic / Typography", name });
}

function primitive(name: string): Token {
  return findToken({ collection: "Primitives", name });
}

function cssVar(token: Token): string {
  return `var(${token.cssName})`;
}

function formatSize(token: Token, mode: Mode): string {
  const px = resolveNumber(token, mode);
  return `${px}px (${px / PX_PER_REM}rem)`;
}

/** "28/32px": font size / line height in one mode. */
function sizePair(size: string, mode: Mode): string {
  const fontSize = resolveNumber(typography(`${size}/font size`), mode);
  const lineHeight = resolveNumber(typography(`${size}/line height`), mode);
  return `${fontSize}/${lineHeight}px`;
}

function sizeSummary(size: string): string {
  const mobile = sizePair(size, "Mobile");
  const desktop = sizePair(size, "Desktop");
  return mobile === desktop
    ? `${mobile} (Mobile and Desktop)`
    : `Mobile ${mobile}, Desktop ${desktop}`;
}

function TextStyleItem({ textStyle }: { textStyle: TextStyle }) {
  const family = primitive(textStyle.family);
  const weight = primitive(textStyle.weight);
  const fontSize = typography(`${textStyle.size}/font size`);
  const lineHeight = typography(`${textStyle.size}/line height`);
  const sampleStyle: CSSProperties = {
    fontFamily: cssVar(family),
    fontWeight: cssVar(weight),
    fontSize: cssVar(fontSize),
    lineHeight: cssVar(lineHeight),
    textDecorationLine: textStyle.underline ? "underline" : "none",
  };
  return (
    <li className={styles.styleItem}>
      <p className={styles.tokenName}>{textStyle.name}</p>
      <p className={styles.sample} style={sampleStyle}>
        {SAMPLE}
      </p>
      <dl className={styles.values}>
        <dt>Font</dt>
        <dd>
          {String(resolveValue(family))} {String(resolveValue(weight))}
          {textStyle.underline ? ", underlined" : ""}
        </dd>
        <dt>Size</dt>
        <dd>{sizeSummary(textStyle.size)}</dd>
        <dt>Tokens</dt>
        <dd className={styles.codeList}>
          {[family, weight, fontSize, lineHeight].map((token) => (
            <code key={token.cssName}>{token.cssName}</code>
          ))}
        </dd>
      </dl>
    </li>
  );
}

function PrimitiveItem({
  token,
  property,
}: {
  token: Token;
  property: "fontFamily" | "fontWeight";
}) {
  return (
    <li className={styles.styleItem}>
      <p className={styles.tokenName}>{token.name}</p>
      <p className={styles.sample} style={{ [property]: cssVar(token) }}>
        {SHORT_SAMPLE}
      </p>
      <dl className={styles.values}>
        <dt>Value</dt>
        <dd>{String(resolveValue(token))}</dd>
        <dt>CSS</dt>
        <dd>
          <code>{token.cssName}</code>
        </dd>
      </dl>
    </li>
  );
}

function TypographyPage() {
  const sizeTokens = getCollection("Semantic / Typography").tokens;
  const primitives = getCollection("Primitives").tokens;
  const families = primitives.filter((t) => groupOf(t.name) === "font family");
  const weightCount = primitives.filter(
    (t) => groupOf(t.name) === "font weight",
  ).length;
  if (weightCount !== WEIGHT_ORDER.length) {
    throw new Error(
      `Typography page: expected ${WEIGHT_ORDER.length} font weights, found ${weightCount}`,
    );
  }
  const weights = WEIGHT_ORDER.map((w) => primitive(`font weight/${w}`));
  const unusedWeights = weights.filter(
    (w) => !TEXT_STYLES.some((s) => s.weight === w.name),
  );
  const groups = [...new Set(sizeTokens.map((t) => groupOf(t.name)))];
  const differing = groups.filter((group) =>
    sizeTokens.some(
      (t) =>
        groupOf(t.name) === group &&
        resolveNumber(t, "Mobile") !== resolveNumber(t, "Desktop"),
    ),
  );

  return (
    <article className={styles.page}>
      <header className={styles.section}>
        <h1 className={styles.title}>Typography</h1>
        <p className={styles.text}>
          Font sizes, line heights and paragraph spacing come from Semantic /
          Typography, with a Mobile and a Desktop value each. Font families and
          font weights come from Primitives, a temporary exception until
          semantic typography tokens exist.
        </p>
        <p className={styles.text}>
          Mobile values apply by default, and Desktop values from a viewport
          width of 768px. Resize the window to see the samples change.{" "}
          {differing.length === 0
            ? "Mobile and Desktop values are the same for every group."
            : `Groups with different Mobile and Desktop values: ${differing.join(", ")}.`}
        </p>
      </header>

      <section className={styles.section} aria-labelledby="styles">
        <h2 id="styles" className={styles.heading}>
          Text styles ({TEXT_STYLES.length})
        </h2>
        <p className={styles.text}>
          The text styles of the Figma design system, rebuilt from tokens. Text
          styles are not part of the token export, so this list is maintained by
          hand in <code>textStyles.ts</code>. Every sample uses the CSS
          variables.
        </p>
        <p className={styles.text}>
          The Link styles add an underline, which is a CSS keyword; there is no
          token for it. Paragraph spacing is a token for every group, but it is
          not part of the text styles.
        </p>
        <ul className={styles.styleList}>
          {TEXT_STYLES.map((textStyle) => (
            <TextStyleItem key={textStyle.name} textStyle={textStyle} />
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="sizes">
        <h2 id="sizes" className={styles.heading}>
          Size tokens ({sizeTokens.length})
        </h2>
        <p className={styles.text}>
          Values in px, with the rem value used in CSS in brackets (1rem =
          16px).
        </p>
        <div
          className={styles.tableWrap}
          role="region"
          aria-label="Typography size tokens table"
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Token</th>
                <th scope="col">CSS variable</th>
                <th scope="col">Mobile</th>
                <th scope="col">Desktop</th>
              </tr>
            </thead>
            <tbody>
              {sizeTokens.map((token) => (
                <tr key={token.cssName}>
                  <th scope="row">{token.name}</th>
                  <td>
                    <code>{token.cssName}</code>
                  </td>
                  <td>{formatSize(token, "Mobile")}</td>
                  <td>{formatSize(token, "Desktop")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="families">
        <h2 id="families" className={styles.heading}>
          Font families ({families.length})
        </h2>
        <ul className={styles.styleList}>
          {families.map((token) => (
            <PrimitiveItem
              key={token.cssName}
              token={token}
              property="fontFamily"
            />
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="weights">
        <h2 id="weights" className={styles.heading}>
          Font weights ({weights.length})
        </h2>
        <p className={styles.text}>
          From lightest to heaviest.{" "}
          {unusedWeights.length === 0
            ? "Every weight is used by a text style."
            : `Not used by any text style: ${unusedWeights.map((w) => String(resolveValue(w))).join(", ")}.`}
        </p>
        <ul className={styles.styleList}>
          {weights.map((token) => (
            <PrimitiveItem
              key={token.cssName}
              token={token}
              property="fontWeight"
            />
          ))}
        </ul>
      </section>
    </article>
  );
}

const meta = {
  title: "Foundations/Typography",
  component: TypographyPage,
  parameters: { layout: "padded" },
} satisfies Meta<typeof TypographyPage>;

export default meta;

export const Typography: StoryObj<typeof meta> = {};
