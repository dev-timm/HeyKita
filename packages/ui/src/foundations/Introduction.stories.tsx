import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, type ReactNode } from "react";
import {
  cardItemClass,
  DocsPage,
  DocsSection,
  joinClasses,
} from "./DocsLayout";
import styles from "./Foundations.module.css";
import {
  type CollectionName,
  type Token,
  findToken,
  getCollection,
  groupOf,
  referenceChain,
  referenceOf,
  resolveColor,
  resolveNumber,
  tokenData,
  toCssName,
} from "./tokens";

const COLLECTIONS: readonly {
  readonly collection: CollectionName;
  readonly layer: string;
  readonly contains: string;
}[] = [
  {
    collection: "Primitives",
    layer: "1 · Primitives",
    contains:
      "Color ramps (purple, blue, green, orange, red, grey), foundations (white, black), spacing scale, font family, font weight",
  },
  {
    collection: "Alias",
    layer: "2 · Alias",
    contains:
      "Color roles (primary, information, success, warning, error, neutral) pointing to the ramps, border width, border radius",
  },
  {
    collection: "Semantic / Color",
    layer: "3 · Usage",
    contains: "Text, icon, surface, border",
  },
  {
    collection: "Semantic / Typography",
    layer: "3 · Usage",
    contains:
      "h1–h6 and paragraph lg/md/sm/xsm: font size, line height, paragraph spacing",
  },
];

/** The chain examples. The modes come from each token's collection. */
const CHAINS: readonly {
  readonly collection: CollectionName;
  readonly name: string;
}[] = [
  { collection: "Semantic / Color", name: "text/primary" },
  { collection: "Semantic / Color", name: "text/body" },
  { collection: "Semantic / Color", name: "surface/page" },
  { collection: "Alias", name: "border radius/md" },
];

/** Semantic / Color groups, in the order of the Figma naming page. */
const NAME_GROUPS = ["text", "icon", "surface", "border"];

/**
 * Hand-written: the modifier endings of Semantic / Color names, longest first so
 * "hover-light" wins over "light". Each one must occur in the data.
 */
const MODIFIERS = [
  "hover-light",
  "very-light",
  "disabled",
  "hover",
  "light",
  "dark",
  "focus",
];

/** Examples for the naming pattern; each must exist in the data. */
const PATTERN_EXAMPLES = [
  "surface/primary-hover",
  "border/error-light",
  "text/on-action",
];

const NAMING_EXAMPLES = [
  "text/body",
  "font weight/semi bold",
  "border radius/lg",
];

function fail(message: string): never {
  throw new Error(`Introduction page: ${message}`);
}

function token(collection: CollectionName, name: string): Token {
  return findToken({ collection, name });
}

function referenceName(from: Token, mode?: string): string {
  const reference = referenceOf(from, mode);
  if (reference === undefined) fail(`${from.name} does not refer to a token`);
  return reference.name;
}

/** The rule "each layer points to the one below it", checked. */
function checkLayers(): void {
  for (const t of getCollection("Alias").tokens) {
    if (referenceOf(t)?.collection !== "Primitives") {
      fail(`${t.name} does not point to Primitives`);
    }
  }
  const semantic = getCollection("Semantic / Color");
  for (const t of semantic.tokens) {
    for (const mode of semantic.modes) {
      if (referenceOf(t, mode)?.collection !== "Alias") {
        fail(`${t.name} (${mode}) does not point to Alias`);
      }
    }
  }
}

function splitName(name: string) {
  const group = groupOf(name);
  const rest = name.slice(group.length + 1);
  const modifier = MODIFIERS.find((m) => rest.endsWith(`-${m}`));
  const role =
    modifier === undefined ? rest : rest.slice(0, -(modifier.length + 1));
  return { group, role, modifier };
}

function sorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "en"));
}

/** A visible arrow; screen readers hear the words instead. */
function Arrow({
  label = "refers to",
  stack = false,
}: {
  label?: string;
  /** In chains: ↓ in narrow cards, → from 640px card width. */
  stack?: boolean;
}) {
  return (
    <>
      <span className={styles.arrow} aria-hidden="true">
        {stack ? (
          <>
            <span className={styles.arrowRight}>{" → "}</span>
            <span className={styles.arrowDown}>↓</span>
          </>
        ) : (
          " → "
        )}
      </span>
      <span className={styles.visuallyHidden}> {label} </span>
    </>
  );
}

function ColorSwatch({ of }: { of: Token }) {
  return (
    <span
      className={styles.swatchSmall}
      style={{ background: `var(${of.cssName})` }}
      aria-hidden="true"
    />
  );
}

function LayerCard({
  number,
  name,
  role,
  example,
  inComponents,
  highlight = false,
}: {
  number: number;
  name: string;
  role: string;
  example: ReactNode;
  inComponents: string;
  highlight?: boolean;
}) {
  return (
    <div className={cardItemClass(highlight)}>
      <p className={styles.cardLabel}>Layer {number}</p>
      <p className={styles.layerName}>{name}</p>
      <p className={styles.itemText}>{role}</p>
      <p className={joinClasses(styles.itemText, styles.darkText)}>{example}</p>
      <p className={styles.itemText}>In components: {inComponents}</p>
    </div>
  );
}

function LayerArrow() {
  return (
    <span className={styles.layerArrow} aria-hidden="true">
      <span className={styles.arrowRight}>→</span>
      <span className={styles.arrowDown}>↓</span>
    </span>
  );
}

function Chip({ swatch, children }: { swatch?: Token; children: ReactNode }) {
  return (
    <span className={styles.chip}>
      {swatch !== undefined && <ColorSwatch of={swatch} />}
      {children}
    </span>
  );
}

function ChainRow({
  start,
  mode,
  same,
}: {
  start: Token;
  mode: string | undefined;
  same: boolean;
}) {
  const chain = referenceChain(start, mode);
  const last = chain.at(-1);
  if (last === undefined) fail(`${start.name} has no chain`);
  const isColor = start.type === "COLOR";
  const swatch = isColor ? last : undefined;
  const value = isColor
    ? resolveColor(start, mode)
    : `${resolveNumber(start)}px`;
  return (
    <p className={styles.chainRow}>
      {mode !== undefined ? (
        <span className={styles.chainMode}>{mode}</span>
      ) : (
        <span className={styles.chainMode} aria-hidden="true">
          —
        </span>
      )}
      {chain.map((step, i) => (
        <Fragment key={step.cssName}>
          {i > 0 && <Arrow stack />}
          <Chip swatch={swatch}>
            <code>{step.name}</code>
          </Chip>
        </Fragment>
      ))}
      <Arrow label="resolves to" stack />
      <Chip>
        {value}
        {same ? " (same)" : ""}
      </Chip>
    </p>
  );
}

function chainKey(start: Token, mode: string | undefined): string {
  return referenceChain(start, mode)
    .map((t) => t.name)
    .join(" ");
}

function ChainGroup({ start }: { start: Token }) {
  const collection = getCollection(start.collection);
  const modes: readonly (string | undefined)[] =
    collection.modes.length > 1 ? collection.modes : [undefined];
  const first = chainKey(start, modes[0]);
  return (
    <li className={styles.chainGroup}>
      {modes.map((mode, i) => (
        <ChainRow
          key={mode ?? "only"}
          start={start}
          mode={mode}
          same={i > 0 && chainKey(start, mode) === first}
        />
      ))}
    </li>
  );
}

function Rule({
  number,
  title,
  children,
}: {
  number: number;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className={joinClasses(styles.cardItem, styles.ruleItem)}>
      <span className={styles.ruleNumber} aria-hidden="true">
        {number}
      </span>
      <div className={styles.ruleBody}>
        <p className={styles.ruleTitle}>{title}</p>
        <p className={styles.ruleText}>{children}</p>
      </div>
    </li>
  );
}

/** One white row: the part's name on the left, its values as one line on the right. */
function NameRow({
  label,
  items,
}: {
  label: string;
  items: readonly string[];
}) {
  return (
    <li className={joinClasses(styles.cardItem, styles.nameRow)}>
      <span className={styles.nameLabel}>{label}</span>
      <ul className={styles.inlineList} role="list">
        {items.map((item, i) => (
          <li key={item} role="listitem">
            {i > 0 && <span aria-hidden="true"> · </span>}
            <code>{item}</code>
          </li>
        ))}
      </ul>
    </li>
  );
}

function IntroductionPage() {
  checkLayers();
  const purple = token("Primitives", "purple/500");
  const primaryDefault = token("Alias", "primary/default");
  const neutralDefault = token("Alias", "neutral/default");
  const textPrimary = token("Semantic / Color", "text/primary");
  const semantic = getCollection("Semantic / Color").tokens;
  const parts = semantic.map((t) => splitName(t.name));

  const groups = sorted(parts.map((p) => p.group));
  if (
    groups.length !== NAME_GROUPS.length ||
    !NAME_GROUPS.every((g) => groups.includes(g))
  ) {
    fail(`unexpected Semantic / Color groups: ${groups.join(", ")}`);
  }
  const roles = sorted(parts.map((p) => p.role));
  const modifiers = sorted(
    parts.flatMap((p) => (p.modifier === undefined ? [] : [p.modifier])),
  );
  const unused = MODIFIERS.filter((m) => !modifiers.includes(m));
  if (unused.length > 0) {
    fail(`modifiers not in the data: ${unused.join(", ")}`);
  }
  // Each example must exist in the data; token() stops the page otherwise.
  const patternExamples = PATTERN_EXAMPLES.map((name) =>
    token("Semantic / Color", name),
  );
  const totalTokens = tokenData.collections.reduce(
    (sum, c) => sum + c.tokens.length,
    0,
  );

  return (
    <DocsPage
      title="Token Architecture"
      lead="How the KC Design System tokens are organised. Every value lives in one of three layers. Each layer points to the one below it, so a change at the bottom (for example the brand purple) flows up to every component automatically."
    >
      <DocsSection
        id="layers"
        title="Three layers"
        description={
          <>
            <p>
              Tokens are layered from raw values to meaning. Components and
              screens only use the top layer.
            </p>
            <p>
              This means the brand color can change in one place (the Alias
              layer) without touching any component.
            </p>
          </>
        }
        meta={`3 layers · ${tokenData.collections.length} collections`}
        cardLabel="Layers"
      >
        <div className={styles.layerRow}>
          <LayerCard
            number={1}
            name="Primitives"
            role="Raw values with no meaning: color ramps, black and white, the spacing scale, font family and weights."
            example={
              <>
                <ColorSwatch of={purple} /> <code>{purple.name}</code> ={" "}
                {resolveColor(purple)}
              </>
            }
            inComponents="No. Temporary exceptions: see Rules."
          />
          <LayerArrow />
          <LayerCard
            number={2}
            name="Alias"
            role="Assigns a role to a raw value: which color is primary, success, error… plus border widths and radii."
            example={
              <>
                <code>{primaryDefault.name}</code>
                <Arrow />
                <code>{referenceName(primaryDefault)}</code>
              </>
            }
            inComponents="Radius and border width only"
          />
          <LayerArrow />
          <LayerCard
            number={3}
            name="Usage"
            role="Says where a value is used: text, icon, surface, border and typography. Switches between Light/Dark and Desktop/Mobile."
            example={
              <>
                <code>{textPrimary.name}</code>
                <Arrow />
                <code>{referenceName(textPrimary, "Light")}</code>
              </>
            }
            inComponents="Yes"
            highlight
          />
        </div>
      </DocsSection>

      <DocsSection
        id="collections"
        title="Collections"
        description={
          <p>
            Each layer is a variable collection in Figma. Usage tokens are split
            into two collections because Figma modes belong to a collection:
            colors switch Light/Dark, typography switches Desktop/Mobile.
          </p>
        }
        meta={`${tokenData.collections.length} collections · ${totalTokens} tokens`}
        cardLabel="Collections in this file"
      >
        <div
          className={styles.tableWrap}
          role="region"
          aria-label="Token collections table"
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Collection</th>
                <th scope="col">Layer</th>
                <th scope="col">Contains</th>
                <th scope="col">Modes</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              {COLLECTIONS.map(({ collection, layer, contains }) => {
                const data = getCollection(collection);
                return (
                  <tr key={collection}>
                    <th scope="row">{collection}</th>
                    <td className={styles.noWrap}>{layer}</td>
                    <td className={styles.lightText}>{contains}</td>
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
      </DocsSection>

      <DocsSection
        id="chains"
        title="Following one token"
        description={
          <>
            <p>
              Each Usage token resolves through the Alias layer to a Primitive.
              The swatches on this page are linked to the real variables.
            </p>
            <p>
              Some tokens point to a different Alias in Dark mode, others stay
              the same.
            </p>
          </>
        }
        meta={`${CHAINS.length} examples · Light / Dark`}
        cardLabel="Token → Alias → Primitive"
      >
        <ul className={styles.cardItems} role="list">
          {CHAINS.map(({ collection, name }) => {
            const start = token(collection, name);
            return <ChainGroup key={start.cssName} start={start} />;
          })}
        </ul>
      </DocsSection>

      <DocsSection
        id="rules"
        title="Rules"
        description={
          <p>
            How to use the layers when designing and when building components in
            code.
          </p>
        }
        meta="5 rules"
        cardLabel="Rules"
      >
        <ol className={styles.cardItems} role="list">
          <Rule number={1} title="Use Usage tokens for color and type.">
            Fills, strokes and text use Semantic / Color; text uses the text
            styles built on Semantic / Typography. Exception for now: border
            width and border radius come from Alias (
            <code>--kc-border-width-*</code>, <code>--kc-border-radius-*</code>
            ).
          </Rule>
          <Rule number={2} title="Alias tokens only point to Primitives.">
            They never hold raw hex or pixel values of their own.
          </Rule>
          <Rule number={3} title="Never use Primitives directly in components.">
            Exceptions for now: spacing (padding, gaps) uses the scale directly
            (<code>--kc-scale-*</code>), because there are no semantic spacing
            tokens yet; font family and font weight also come from Primitives (
            <code>--kc-font-family-*</code>, <code>--kc-font-weight-*</code>).
          </Rule>
          <Rule number={4} title="No hard-coded values.">
            If a value is missing, add a token instead of typing a hex code or
            pixel value.
          </Rule>
          <Rule
            number={5}
            title={
              <>
                “<code>default</code>” is the main shade of a role.
              </>
            }
          >
            For example <code>{primaryDefault.name}</code>
            <Arrow />
            <code>{referenceName(primaryDefault)}</code>,{" "}
            <code>{neutralDefault.name}</code>
            <Arrow />
            <code>{referenceName(neutralDefault)}</code>.
          </Rule>
        </ol>
      </DocsSection>

      <DocsSection
        id="naming"
        title="Naming pattern"
        description={
          <p>
            Usage color tokens follow one pattern, so their purpose can be read
            from the name.
          </p>
        }
        meta={`${semantic.length} names · ${groups.length} groups · ${roles.length} roles · ${modifiers.length} modifiers`}
        cardLabel="Group / role-modifier"
      >
        <ul className={styles.cardItems} role="list">
          <li className={styles.cardItem}>
            <p className={styles.itemText}>
              <span className={styles.patternTitle}>group / role-modifier</span>{" "}
              e.g.{" "}
              {patternExamples.map((example, i) => (
                <Fragment key={example.cssName}>
                  {i > 0 && ", "}
                  <code>{example.name}</code>
                </Fragment>
              ))}
            </p>
          </li>
          <NameRow label="group" items={NAME_GROUPS} />
          <NameRow label="role" items={roles} />
          <NameRow label="modifier" items={modifiers} />
        </ul>
      </DocsSection>

      <DocsSection
        id="css-names"
        title="CSS names"
        description={<p>How a Figma name becomes a CSS variable.</p>}
        meta={`${NAMING_EXAMPLES.length} examples`}
        cardLabel="Examples"
      >
        <div className={styles.cardItem}>
          <p className={styles.itemText}>
            Each CSS variable is <code>--kc-</code> followed by the Figma name
            in lowercase. Slashes and spaces become hyphens.
          </p>
          <ul className={styles.list}>
            {NAMING_EXAMPLES.map((name) => (
              <li key={name}>
                <code>{name}</code> becomes <code>{toCssName(name)}</code>
              </li>
            ))}
          </ul>
        </div>
      </DocsSection>

      <DocsSection
        id="modes"
        title="Modes and units"
        description={<p>Which values apply when, and in which units.</p>}
        meta="Light / Dark · Mobile / Desktop"
        cardLabel="Modes and units"
      >
        <div className={styles.cardItem}>
          <ul className={styles.list}>
            <li>
              Light colors are set on <code>:root</code>. Dark colors are set
              under <code>[data-theme="dark"]</code>, but dark mode is not
              switched on yet.
            </li>
            <li>
              Typography is mobile first: the Mobile values apply by default,
              and the Desktop values from a viewport width of 768px.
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
        </div>
      </DocsSection>

      <DocsSection
        id="font"
        title="Font"
        description={
          <p>
            The typeface is self-hosted and loaded in one place, the same way in
            Storybook and in the app.
          </p>
        }
        meta="Inter · SIL Open Font License 1.1"
        cardLabel="Font"
      >
        <div className={styles.cardItem}>
          <dl className={styles.values}>
            <dt>Typeface</dt>
            <dd>Inter, variable, weights 100 to 900</dd>
            <dt>License</dt>
            <dd>SIL Open Font License 1.1</dd>
            <dt>Files</dt>
            <dd>
              <code>packages/tokens/fonts</code>
            </dd>
            <dt>Loaded by</dt>
            <dd>
              <code>@kitaconnect/tokens/fonts.css</code>, imported in{" "}
              <code>.storybook/preview.ts</code>; the app will import the same
              file.
            </dd>
          </dl>
        </div>
      </DocsSection>

      <DocsSection
        id="update"
        title="Updating the tokens"
        description={<p>What to do after a new export from Figma.</p>}
        meta="4 steps"
        cardLabel="Steps"
      >
        <div className={styles.cardItem}>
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
        </div>
      </DocsSection>
    </DocsPage>
  );
}

const meta = {
  title: "Foundations/Introduction",
  component: IntroductionPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof IntroductionPage>;

export default meta;

export const Introduction: StoryObj<typeof meta> = {};
