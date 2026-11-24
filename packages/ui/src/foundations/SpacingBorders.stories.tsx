import type { Meta, StoryObj } from "@storybook/react-vite";
import styles from "./Foundations.module.css";
import {
  type Token,
  findToken,
  getCollection,
  groupOf,
  referenceOf,
  resolveNumber,
} from "./tokens";

const aliasTokens = getCollection("Alias").tokens;

function cssVar(token: Token): string {
  return `var(${token.cssName})`;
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

/** The referenced token (if any), then the final value in px. */
function NumberValue({ token }: { token: Token }) {
  const reference = referenceOf(token);
  return (
    <>
      {reference !== undefined && (
        <>
          <code>{reference.cssName}</code>,{" "}
        </>
      )}
      {resolveNumber(token)}px
    </>
  );
}

function ScaleRow({ token }: { token: Token }) {
  const users = referrers(token);
  return (
    <li className={styles.scaleRow}>
      <div className={styles.colorInfo}>
        <p className={styles.tokenName}>{token.name}</p>
        <code>{token.cssName}</code>
        <dl className={styles.values}>
          <dt>Value</dt>
          <dd>{resolveNumber(token)}px</dd>
          {users.length > 0 && (
            <>
              <dt>Referred to by</dt>
              <dd className={styles.codeList}>
                {users.map((user) => (
                  <code key={user.cssName}>{user.cssName}</code>
                ))}
              </dd>
            </>
          )}
        </dl>
      </div>
      <span
        className={styles.bar}
        style={{ inlineSize: cssVar(token) }}
        aria-hidden="true"
      />
    </li>
  );
}

function BorderTile({
  token,
  kind,
}: {
  token: Token;
  kind: "width" | "radius";
}) {
  return (
    <li className={styles.paletteTile}>
      <span
        className={
          kind === "width" ? styles.widthExample : styles.radiusExample
        }
        style={
          kind === "width"
            ? { borderWidth: cssVar(token) }
            : { borderRadius: cssVar(token) }
        }
        aria-hidden="true"
      />
      <p className={styles.tokenName}>{token.name}</p>
      <code>{token.cssName}</code>
      <dl className={styles.values}>
        <dt>Value</dt>
        <dd>
          <NumberValue token={token} />
        </dd>
      </dl>
    </li>
  );
}

function SpacingBordersPage() {
  const scale = tokensIn(getCollection("Primitives").tokens, "scale");
  const widths = tokensIn(aliasTokens, "border width");
  const radii = tokensIn(aliasTokens, "border radius");
  const round = findToken({ collection: "Alias", name: "border radius/round" });
  const roundPx = resolveNumber(round);

  return (
    <article className={styles.page}>
      <header className={styles.section}>
        <h1 className={styles.title}>Spacing &amp; Borders</h1>
        <p className={styles.text}>
          Spacing uses the numeric scale from Primitives. Border width and
          border radius come from Alias. Both are temporary exceptions until
          semantic spacing and border tokens exist. All values are in px.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="scale">
        <h2 id="scale" className={styles.heading}>
          Scale ({scale.length})
        </h2>
        <p className={styles.text}>
          Primitives. The scale is used for spacing (gaps, padding and margins)
          and is the source of the border width and border radius tokens. Each
          bar is drawn with its CSS variable.
        </p>
        <ul className={styles.colorList}>
          {scale.map((token) => (
            <ScaleRow key={token.cssName} token={token} />
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="width">
        <h2 id="width" className={styles.heading}>
          Border width ({widths.length})
        </h2>
        <p className={styles.text}>
          Alias. Each refers to a scale value. The examples are drawn with the
          CSS variables.
        </p>
        <ul className={styles.palette}>
          {widths.map((token) => (
            <BorderTile key={token.cssName} token={token} kind="width" />
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="radius">
        <h2 id="radius" className={styles.heading}>
          Border radius ({radii.length})
        </h2>
        <p className={styles.text}>
          Alias. Each refers to a scale value. The examples are drawn with the
          CSS variables. {round.name} is {roundPx}px, so corners are fully round
          only on elements up to {roundPx * 2}px high.
        </p>
        <ul className={styles.palette}>
          {radii.map((token) => (
            <BorderTile key={token.cssName} token={token} kind="radius" />
          ))}
        </ul>
      </section>
    </article>
  );
}

const meta = {
  title: "Foundations/Spacing & Borders",
  component: SpacingBordersPage,
  parameters: { layout: "padded" },
} satisfies Meta<typeof SpacingBordersPage>;

export default meta;

export const SpacingBorders: StoryObj<typeof meta> = {
  name: "Spacing & Borders",
};
