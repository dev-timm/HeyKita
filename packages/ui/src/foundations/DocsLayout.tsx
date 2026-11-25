// Shared layout for the foundation pages (Step 8b): status bar, page header,
// parts, and two-column sections with an example card or plain content.
// Page text comes in through props.

import type { ReactNode } from "react";
import styles from "./Foundations.module.css";
import { tokenData } from "./tokens";

/** Joins CSS Module class names, skipping missing ones. */
export function joinClasses(...names: readonly (string | undefined)[]): string {
  return names.filter((name) => name !== undefined).join(" ");
}

export function cardItemClass(highlight = false): string {
  return joinClasses(
    styles.cardItem,
    highlight ? styles.cardItemHighlight : undefined,
  );
}

export function DocsPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.docsPage}>
      <div className={styles.docsBarInner}>
        <span>KC Design System</span>
        <span>Last export: {tokenData.exportedOn}</span>
      </div>
      <article className={styles.docsContent}>
        <header className={styles.docsHeader}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.lead}>{lead}</p>
        </header>
        {children}
      </article>
    </div>
  );
}

/** A group of sections with its own heading and intro (Colors page). */
export function DocsPart({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.docsPart} aria-labelledby={id}>
      <div className={styles.partHeader}>
        <h2 id={id} className={styles.partTitle}>
          {title}
        </h2>
        <p className={styles.partIntro}>{intro}</p>
      </div>
      {children}
    </section>
  );
}

type DocsSectionProps = {
  id: string;
  title: string;
  description: ReactNode;
  /** Text, or text with e.g. .noWrap spans for CSS name patterns. */
  meta?: ReactNode;
  /** 2 (default) on single-level pages, 3 inside a DocsPart. */
  headingLevel?: 2 | 3;
  children: ReactNode;
} & (
  | { variant?: "card"; cardLabel: string; highlight?: boolean }
  | { variant: "plain" }
);

export function DocsSection(props: DocsSectionProps) {
  const { id, title, description, meta, headingLevel = 2, children } = props;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    // Only top-level sections are named landmarks; sections inside a part
    // are not, so screen readers don't list many extra regions.
    <section
      className={styles.docsSection}
      aria-labelledby={headingLevel === 2 ? id : undefined}
    >
      <div className={styles.docsDescription}>
        <Heading id={id} className={styles.subheading}>
          {title}
        </Heading>
        <div className={styles.descriptionText}>{description}</div>
        {meta !== undefined && <p className={styles.meta}>{meta}</p>}
      </div>
      {props.variant === "plain" ? (
        <div className={styles.plainContent}>{children}</div>
      ) : (
        <div
          className={joinClasses(
            styles.card,
            props.highlight === true ? styles.cardHighlight : undefined,
          )}
        >
          <p className={styles.cardLabel}>{props.cardLabel}</p>
          {children}
        </div>
      )}
    </section>
  );
}

/** A visible arrow; screen readers hear the words instead. */
export function Arrow({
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

/** A visible " · " separator; screen readers hear a comma. */
export function Dot() {
  return (
    <>
      <span aria-hidden="true">{" · "}</span>
      <span className={styles.visuallyHidden}>, </span>
    </>
  );
}
