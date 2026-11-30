// No imports on purpose: Node's test runner loads this file directly (src/lib/organization-jsonld.test.ts).
// src/lib/site-organization.ts feeds it from the site settings.

export type OrganizationJsonLdInput = {
  name?: string | null;
  /** Site origin, no path. */
  url?: string | null;
  description?: string | null;
  email?: string | null;
  /** Site-relative path to the logo, such as "/brand/logo.png". */
  logoPath?: string | null;
  founderName?: string | null;
  founderJobTitle?: string | null;
  /** The public phone number, as the site shows it. */
  telephone?: string | null;
  /** The postal address lines, street first and "City, ST 12345" last, as the site shows them. */
  addressLines?: readonly string[] | null;
};

export type PostalAddressJsonLd = {
  "@type": "PostalAddress";
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
};

export type OrganizationJsonLd = {
  "@context": "https://schema.org";
  "@type": "Organization" | "LocalBusiness";
  "@id": string;
  name: string;
  url: string;
  logo?: string;
  description?: string;
  email?: string;
  telephone?: string;
  address?: PostalAddressJsonLd;
  founder?: { "@type": "Person"; name: string; jobTitle?: string };
};

/** A value is usable when it is a non-empty string with no [[placeholder]] in it. */
function usable(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "" && !value.includes("[[");
}

const CITY_LINE = /^(.+?),\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/;

/** A US address from the site's lines, or null when they do not read as street plus "City, ST 12345". */
function postalAddress(lines: readonly string[] | null | undefined): PostalAddressJsonLd | null {
  if (!Array.isArray(lines)) return null;
  const clean = lines.filter((line): line is string => usable(line)).map((line) => line.trim());
  if (clean.length < 2) return null;
  const match = CITY_LINE.exec(clean[clean.length - 1] ?? "");
  if (!match) return null;
  return {
    "@type": "PostalAddress",
    streetAddress: clean.slice(0, -1).join(", "),
    addressLocality: (match[1] ?? "").trim(),
    addressRegion: (match[2] ?? "").toUpperCase(),
    postalCode: match[3] ?? "",
  };
}

/**
 * Pure builder: plain strings in, a schema.org Organization out. Any field that is empty or still a placeholder is
 * left out. Returns null when the name or the URL is not usable, so the page renders no script at all.
 */
export function buildOrganizationJsonLd(input: OrganizationJsonLdInput): OrganizationJsonLd | null {
  const { name, description, email, logoPath, founderName, founderJobTitle, telephone, addressLines } = input;
  const rawUrl = input.url;
  if (!usable(name) || !usable(rawUrl)) return null;
  const url = rawUrl.trim().replace(/\/+$/, "");
  if (!/^https?:\/\/[^/\s]+/.test(url)) return null;

  const data: OrganizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${url}/#organization`,
    name: name.trim(),
    url,
  };
  if (usable(logoPath) && logoPath.trim().startsWith("/")) data.logo = `${url}${logoPath.trim()}`;
  if (usable(description)) data.description = description.trim();
  if (usable(email)) data.email = email.trim();
  if (usable(telephone)) data.telephone = telephone.trim();
  const address = postalAddress(addressLines);
  if (address) {
    data["@type"] = "LocalBusiness";
    data.address = address;
  }
  if (usable(founderName)) {
    data.founder = { "@type": "Person", name: founderName.trim() };
    if (usable(founderJobTitle)) data.founder.jobTitle = founderJobTitle.trim();
  }
  return data;
}
