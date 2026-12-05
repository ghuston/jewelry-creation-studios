// npm run check:prices [-- <export.csv>]: every amount in src/content/pricing.json must equal Christian's Airtable export
// to the cent, except the deliberate entries in docs/catalog-price-overrides.json. Run by hand after an import or a
// price edit (the export is not in git: it holds customer names, so CI cannot run this). docs/catalog-import.md says more.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseCsvTable } from "./catalog-csv.mjs";

export const DEFAULT_EXPORT = "incoming/airtable/Rings-Export-2026-12-02.csv";
export const PRICING_PATH = "src/content/pricing.json";
export const OVERRIDES_PATH = "docs/catalog-price-overrides.json";

/** The export column that holds each "<group>/<choice>" amount. */
export const COLUMNS = {
  "metal/14k-gold": "Cost-14K",
  "metal/18k-gold": "Cost-18K",
  "metal/10k-gold": "Cost-10K",
  "metal/sterling-silver": "Cost-SILV",
  "stones/lab-grown-diamonds": "C-Lab",
  "stones/natural-diamonds": "C-Nat",
  "stones/cubic-zirconia": "C-CZ",
};

const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Whole cents from "$1,714.94" or 1714.94; null when the text is not money. */
export function cents(value) {
  const text = String(value).replace(/[$\s,]/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

/**
 * The export's rows by site slug. A design code used on more than one row gets " - 1", " - 2" in row order, as the
 * import named them (slug "r-01-1", "r-01-2"). Rows without a name are skipped.
 */
export function exportBySlug(rows) {
  const counts = new Map();
  for (const row of rows) {
    const name = (row.values["Name"] ?? "").trim();
    if (name !== "") counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const seen = new Map();
  const out = new Map();
  for (const row of rows) {
    const name = (row.values["Name"] ?? "").trim();
    if (name === "") continue;
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    const slug = (counts.get(name) ?? 0) > 1 ? slugOf(`${name} ${n}`) : slugOf(name);
    out.set(slug, { line: row.line, name, values: row.values });
  }
  return out;
}

/**
 * Compares every amount in the pricing table with the export. Returns the number of amounts checked, the differences
 * (each a line of text), the overrides that matched, and the export designs with no amounts on the site (for the report).
 */
export function comparePrices({ rows, pricing, overrides }) {
  const byslug = exportBySlug(rows);
  const wanted = new Map(overrides.map((o) => [`${o.slug}/${o.group}/${o.choice}`, o]));
  const used = new Set();
  const differences = [];
  let checked = 0;
  for (const [slug, groups] of Object.entries(pricing.amounts ?? {})) {
    const row = byslug.get(slug);
    if (row === undefined) {
      differences.push(`${slug}: not in the export`);
      continue;
    }
    for (const [group, choices] of Object.entries(groups)) {
      for (const [choice, amount] of Object.entries(choices)) {
        const key = `${group}/${choice}`;
        const column = COLUMNS[key];
        if (column === undefined) {
          differences.push(`${slug} ${key}: no export column for this choice`);
          continue;
        }
        checked += 1;
        const site = cents(amount);
        const override = wanted.get(`${slug}/${key}`);
        if (override !== undefined) {
          used.add(`${slug}/${key}`);
          if (site !== cents(override.amount)) differences.push(`${slug} ${key}: site ${amount}, override says ${override.amount}`);
          continue;
        }
        const exported = cents(row.values[column] ?? "");
        // The cell's text is never printed: the export holds customer names, and a shifted column could put one here.
        if (exported === null) differences.push(`${slug} ${key}: the export's ${column} on line ${row.line} is not an amount`);
        else if (site !== exported) differences.push(`${slug} ${key}: site ${amount}, export ${(exported / 100).toFixed(2)} (${column}, line ${row.line})`);
      }
    }
  }
  for (const key of wanted.keys()) if (!used.has(key)) differences.push(`override ${key}: no such amount on the site`);
  const notOnSite = [...byslug.entries()].filter(([slug]) => !Object.hasOwn(pricing.amounts ?? {}, slug)).map(([, row]) => `${row.name} (line ${row.line})`);
  return { checked, differences, overridesUsed: used.size, notOnSite };
}

function main(argv) {
  const exportPath = argv[0] ?? DEFAULT_EXPORT;
  const rows = parseCsvTable(readFileSync(exportPath, "utf8")).rows;
  const pricing = JSON.parse(readFileSync(PRICING_PATH, "utf8"));
  const { overrides } = JSON.parse(readFileSync(OVERRIDES_PATH, "utf8"));
  const result = comparePrices({ rows, pricing, overrides });
  const designs = Object.keys(pricing.amounts ?? {}).length;
  console.log(`Checked ${result.checked} amounts on ${designs} designs against ${exportPath}.`);
  console.log(`Overrides applied: ${result.overridesUsed} of ${overrides.length} (${OVERRIDES_PATH}).`);
  console.log(`Export designs not on the site (held back or hidden): ${result.notOnSite.length}${result.notOnSite.length ? `: ${result.notOnSite.join(", ")}` : ""}.`);
  if (result.differences.length === 0) {
    console.log("Every amount matches the export to the cent.");
    return 0;
  }
  console.log(`\n${result.differences.length} difference(s):`);
  for (const line of result.differences) console.log(`  - ${line}`);
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
