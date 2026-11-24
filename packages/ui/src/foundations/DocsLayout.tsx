// Shared layout for the foundation pages (Step 8b): status bar, page header,
// and two-column sections with an example card. Page text comes in through props.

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

export function DocsSection({
  id,
  title,
  description,
  meta,
  cardLabel,
  highlight = false,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  meta?: string;
  cardLabel: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={styles.docsSection} aria-labelledby={id}>
      <div className={styles.docsDescription}>
        <h2 id={id} className={styles.subheading}>
          {title}
        </h2>
        <div className={styles.descriptionText}>{description}</div>
        {meta !== undefined && <p className={styles.meta}>{meta}</p>}
      </div>
      <div
        className={joinClasses(
          styles.card,
          highlight ? styles.cardHighlight : undefined,
        )}
      >
        <p className={styles.cardLabel}>{cardLabel}</p>
        {children}
      </div>
    </section>
  );
}
