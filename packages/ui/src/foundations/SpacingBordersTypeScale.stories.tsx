import { Fragment } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  DocsPage,
  DocsSection,
  Dot,
  cardItemClass,
  joinClasses,
} from "./DocsLayout";
import styles from "./Foundations.module.css";
import { TEXT_STYLES } from "./textStyles";
import {
  type Token,
  findToken,
  getCollection,
  groupOf,
  groupTokens,
  referenceOf,
  resolveNumber,
  resolveValue,
} from "./tokens";

/** Same as the build script: 1rem = 16px. */
const PX_PER_REM = 16;

// Facts named in the hand-written Spacing Scale description. checkScale()
// stops the page if the data no longer matches them.
const SCALE_STEPS = 19;
const SCALE_MIN_PX = 0;
const SCALE_MAX_PX = 64;
const SCALE_BASE_PX = 4;
const FINE_STEPS_PX = [1, 2];

/** Font families in Figma order. Every Primitives font family must be listed. */
const FAMILY_ORDER = ["Headings", "Body"];
/** Lightest to heaviest. Every Primitives font weight must be listed. */
const WEIGHT_ORDER = ["regular", "medium", "semi bold", "bold", "black"];

/** D7: Desktop first. Both modes must exist in Semantic / Typography. */
const MODES = ["Desktop", "Mobile"] as const;
type Mode = (typeof MODES)[number];

/** The three properties of every type size, in column order. */
const SIZE_PROPERTIES = [
  { name: "font size", id: "size", short: "Size", full: "Font size" },
  { name: "line height", id: "line", short: "Line H", full: "Line height" },
  {
    name: "paragraph spacing",
    id: "space",
    short: "P. Space",
    full: "Paragraph spacing",
  },
] as const;
type SizeProperty = (typeof SIZE_PROPERTIES)[number];

interface TypeCell {
  readonly property: SizeProperty;
  readonly token: Token;
}

interface TypeRow {
  readonly group: string;
  readonly cells: readonly TypeCell[];
}

interface Chip {
  readonly key: string;
  readonly name: string;
  readonly value: string;
}

const aliasTokens = getCollection("Alias").tokens;

function fail(message: string): never {
  throw new Error(`Spacing, Borders & Type Scale page: ${message}`);
}

function primitive(name: string): Token {
  return findToken({ collection: "Primitives", name });
}

function cssVar(token: Token): string {
  return `var(${token.cssName})`;
}

/** "scale/1600" -> "1600". */
function leaf(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

function px(token: Token): string {
  return `${resolveNumber(token)}px`;
}

function rem(token: Token, mode: Mode): string {
  return `${resolveNumber(token, mode) / PX_PER_REM}rem`;
}

function byValue(a: Token, b: Token): number {
  return resolveNumber(a) - resolveNumber(b);
}

function tokensIn(tokens: readonly Token[], group: string): Token[] {
  return tokens.filter((t) => groupOf(t.name) === group).sort(byValue);
}

/** The Alias tokens that refer to this token directly. */
function referrers(token: Token): readonly Token[] {
  return aliasTokens.filter((alias) => referenceOf(alias) === token);
}

/** "19 spacing tokens from 0 to 64px in a 4px-based scale (with 1px and 2px options)". */
function checkScale(scale: readonly Token[]): void {
  const values = scale.map((t) => resolveNumber(t));
  const fine = values.filter((v) => v % SCALE_BASE_PX !== 0);
  if (
    scale.length !== SCALE_STEPS ||
    values[0] !== SCALE_MIN_PX ||
    values.at(-1) !== SCALE_MAX_PX ||
    fine.join(",") !== FINE_STEPS_PX.join(",")
  ) {
    fail("the scale no longer matches the Spacing Scale description");
  }
}

/** "These semantic tokens reference the spacing scale". */
function checkBorders(tokens: readonly Token[]): void {
  for (const token of tokens) {
    const target = referenceOf(token);
    if (
      target?.collection !== "Primitives" ||
      groupOf(target.name) !== "scale"
    ) {
      fail(`${token.name} does not refer to the spacing scale`);
    }
  }
}

/** Primitives of a group in a hand-written order; the counts must match. */
function inOrder(group: string, order: readonly string[]): readonly Token[] {
  const count = getCollection("Primitives").tokens.filter(
    (t) => groupOf(t.name) === group,
  ).length;
  if (count !== order.length) {
    fail(`expected ${order.length} tokens in ${group}, found ${count}`);
  }
  return order.map((name) => primitive(`${group}/${name}`));
}

/** One row per type size, in data order (h1–h6, paragraph lg–xsm). */
function typeRows(): readonly TypeRow[] {
  const collection = getCollection("Semantic / Typography");
  for (const mode of MODES) {
    if (!collection.modes.includes(mode)) fail(`mode ${mode} is missing`);
  }
  return groupTokens(collection.tokens).map((group) => {
    if (group.tokens.length !== SIZE_PROPERTIES.length) {
      fail(`${group.name} has ${group.tokens.length} tokens`);
    }
    const cells = SIZE_PROPERTIES.map((property) => {
      const token = group.tokens.find((t) => leaf(t.name) === property.name);
      if (token === undefined) fail(`${group.name} has no ${property.name}`);
      // The hint names this pattern: --kc-<size>-font-size and so on.
      const expected = `--kc-${group.name}-${property.name}`.replace(/ /g, "-");
      if (token.cssName !== expected) {
        fail(`${token.cssName} does not follow ${expected}`);
      }
      return { property, token };
    });
    return { group: group.name, cells };
  });
}

function chipsOf(
  tokens: readonly Token[],
  value: (token: Token) => string,
): readonly Chip[] {
  return tokens.map((token) => ({
    key: token.cssName,
    name: leaf(token.name),
    value: value(token),
  }));
}

function ScaleRow({ token }: { token: Token }) {
  const users = referrers(token);
  return (
    <li className={joinClasses(cardItemClass(), styles.scaleRow)}>
      <span className={styles.darkText}>{leaf(token.name)}</span>{" "}
      <span>{px(token)}</span>
      <span
        className={styles.scaleBar}
        style={{
          inlineSize: `calc(${cssVar(token)} * var(--docs-bar-factor))`,
        }}
        aria-hidden="true"
      />
      {users.length > 0 && (
        <p className={joinClasses(styles.itemText, styles.scaleUsers)}>
          Referred to by{" "}
          {users.map((user, i) => (
            <Fragment key={user.cssName}>
              {i > 0 && <Dot />}
              {user.name}
            </Fragment>
          ))}
        </p>
      )}
    </li>
  );
}

/** A sub-label (h3, so screen readers can jump to it) and its white chips. */
function ChipGroup({
  id,
  title,
  chips,
}: {
  id: string;
  title: string;
  chips: readonly Chip[];
}) {
  return (
    <div className={styles.chipGroup}>
      <h3 id={id} className={styles.groupLabel}>
        {title}
      </h3>
      <ul className={styles.chipList} role="list" aria-labelledby={id}>
        {chips.map((chip) => (
          <li key={chip.key} className={styles.chip}>
            {chip.name}
            <Dot />
            {chip.value}
          </li>
        ))}
      </ul>
    </div>
  );
}

function modeId(mode: Mode): string {
  return `type-${mode.toLowerCase()}`;
}

function columnId(mode: Mode, property: SizeProperty): string {
  return `${modeId(mode)}-${property.id}`;
}

/** The first cell of the Mobile group gets the visual gap. */
function groupStart(modeIndex: number, cellIndex: number): string | undefined {
  return modeIndex > 0 && cellIndex === 0 ? styles.groupStart : undefined;
}

function TypeTable({ rows }: { rows: readonly TypeRow[] }) {
  return (
    <div
      className={styles.tableWrap}
      role="region"
      aria-label="Responsive typography table"
      tabIndex={0}
    >
      <table className={joinClasses(styles.table, styles.typeTable)}>
        <colgroup>
          <col />
        </colgroup>
        {MODES.map((mode) => (
          <colgroup key={mode} span={SIZE_PROPERTIES.length} />
        ))}
        <thead>
          <tr>
            <th id="type-token" rowSpan={2} scope="col">
              Token
            </th>
            {MODES.map((mode, i) => (
              <th
                key={mode}
                id={modeId(mode)}
                colSpan={SIZE_PROPERTIES.length}
                scope="colgroup"
                className={groupStart(i, 0)}
              >
                {mode}
              </th>
            ))}
          </tr>
          <tr>
            {MODES.flatMap((mode, i) =>
              SIZE_PROPERTIES.map((property, j) => (
                <th
                  key={columnId(mode, property)}
                  id={columnId(mode, property)}
                  scope="col"
                  className={groupStart(i, j)}
                >
                  {/* Short text on screen; screen readers hear the full name. */}
                  <span aria-hidden="true">{property.short}</span>
                  <span className={styles.visuallyHidden}>{property.full}</span>
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rowId = `type-row-${row.group.replace(/ /g, "-")}`;
            return (
              <tr key={row.group}>
                <th id={rowId} scope="row">
                  {row.group}
                </th>
                {MODES.flatMap((mode, i) =>
                  row.cells.map(({ property, token }, j) => (
                    <td
                      key={columnId(mode, property)}
                      headers={`${rowId} ${modeId(mode)} ${columnId(mode, property)}`}
                      className={groupStart(i, j)}
                    >
                      {resolveNumber(token, mode)}
                    </td>
                  )),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SpacingBordersTypeScalePage() {
  const scale = tokensIn(getCollection("Primitives").tokens, "scale");
  checkScale(scale);
  const widths = tokensIn(aliasTokens, "border width");
  const radii = tokensIn(aliasTokens, "border radius");
  checkBorders([...widths, ...radii]);
  const round = findToken({ collection: "Alias", name: "border radius/round" });
  const roundPx = resolveNumber(round);

  const families = inOrder("font family", FAMILY_ORDER);
  const weights = inOrder("font weight", WEIGHT_ORDER);
  const unusedWeights = weights.filter(
    (w) => !TEXT_STYLES.some((s) => s.weight === w.name),
  );
  const weightNote =
    unusedWeights.length === 0
      ? "all weights used by text styles"
      : `${unusedWeights.map((w) => String(resolveValue(w))).join(", ")} not used by any text style`;
  const fontValue = (token: Token): string => String(resolveValue(token));

  const typeTokenCount = getCollection("Semantic / Typography").tokens.length;
  const rows = typeRows();
  const example = rows[0]?.cells[0];
  if (example === undefined) fail("no type sizes");

  return (
    <DocsPage
      title="Spacing, Borders & Type Scale"
      lead="Non-color tokens covering the spacing scale, border properties, font configuration, and responsive typography across Desktop and Mobile breakpoints."
    >
      <DocsSection
        id="spacing"
        title="Spacing Scale"
        cardLabel="Primitives / Scale"
        description={
          <p>
            19 spacing tokens from 0 to 64px in a 4px-based scale (with 1px and
            2px options for fine adjustments). Use these for padding, margins,
            gaps, and all spatial relationships.
          </p>
        }
        meta={
          <>
            {scale.length} steps · CSS:{" "}
            <span className={styles.noWrap}>--kc-scale-*</span>
          </>
        }
      >
        <ul
          className={joinClasses(styles.cardItems, styles.scaleList)}
          role="list"
        >
          {scale.map((token) => (
            <ScaleRow key={token.cssName} token={token} />
          ))}
        </ul>
      </DocsSection>

      <DocsSection
        id="borders"
        title="Border Tokens"
        cardLabel="Alias / Border"
        description={
          <p>
            Alias tokens for border widths and corner radii. These semantic
            tokens reference the spacing scale and provide a constrained set of
            options for consistent border treatment.
          </p>
        }
        meta={
          <>
            {widths.length} widths · {radii.length} radii · CSS:{" "}
            <span className={styles.noWrap}>--kc-border-width-*</span>,{" "}
            <span className={styles.noWrap}>--kc-border-radius-*</span>
          </>
        }
      >
        <ChipGroup
          id="border-width"
          title="Border Width"
          chips={chipsOf(widths, px)}
        />
        <ChipGroup
          id="border-radius"
          title="Border Radius"
          chips={chipsOf(radii, px)}
        />
        <p className={styles.itemText}>
          {leaf(round.name)} is {roundPx}px, so corners are fully round only on
          elements up to {roundPx * 2}px high.
        </p>
      </DocsSection>

      <DocsSection
        id="fonts"
        title="Font Configuration"
        cardLabel="Primitives / Font"
        description={
          <p>
            String tokens defining the font families and weights available in
            the system. These ensure typographic consistency across all
            components.
          </p>
        }
        meta={`${families.length} families · ${weights.length} weights · ${weightNote}`}
      >
        <ChipGroup
          id="font-family"
          title="Font Family"
          chips={chipsOf(families, fontValue)}
        />
        <ChipGroup
          id="font-weight"
          title="Font Weight"
          chips={chipsOf(weights, fontValue)}
        />
        <p className={styles.itemText}>
          Font families and weights come from Primitives, a temporary exception
          until semantic typography tokens exist.
        </p>
      </DocsSection>

      <DocsSection
        id="type-scale"
        title="Responsive Typography"
        cardLabel="Semantic / Typography: Desktop & Mobile"
        description={
          <p>
            Typography tokens with Desktop and Mobile modes. Font sizes, line
            heights, and paragraph spacing adapt to the active breakpoint for
            optimal readability.
          </p>
        }
        meta={`${rows.length} sizes · ${typeTokenCount} tokens`}
      >
        <TypeTable rows={rows} />
        <p className={styles.itemText}>
          Values in px; CSS uses rem (px ÷ {PX_PER_REM}). CSS names follow{" "}
          <code>{"--kc-<size>-font-size"}</code>, <code>-line-height</code> and{" "}
          <code>-paragraph-spacing</code>, e.g.{" "}
          <code>{example.token.cssName}</code>: {rem(example.token, "Desktop")}{" "}
          on Desktop, {rem(example.token, "Mobile")} on Mobile.
        </p>
      </DocsSection>
    </DocsPage>
  );
}

const meta = {
  title: "Foundations/Spacing, Borders & Type Scale",
  component: SpacingBordersTypeScalePage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SpacingBordersTypeScalePage>;

export default meta;

export const SpacingBordersTypeScale: StoryObj<typeof meta> = {
  name: "Spacing, Borders & Type Scale",
};
