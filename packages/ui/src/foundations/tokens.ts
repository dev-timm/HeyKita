// Reads the design tokens from tokens.json (the Figma export) for the foundation pages.
//
// The data is treated as unknown and its shape is checked when Storybook loads it. If the
// shape is wrong, the pages show an error instead of wrong values. The full validation
// (allowlists, references, loops) lives in packages/tokens/scripts/build-tokens.ts and runs
// in CI; this file only checks what the pages rely on.
//
// CSS names follow the same rule as the build script: "--kc-" + the Figma name in
// lowercase, with "/" and spaces turned into "-".

import tokensJson from "@kitaconnect/tokens/tokens.json";

const COLOR_PATTERN = /^#[0-9a-f]{6}$/;
const MAX_REFERENCE_STEPS = 10;

export const COLLECTION_NAMES = [
  "Primitives",
  "Alias",
  "Semantic / Color",
  "Semantic / Typography",
] as const;

export type CollectionName = (typeof COLLECTION_NAMES)[number];
export type TokenType = "COLOR" | "FLOAT" | "STRING";

export interface TokenReference {
  readonly collection: string;
  readonly name: string;
}

export type TokenValue =
  | { readonly kind: "raw"; readonly value: string | number }
  | { readonly kind: "alias"; readonly target: TokenReference };

export interface Token {
  readonly collection: CollectionName;
  /** The Figma name, e.g. "text/body". */
  readonly name: string;
  readonly type: TokenType;
  /** The CSS variable, e.g. "--kc-text-body". */
  readonly cssName: string;
  /** One value per mode, e.g. "Light" and "Dark". */
  readonly values: ReadonlyMap<string, TokenValue>;
}

export interface Collection {
  readonly name: CollectionName;
  readonly layer: string;
  readonly modes: readonly string[];
  readonly tokens: readonly Token[];
}

export interface TokenData {
  /** The date of the Figma export, e.g. "2026-11-17". */
  readonly exportedOn: string;
  readonly collections: readonly Collection[];
}

const TOKEN_TYPES: readonly string[] = ["COLOR", "FLOAT", "STRING"];
const CSS_NAME_PATTERN = /^--kc-[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Documents the design widths only; the build script outputs no CSS variable for it. */
const DEVICE_SIZE = "Device Size";

function fail(where: string, message: string): never {
  throw new Error(`tokens.json, ${where}: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function expectRecord(value: unknown, where: string): Record<string, unknown> {
  if (!isRecord(value)) fail(where, "expected an object");
  return value;
}

function expectList(value: unknown, where: string): readonly unknown[] {
  if (!Array.isArray(value)) fail(where, "expected a list");
  return value as readonly unknown[];
}

function expectText(value: unknown, where: string): string {
  if (typeof value !== "string") fail(where, "expected text");
  return value;
}

function isCollectionName(value: string): value is CollectionName {
  return (COLLECTION_NAMES as readonly string[]).includes(value);
}

export function toCssName(figmaName: string): string {
  return "--kc-" + figmaName.toLowerCase().replace(/[ /]/g, "-");
}

function parseValue(raw: unknown, where: string): TokenValue {
  if (typeof raw === "string") return { kind: "raw", value: raw };
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) fail(where, "expected a finite number");
    return { kind: "raw", value: raw };
  }
  const alias = expectRecord(
    expectRecord(raw, where)["alias"],
    `${where} alias`,
  );
  return {
    kind: "alias",
    target: {
      collection: expectText(alias["collection"], `${where} alias collection`),
      name: expectText(alias["name"], `${where} alias name`),
    },
  };
}

function parseCollection(raw: unknown, index: number): Collection {
  const where = `collection ${index + 1}`;
  const record = expectRecord(raw, where);
  const name = expectText(record["name"], `${where} name`);
  if (!isCollectionName(name)) {
    fail(where, `unknown collection ${JSON.stringify(name)}`);
  }

  const modes = expectList(record["modes"], `${name} modes`).map((mode) =>
    expectText(mode, `${name} mode`),
  );
  const tokens: Token[] = [];

  const variables = expectList(record["variables"], `${name} variables`);
  for (const [i, rawVariable] of variables.entries()) {
    const at = `${name} variable ${i + 1}`;
    const variable = expectRecord(rawVariable, at);
    const varName = expectText(variable["name"], `${at} name`);
    if (name === "Semantic / Typography" && varName === DEVICE_SIZE) continue;

    const type = expectText(variable["type"], `${at} type`);
    if (!TOKEN_TYPES.includes(type)) {
      fail(at, `unknown type ${JSON.stringify(type)}`);
    }

    const rawValues = expectRecord(variable["values"], `${at} values`);
    const values = new Map<string, TokenValue>();
    for (const mode of modes) {
      values.set(mode, parseValue(rawValues[mode], `${at} [${mode}]`));
    }

    const cssName = toCssName(varName);
    if (!CSS_NAME_PATTERN.test(cssName)) {
      fail(at, `invalid CSS name ${JSON.stringify(cssName)}`);
    }

    tokens.push({
      collection: name,
      name: varName,
      type: type as TokenType,
      cssName,
      values,
    });
  }

  return {
    name,
    layer: expectText(record["layer"], `${name} layer`),
    modes,
    tokens,
  };
}

function parseTokens(data: unknown): TokenData {
  const root = expectRecord(data, "root");
  const source = expectRecord(root["source"], "source");
  const collections = expectList(root["collections"], "collections").map(
    parseCollection,
  );

  for (const name of COLLECTION_NAMES) {
    const count = collections.filter((c) => c.name === name).length;
    if (count !== 1) {
      fail("collections", `expected "${name}" once, found it ${count} times`);
    }
  }

  return {
    exportedOn: expectText(source["exportedOn"], "source.exportedOn"),
    collections,
  };
}

export const tokenData: TokenData = parseTokens(tokensJson);

export function getCollection(name: CollectionName): Collection {
  const found = tokenData.collections.find((c) => c.name === name);
  if (found === undefined) fail("collections", `"${name}" is missing`);
  return found;
}

const tokensByKey = new Map<string, Token>(
  tokenData.collections.flatMap((c) =>
    c.tokens.map((t) => [`${c.name}: ${t.name}`, t] as const),
  ),
);

/** The token a reference points to. A missing target is an error. */
export function findToken(reference: TokenReference): Token {
  const found = tokensByKey.get(`${reference.collection}: ${reference.name}`);
  if (found === undefined) {
    fail("references", `missing "${reference.collection}: ${reference.name}"`);
  }
  return found;
}

/** The value in a mode; without a mode, the token must have exactly one value. */
function valueIn(token: Token, mode?: string): TokenValue {
  const values = [...token.values.values()];
  const value =
    mode === undefined
      ? values.length === 1
        ? values[0]
        : undefined
      : token.values.get(mode);
  if (value === undefined) {
    fail(token.name, `no value for ${mode ?? "its only mode"}`);
  }
  return value;
}

/** The token this one refers to directly in a mode, or undefined for a raw value. */
export function referenceOf(token: Token, mode?: string): Token | undefined {
  const value = valueIn(token, mode);
  return value.kind === "alias" ? findToken(value.target) : undefined;
}

/** The token and every token it refers to, e.g. text/primary, primary/default, purple/500. */
export function referenceChain(token: Token, mode?: string): readonly Token[] {
  const chain = [token];
  let value = valueIn(token, mode);
  while (value.kind === "alias") {
    if (chain.length > MAX_REFERENCE_STEPS) {
      fail(token.name, "reference chain too long");
    }
    const next = findToken(value.target);
    chain.push(next);
    // Alias and Primitives have one mode, so later steps use their only value.
    value = valueIn(next);
  }
  return chain;
}

/** Follows the references down to the final raw value. */
export function resolveValue(token: Token, mode?: string): string | number {
  let value = valueIn(token, mode);
  for (let step = 0; value.kind === "alias"; step++) {
    if (step >= MAX_REFERENCE_STEPS) {
      fail(token.name, "reference chain too long");
    }
    // Alias and Primitives have one mode, so later steps use their only value.
    value = valueIn(findToken(value.target));
  }
  return value.value;
}

/** The final hex color, e.g. "#2975cc". */
export function resolveColor(token: Token, mode?: string): string {
  const value = resolveValue(token, mode);
  if (typeof value !== "string" || !COLOR_PATTERN.test(value)) {
    fail(token.name, "expected a color like #rrggbb");
  }
  return value;
}

/** The final number, e.g. 32 (px). */
export function resolveNumber(token: Token, mode?: string): number {
  const value = resolveValue(token, mode);
  if (typeof value !== "number") fail(token.name, "expected a number");
  return value;
}

/** "blue/100" -> "blue". */
export function groupOf(name: string): string {
  const slash = name.lastIndexOf("/");
  return slash === -1 ? name : name.slice(0, slash);
}

/** Numbers in ascending order (10, 50, 100 ...), then names alphabetically. */
function compareTokens(a: Token, b: Token): number {
  const x = a.name.slice(a.name.lastIndexOf("/") + 1);
  const y = b.name.slice(b.name.lastIndexOf("/") + 1);
  const xIsNumber = /^\d+$/.test(x);
  const yIsNumber = /^\d+$/.test(y);
  if (xIsNumber && yIsNumber) return Number(x) - Number(y);
  if (xIsNumber !== yIsNumber) return xIsNumber ? -1 : 1;
  return x.localeCompare(y, "en");
}

export interface TokenGroup {
  readonly name: string;
  readonly tokens: readonly Token[];
}

/**
 * Groups tokens by the part of the name before the last "/". Groups named in
 * `order` come first, in that order; the rest follow in data order. A group in
 * `order` without tokens is an error, so a renamed group cannot vanish silently.
 */
export function groupTokens(
  tokens: readonly Token[],
  order: readonly string[] = [],
): readonly TokenGroup[] {
  const groups = new Map<string, Token[]>();
  for (const token of tokens) {
    const name = groupOf(token.name);
    const list = groups.get(name);
    if (list === undefined) groups.set(name, [token]);
    else list.push(token);
  }
  for (const name of order) {
    if (!groups.has(name)) fail("groups", `no tokens in group "${name}"`);
  }
  const names = [
    ...order,
    ...[...groups.keys()].filter((name) => !order.includes(name)),
  ];
  return names.map((name) => ({
    name,
    tokens: [...(groups.get(name) ?? [])].sort(compareTokens),
  }));
}
