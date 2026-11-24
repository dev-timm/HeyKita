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
