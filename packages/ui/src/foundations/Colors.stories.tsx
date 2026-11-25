import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { contrastRatio, luminance } from "./contrast";
import {
  Arrow,
  Dot,
  DocsPage,
  DocsPart,
  DocsSection,
  joinClasses,
} from "./DocsLayout";
import styles from "./Foundations.module.css";
import {
  type CollectionName,
  type Token,
  type TokenGroup,
  findToken,
  getCollection,
  groupOf,
  groupTokens,
  referenceOf,
  resolveColor,
} from "./tokens";

/** Usage groups in page order, with the owner's descriptions. */
const USAGE_GROUPS: readonly {
  readonly group: string;
  readonly title: string;
  readonly description: string;
}[] = [
  {
    group: "text",
    title: "Text",
    description:
      "Typography colors for headings, body text, placeholders, disabled text, and semantic status text. Includes hover and on-action variants.",
  },
  {
    group: "icon",
    title: "Icon",
    description:
      "Icon fill colors matching the text token roles. Use these instead of hardcoded colors to ensure icons adapt to theme changes.",
  },
  {
    group: "surface",
    title: "Surface",
    description:
      "Background fills for pages, cards, buttons, alerts, and status containers. Includes light, hover, and disabled variants for each semantic role.",
  },
  {
    group: "border",
    title: "Border",
    description:
      "Stroke colors for dividers, card outlines, input borders, and status indicators. Includes hover, disabled, and light variants.",
  },
];

/** Primitive ramps in page order, with the owner's descriptions. */
const RAMPS: readonly {
  readonly group: string;
  readonly title: string;
  readonly description: string;
}[] = [
  {
    group: "purple",
    title: "Purple",
    description:
      "Primary brand color used for interactive elements, buttons, and key UI accents.",
  },
  {
    group: "blue",
    title: "Blue",
    description:
      "Informational color for alerts, links, and contextual information.",
  },
  {
    group: "green",
    title: "Green",
    description:
      "Success color for confirmations, positive states, and completion indicators.",
  },
  {
    group: "orange",
    title: "Orange",
    description:
      "Warning color for cautionary states and attention-grabbing elements.",
  },
  {
    group: "red",
    title: "Red",
    description:
      "Error color for destructive actions, validation failures, and critical alerts.",
  },
  {
    group: "grey",
    title: "Grey",
    description:
      "Neutral palette for text, borders, backgrounds, and disabled states.",
  },
  {
    group: "foundations",
    title: "Foundations",
    description:
      "Pure black and white values used as base references throughout the system.",
  },
];

const ALIAS_ROLES = [
  "primary",
  "success",
  "warning",
  "error",
  "information",
  "neutral",
];

const FOUNDATIONS = "foundations";

/** Foundation colors in the order shown. */
const FOUNDATION_ORDER = ["white", "black"];

/** WCAG 2.2 minimum contrast for non-text graphics (1.4.11). */
const NON_TEXT_CONTRAST = 3;

function fail(message: string): never {
  throw new Error(`Colors page: ${message}`);
}

function leaf(name: string): string {
  return name.slice(name.lastIndexOf("/") + 1);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function colorsOf(collection: CollectionName): readonly Token[] {
  return getCollection(collection).tokens.filter((t) => t.type === "COLOR");
}

function usage(name: string): Token {
  return findToken({ collection: "Semantic / Color", name });
}

/** Groups in the given order; a group in the data without a description is an error. */
function groupsInOrder(
  tokens: readonly Token[],
  order: readonly string[],
  what: string,
): readonly TokenGroup[] {
  const groups = groupTokens(tokens, order); // fails if a listed group is missing
  const extra = groups.slice(order.length).map((g) => g.name);
  if (extra.length > 0) {
    fail(`${what} without a description: ${extra.join(", ")}`);
  }
  return groups;
}

/**
 * The ramp a role is built on: the one its "default" points to. Every other
 * token of the role must point to that ramp or to the foundations.
 */
function rampOfRole(group: TokenGroup): (typeof RAMPS)[number] {
  const target = referenceOf(
    findToken({ collection: "Alias", name: `${group.name}/default` }),
  );
  if (target === undefined) fail(`${group.name}/default has no target`);
  const ramp = RAMPS.find((r) => r.group === groupOf(target.name));
  if (ramp === undefined || ramp.group === FOUNDATIONS) {
    fail(`no ramp description for ${group.name} (${target.name})`);
  }
  for (const token of group.tokens) {
    const to = referenceOf(token);
    const toGroup = to === undefined ? undefined : groupOf(to.name);
    if (toGroup !== ramp.group && toGroup !== FOUNDATIONS) {
      fail(`${token.name} does not point to ${ramp.group}`);
    }
  }
  return ramp;
}

function UsageChip({
  token,
  modes,
}: {
  token: Token;
  modes: readonly string[];
}) {
  return (
    <li className={styles.colorChip}>
      <span
        className={styles.chipSwatch}
        style={{ background: `var(${token.cssName})` }}
        aria-hidden="true"
      />
      <div className={styles.chipText}>
        <p className={styles.chipName}>
          <code>{token.name}</code>
        </p>
        <p className={styles.chipMeta}>
          <code>{token.cssName}</code>
        </p>
        {modes.map((mode) => {
          const alias = referenceOf(token, mode);
          if (alias === undefined) fail(`${token.name} (${mode}) has no alias`);
          return (
            <p key={mode} className={styles.chipMeta}>
              {mode}
              <Arrow />
              <code>{alias.name}</code>
              <Dot />
              {resolveColor(token, mode)}
            </p>
          );
        })}
      </div>
    </li>
  );
}

/** A color bar (decorative, color only) with its text below. */
function Bar({ token, children }: { token: Token; children: ReactNode }) {
  const hex = resolveColor(token);
  const page = resolveColor(usage("surface/page"), "Light");
  const bordered = contrastRatio(hex, page) < NON_TEXT_CONTRAST;
  return (
    <li className={styles.barItem}>
      <span
        className={joinClasses(
          styles.colorBar,
          bordered ? styles.colorBarBordered : undefined,
        )}
        style={{ background: `var(${token.cssName})` }}
        aria-hidden="true"
      />
      {children}
    </li>
  );
}

function BarList({ children }: { children: ReactNode }) {
  return (
    <ul className={styles.barList} role="list">
      {children}
    </ul>
  );
}

/** "Ramps have 9 steps (50–800); Grey has 10 (10–800)." */
function stepSummary(ramps: readonly TokenGroup[]): string {
  const describe = (group: TokenGroup): string => {
    const first = group.tokens[0];
    const last = group.tokens.at(-1);
    if (first === undefined || last === undefined) {
      fail(`${group.name} is empty`);
    }
    return `${group.tokens.length} (${leaf(first.name)}–${leaf(last.name)})`;
  };
  const counts = new Map<string, number>();
  for (const ramp of ramps) {
    const key = describe(ramp);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (common === undefined) fail("no color ramps");
  const exceptions = ramps
    .filter((ramp) => describe(ramp) !== common)
    .map((ramp) => `${capitalize(ramp.name)} has ${describe(ramp)}`);
  const [count, range] = common.split(" ");
  const rest = exceptions.length > 0 ? `; ${exceptions.join("; ")}` : "";
  return `Ramps have ${count} steps ${range}${rest}.`;
}

function ColorsPage() {
  const semantic = getCollection("Semantic / Color");
  const usageGroups = groupsInOrder(
    colorsOf("Semantic / Color"),
    USAGE_GROUPS.map((g) => g.group),
    "Usage color group",
  );
  const rampGroups = groupsInOrder(
    colorsOf("Primitives"),
    RAMPS.map((r) => r.group),
    "Primitive ramp",
  );
  const aliasGroups = groupsInOrder(
    colorsOf("Alias"),
    ALIAS_ROLES,
    "Alias role",
  );

  const foundations = FOUNDATION_ORDER.map((name) =>
    findToken({ collection: "Primitives", name: `${FOUNDATIONS}/${name}` }),
  );
  const foundationCount =
    rampGroups.find((g) => g.name === FOUNDATIONS)?.tokens.length ?? 0;
  if (foundations.length !== foundationCount) {
    fail(
      `expected ${foundations.length} foundation colors, found ${foundationCount}`,
    );
  }

  return (
    <DocsPage
      title="Colors"
      lead="The color tokens of the KC Design System in three layers. Components use the usage colors; these point to alias roles, which point to the primitive ramps."
    >
      <DocsPart
        id="usage"
        title="Usage Color Tokens"
        intro="Context-specific tokens from the Semantic / Color collection that support Light and Dark modes. These are the tokens your components should reference — they resolve to different alias values per theme."
      >
        {usageGroups.map((group, i) => {
          const info = USAGE_GROUPS[i];
          if (info === undefined) fail(`no description for ${group.name}`);
          return (
            <DocsSection
              key={group.name}
              id={`usage-${group.name}`}
              headingLevel={3}
              variant="plain"
              title={info.title}
              description={<p>{info.description}</p>}
              meta={`${group.tokens.length} tokens · ${semantic.modes.join(" / ")}`}
            >
              <ul className={styles.chipColumns} role="list">
                {group.tokens.map((token) => (
                  <UsageChip
                    key={token.cssName}
                    token={token}
                    modes={semantic.modes}
                  />
                ))}
              </ul>
            </DocsSection>
          );
        })}
      </DocsPart>

      <DocsPart
        id="primitives"
        title="Color Primitives"
        intro={`Core color ramps from the Primitives collection. Each ramp goes from lightest to darkest, plus foundation colors. ${stepSummary(
          rampGroups.filter((g) => g.name !== FOUNDATIONS),
        )}`}
      >
        {rampGroups.map((group, i) => {
          const info = RAMPS[i];
          if (info === undefined) fail(`no description for ${group.name}`);
          const isFoundations = group.name === FOUNDATIONS;
          return (
            <DocsSection
              key={group.name}
              id={`ramp-${group.name}`}
              headingLevel={3}
              variant="plain"
              title={info.title}
              description={<p>{info.description}</p>}
              meta={
                <>
                  {group.tokens.length} {isFoundations ? "colors" : "steps"} ·
                  CSS:{" "}
                  <span className={styles.noWrap}>--kc-{group.name}-*</span>
                </>
              }
            >
              <BarList>
                {(isFoundations ? foundations : group.tokens).map((token) => (
                  <Bar key={token.cssName} token={token}>
                    <span className={styles.barName}>
                      {isFoundations
                        ? capitalize(leaf(token.name))
                        : leaf(token.name)}
                    </span>
                    <span>{resolveColor(token)}</span>
                  </Bar>
                ))}
              </BarList>
            </DocsSection>
          );
        })}
      </DocsPart>

      <DocsPart
        id="alias"
        title="Alias Color Tokens"
        intro="Color roles that point to the primitive ramps. Components don't use them directly; the usage colors refer to them."
      >
        {aliasGroups.map((group) => {
          const ramp = rampOfRole(group);
          // Lightest to darkest, so "default", "white" and "black" sit where they belong.
          const tokens = [...group.tokens].sort(
            (a, b) => luminance(resolveColor(b)) - luminance(resolveColor(a)),
          );
          return (
            <DocsSection
              key={group.name}
              id={`alias-${group.name}`}
              headingLevel={3}
              variant="plain"
              title={capitalize(group.name)}
              description={<p>{ramp.description}</p>}
              meta={
                <>
                  {tokens.length} tokens · CSS:{" "}
                  <span className={styles.noWrap}>--kc-{group.name}-*</span>
                </>
              }
            >
              <BarList>
                {tokens.map((token) => {
                  const target = referenceOf(token);
                  if (target === undefined) fail(`${token.name} has no target`);
                  return (
                    <Bar key={token.cssName} token={token}>
                      <span className={styles.barName}>{leaf(token.name)}</span>
                      <span>
                        <Arrow />
                        <code>{target.name}</code>
                      </span>
                    </Bar>
                  );
                })}
              </BarList>
            </DocsSection>
          );
        })}
      </DocsPart>
    </DocsPage>
  );
}

const meta = {
  title: "Foundations/Colors",
  component: ColorsPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ColorsPage>;

export default meta;

export const Colors: StoryObj<typeof meta> = {};
