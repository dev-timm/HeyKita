// The 18 Figma text styles, written by hand from the owner's list (the Typography
// documentation page in Figma, Desktop values). Text styles are not part of the
// variables export, so they are not in tokens.json.
//
// Each entry names its tokens by their Figma names. The Typography page looks every
// token up, so a renamed or missing token stops the page with an error.

export interface TextStyle {
  /** The Figma style name, e.g. "Headings/H1". */
  readonly name: string;
  /** The Semantic / Typography group, e.g. "h1" or "paragraph md". */
  readonly size: string;
  /** The Primitives font weight, e.g. "font weight/black". */
  readonly weight: string;
  /** The Primitives font family. */
  readonly family: string;
  /** The Link styles add an underline (a CSS keyword; there is no token for it). */
  readonly underline: boolean;
}

function style(
  name: string,
  size: string,
  weight: string,
  family: "Headings" | "Body",
  underline = false,
): TextStyle {
  return {
    name,
    size,
    weight: `font weight/${weight}`,
    family: `font family/${family}`,
    underline,
  };
}

export const TEXT_STYLES: readonly TextStyle[] = [
  style("Headings/H1", "h1", "black", "Headings"),
  style("Headings/H2", "h2", "bold", "Headings"),
  style("Headings/H3", "h3", "bold", "Headings"),
  style("Headings/H4", "h4", "bold", "Headings"),
  style("Headings/H5", "h5", "bold", "Headings"),
  style("Headings/H6", "h6", "bold", "Headings"),
  style("Body/lg", "paragraph lg", "medium", "Body"),
  style("Body/lg-semibold", "paragraph lg", "semi bold", "Body"),
  style("Body/lg-link", "paragraph lg", "medium", "Body", true),
  style("Body/md", "paragraph md", "medium", "Body"),
  style("Body/md-semibold", "paragraph md", "semi bold", "Body"),
  style("Body/md-link", "paragraph md", "medium", "Body", true),
  style("Body/sm", "paragraph sm", "medium", "Body"),
  style("Body/sm-semibold", "paragraph sm", "semi bold", "Body"),
  style("Body/sm-link", "paragraph sm", "medium", "Body", true),
  style("Body/xsm", "paragraph xsm", "medium", "Body"),
  style("Body/xsm-semibold", "paragraph xsm", "semi bold", "Body"),
  style("Body/xsm-link", "paragraph xsm", "medium", "Body", true),
];
