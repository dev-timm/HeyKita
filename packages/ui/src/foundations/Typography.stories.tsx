import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DocsPage, DocsSection, Dot, joinClasses } from "./DocsLayout";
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
/** D6: the German letters check Inter's glyph coverage. */
const SAMPLE = "Find the right Kita for your family. ÄÖÜ äöü ß 0123456789";
const HEADING_SAMPLE = "Find the right Kita for your family";
const SHORT_SAMPLE = "Aa Bb Cc ÄÖÜ äöü ß 0123456789";
/** Lightest to heaviest. Every Primitives font weight must be listed here. */
const WEIGHT_ORDER = ["regular", "medium", "semi bold", "bold", "black"];

/** D7: Desktop first. Both modes must exist in Semantic / Typography. */
const MODES = ["Desktop", "Mobile"] as const;
type Mode = (typeof MODES)[number];

// Facts named in the hand-written page text. checkPageText() stops the page
// if the data no longer matches them.
const FAMILY_NAME = "Inter";
const HEADING_LEVELS = 6;
const LARGEST_HEADING_PX = 32;
const SMALLEST_HEADING_PX = 10;

/** Body sizes with their Figma names, in Figma order. */
const BODY_SIZES = [
  { size: "paragraph lg", name: "Large (lg)" },
  { size: "paragraph md", name: "Medium (md)" },
  { size: "paragraph sm", name: "Small (sm)" },
  { size: "paragraph xsm", name: "Extra Small (xsm)" },
] as const;

/** The three body variants, as described on the page. */
const VARIANTS = [
  {
    suffix: "",
    label: "Default",
    weight: "font weight/medium",
    underline: false,
  },
  {
    suffix: "-semibold",
    label: "Semibold",
    weight: "font weight/semi bold",
    underline: false,
  },
  {
    suffix: "-link",
    label: "Link",
    weight: "font weight/medium",
    underline: true,
  },
] as const;

/** The owner's Figma text (Usage Guidelines). */
const PRACTICES: readonly { readonly title: string; readonly text: string }[] =
  [
    {
      title: "Always use text styles",
      text: "Never set font properties manually. Apply a text style from the Headings or Body groups so changes propagate automatically.",
    },
    {
      title: "Hierarchy",
      text: "Use only one H1 per page or major section. Step down logically — don't skip from H1 to H4. Use H2–H4 for subsections and H5–H6 for labels and overlines.",
    },
    {
      title: "Body defaults",
      text: "Use Body/md for primary content. Use Body/sm for secondary information, table cells, and captions. Use Body/xsm for metadata, timestamps, and compact UI.",
    },
    {
      title: "Emphasis",
      text: "Use the semibold variant for inline emphasis rather than switching to a heading style. Reserve headings for structural hierarchy, not visual weight.",
    },
    {
      title: "Links",
      text: "Use the link variant (underline) for inline hyperlinks. Never remove the underline — it's the primary affordance for distinguishing links from regular text.",
    },
    {
      title: "Responsive",
      text: "Font sizes are connected to the Semantic / Typography variables, which have Desktop and Mobile values. In code, Mobile values apply by default and Desktop values from a viewport width of 768px; the Figma style definitions show the Desktop values.",
    },
  ];

interface BodyVariant {
  readonly label: string;
  readonly textStyle: TextStyle;
}

interface BodyGroup {
  readonly name: string;
  readonly size: string;
  readonly variants: readonly BodyVariant[];
}

function fail(message: string): never {
  throw new Error(`Typography page: ${message}`);
}

function typography(name: string): Token {
  return findToken({ collection: "Semantic / Typography", name });
}

function primitive(name: string): Token {
  return findToken({ collection: "Primitives", name });
}

function cssVar(token: Token): string {
  return `var(${token.cssName})`;
}

/** "Headings/H1" -> "H1". */
function leaf(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

function formatSize(token: Token, mode: Mode): string {
  const px = resolveNumber(token, mode);
  return `${px}px (${px / PX_PER_REM}rem)`;
}

/** "32px / 40px": font size / line height in one mode. */
function sizeIn(size: string, mode: Mode): string {
  const fontSize = resolveNumber(typography(`${size}/font size`), mode);
  const lineHeight = resolveNumber(typography(`${size}/line height`), mode);
  return `${fontSize}px / ${lineHeight}px`;
}

function differsOnMobile(size: string): boolean {
  return sizeIn(size, "Mobile") !== sizeIn(size, "Desktop");
}

/** "Same on Mobile and Desktop" or "Different on Mobile: H1". */
function mobileNote(names: readonly string[]): string {
  return names.length === 0
    ? "Same on Mobile and Desktop"
    : `Different on Mobile: ${names.join(", ")}`;
}

/** The style's font, from tokens. The underline is a class (CSS keyword). */
function styleCss(textStyle: TextStyle): CSSProperties {
  return {
    fontFamily: cssVar(primitive(textStyle.family)),
    fontWeight: cssVar(primitive(textStyle.weight)),
    fontSize: cssVar(typography(`${textStyle.size}/font size`)),
    lineHeight: cssVar(typography(`${textStyle.size}/line height`)),
  };
}

/** "Inter Black", from the primitive values. */
function fontLabel(textStyle: TextStyle): string {
  const family = String(resolveValue(primitive(textStyle.family)));
  const weight = String(resolveValue(primitive(textStyle.weight)));
  return `${family} ${weight}`;
}

/** Body styles grouped by size; every size must have exactly the three variants. */
function bodyGroups(body: readonly TextStyle[]): readonly BodyGroup[] {
  const groups = BODY_SIZES.map(({ size, name }) => {
    const key = size.slice(size.lastIndexOf(" ") + 1); // "lg"
    if (!name.endsWith(`(${key})`)) fail(`size name "${name}" is not ${key}`);
    const variants = VARIANTS.map((variant) => {
      const styleName = `Body/${key}${variant.suffix}`;
      const textStyle = body.find((s) => s.name === styleName);
      if (textStyle === undefined) fail(`missing text style ${styleName}`);
      if (
        textStyle.size !== size ||
        textStyle.weight !== variant.weight ||
        textStyle.underline !== variant.underline
      ) {
        fail(`${styleName} no longer matches the Body description`);
      }
      return { label: variant.label, textStyle };
    });
    return { name, size, variants };
  });
  const expected = BODY_SIZES.length * VARIANTS.length;
  if (body.length !== expected) {
    fail(`expected ${expected} body styles, found ${body.length}`);
  }
  return groups;
}

/** Stops the page if the hand-written text no longer matches the data. */
function checkPageText(headings: readonly TextStyle[]): void {
  for (const textStyle of TEXT_STYLES) {
    const family = String(resolveValue(primitive(textStyle.family)));
    if (family !== FAMILY_NAME) {
      fail(`${textStyle.name} uses ${family}, the text says ${FAMILY_NAME}`);
    }
  }
  if (headings.length !== HEADING_LEVELS) {
    fail(`expected ${HEADING_LEVELS} heading styles, found ${headings.length}`);
  }
  headings.forEach((textStyle, i) => {
    const expected = i === 0 ? "font weight/black" : "font weight/bold";
    if (textStyle.weight !== expected) {
      fail(`${textStyle.name} no longer uses ${expected}`);
    }
  });
  const sizes = headings.map((s) =>
    resolveNumber(typography(`${s.size}/font size`), "Desktop"),
  );
  const steppingDown = sizes
    .slice(1)
    .every((size, i) => size < (sizes[i] ?? Number.POSITIVE_INFINITY));
  if (
    sizes[0] !== LARGEST_HEADING_PX ||
    sizes.at(-1) !== SMALLEST_HEADING_PX ||
    !steppingDown
  ) {
    fail(
      `heading sizes no longer step down from ${LARGEST_HEADING_PX}px to ${SMALLEST_HEADING_PX}px`,
    );
  }
}

function HeadingItem({ textStyle }: { textStyle: TextStyle }) {
  return (
    <li>
      <p
        className={joinClasses(styles.styleSample, styles.headingSample)}
        style={styleCss(textStyle)}
      >
        {leaf(textStyle.name)} — {HEADING_SAMPLE}
      </p>
      <p className={styles.sampleCaption}>
        {fontLabel(textStyle)}
        <Dot />
        <span className={styles.noWrap}>
          {sizeIn(textStyle.size, "Desktop")}
        </span>
        {differsOnMobile(textStyle.size) && (
          <>
            <Dot />
            <span className={styles.noWrap}>
              Mobile {sizeIn(textStyle.size, "Mobile")}
            </span>
          </>
        )}
      </p>
    </li>
  );
}

function BodySizeItem({ group }: { group: BodyGroup }) {
  return (
    <li className={styles.styleGroup}>
      <p className={styles.styleGroupTitle}>
        <span className={styles.styleGroupName}>{group.name}</span>
        <span className={styles.styleGroupSize}>
          <Dot />
          <span className={styles.noWrap}>{sizeIn(group.size, "Desktop")}</span>
          {differsOnMobile(group.size) && (
            <>
              <Dot />
              <span className={styles.noWrap}>
                Mobile {sizeIn(group.size, "Mobile")}
              </span>
            </>
          )}
        </span>
      </p>
      <ul className={styles.variantList} role="list">
        {group.variants.map(({ label, textStyle }) => (
          <li key={textStyle.name} className={styles.variantRow}>
            <span className={styles.variantLabel}>{label}</span>
            {/* The Link sample is underlined text, not a link: not focusable. */}
            <p
              className={joinClasses(
                styles.styleSample,
                textStyle.underline ? styles.underline : undefined,
              )}
              style={styleCss(textStyle)}
            >
              {SAMPLE}
            </p>
          </li>
        ))}
      </ul>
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
    <li>
      <p className={joinClasses(styles.itemText, styles.darkText)}>
        <code>{token.name}</code>
      </p>
      <p
        className={joinClasses(styles.styleSample, styles.primitiveSample)}
        style={{ [property]: cssVar(token) }}
      >
        {SHORT_SAMPLE}
      </p>
      <p className={styles.sampleCaption}>
        {String(resolveValue(token))}
        <Dot />
        <code>{token.cssName}</code>
      </p>
    </li>
  );
}

function TypographyPage() {
  const collection = getCollection("Semantic / Typography");
  for (const mode of MODES) {
    if (!collection.modes.includes(mode)) fail(`mode ${mode} is missing`);
  }
  const sizeTokens = collection.tokens;
  const primitives = getCollection("Primitives").tokens;
  const families = primitives.filter((t) => groupOf(t.name) === "font family");
  const weightCount = primitives.filter(
    (t) => groupOf(t.name) === "font weight",
  ).length;
  if (weightCount !== WEIGHT_ORDER.length) {
    fail(`expected ${WEIGHT_ORDER.length} font weights, found ${weightCount}`);
  }
  const weights = WEIGHT_ORDER.map((w) => primitive(`font weight/${w}`));
  const unusedWeights = weights.filter(
    (w) => !TEXT_STYLES.some((s) => s.weight === w.name),
  );

  const headings = TEXT_STYLES.filter((s) => s.name.startsWith("Headings/"));
  const body = TEXT_STYLES.filter((s) => s.name.startsWith("Body/"));
  if (headings.length + body.length !== TEXT_STYLES.length) {
    fail("a text style is neither in Headings nor in Body");
  }
  checkPageText(headings);
  const groups = bodyGroups(body);

  const headingNote = mobileNote(
    headings.filter((s) => differsOnMobile(s.size)).map((s) => leaf(s.name)),
  );
  const bodyNote = mobileNote(
    groups.filter((g) => differsOnMobile(g.size)).map((g) => g.name),
  );
  const weightNote =
    unusedWeights.length === 0
      ? "all used by text styles"
      : `${unusedWeights.map((w) => String(resolveValue(w))).join(", ")} not used by any text style`;

  return (
    <DocsPage
      title="Typography"
      lead="The type system is built on Inter with a clear hierarchy of headings and body styles. All styles use the responsive typography variables so they adapt between Desktop and Mobile breakpoints."
    >
      <DocsSection
        id="headings"
        title="Headings"
        cardLabel="Heading styles"
        description={
          <p>
            Six heading levels for content hierarchy. H1 uses Inter Black for
            maximum impact; H2–H6 use Inter Bold. Font sizes step down from 32px
            to 10px with matching line heights. All heading sizes adapt
            responsively — the Semantic / Typography collection provides Desktop
            and Mobile values for each level.
          </p>
        }
        meta={`${headings.length} styles · ${headingNote}`}
      >
        <ul className={styles.plainItems} role="list">
          {headings.map((textStyle) => (
            <HeadingItem key={textStyle.name} textStyle={textStyle} />
          ))}
        </ul>
      </DocsSection>

      <DocsSection
        id="body"
        title="Body"
        cardLabel="Body styles"
        description={
          <>
            <p>
              Four body sizes (xsm, sm, md, lg) each with three variants:
              Default — Inter Medium for standard body copy. Semibold — Inter
              Semi Bold for emphasis within body text. Link — Inter Medium with
              underline decoration for inline hyperlinks.
            </p>
            <p>
              Use md as the default body size. Use sm for secondary text and
              captions. Use xsm for labels and metadata. Use lg for lead
              paragraphs and introductory text.
            </p>
          </>
        }
        meta={`${body.length} styles · ${bodyNote}`}
      >
        <ul className={styles.plainItems} role="list">
          {groups.map((group) => (
            <BodySizeItem key={group.size} group={group} />
          ))}
        </ul>
      </DocsSection>

      <DocsSection
        id="guidelines"
        title="Usage Guidelines"
        cardLabel="Best practices"
        description={
          <p>
            Follow these principles for typographic consistency across all
            designs.
          </p>
        }
      >
        <ul className={styles.plainItems} role="list">
          {PRACTICES.map((practice) => (
            <li key={practice.title}>
              <div className={styles.ruleBody}>
                <p className={styles.ruleTitle}>{practice.title}</p>
                <p className={styles.ruleText}>{practice.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </DocsSection>

      <DocsSection
        id="sizes"
        title="Size tokens"
        cardLabel="Size tokens"
        description={
          <p>
            Values in px, with the rem value used in CSS in brackets (1rem =
            16px).
          </p>
        }
        meta={`${sizeTokens.length} tokens · ${MODES.join(" / ")}`}
      >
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
                {MODES.map((mode) => (
                  <th key={mode} scope="col">
                    {mode}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sizeTokens.map((token) => (
                <tr key={token.cssName}>
                  <th scope="row">{token.name}</th>
                  <td className={styles.lightText}>
                    <code>{token.cssName}</code>
                  </td>
                  {MODES.map((mode) => (
                    <td key={mode} className={styles.noWrap}>
                      {formatSize(token, mode)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocsSection>

      <DocsSection
        id="families"
        title="Font families"
        cardLabel="Font families"
        description={
          <p>
            Font families and weights come from Primitives, a temporary
            exception until semantic typography tokens exist.
          </p>
        }
        meta={`${families.length} families`}
      >
        <ul className={styles.plainItems} role="list">
          {families.map((token) => (
            <PrimitiveItem
              key={token.cssName}
              token={token}
              property="fontFamily"
            />
          ))}
        </ul>
      </DocsSection>

      <DocsSection
        id="weights"
        title="Font weights"
        cardLabel="Font weights"
        description={<p>From lightest to heaviest.</p>}
        meta={`${weights.length} weights · ${weightNote}`}
      >
        <ul className={styles.plainItems} role="list">
          {weights.map((token) => (
            <PrimitiveItem
              key={token.cssName}
              token={token}
              property="fontWeight"
            />
          ))}
        </ul>
      </DocsSection>
    </DocsPage>
  );
}

const meta = {
  title: "Foundations/Typography",
  component: TypographyPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TypographyPage>;

export default meta;

export const Typography: StoryObj<typeof meta> = {};
