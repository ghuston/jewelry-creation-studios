import { siteConfig } from "../../site.config.ts";

/**
 * The automatic reply the contact Worker sends (docs/website-plan.md B7b), as HTML and plain text with the same words.
 * The signature (names, email, domain, tagline) and the inline colors (`contact.emailColors`) come from site.config.ts; the body below is the
 * copy to edit for each client. This module imports only the import-free config, because the Worker bundles it.
 * worker/messages.ts fills `{firstName}` and `{bookingUrl}`; the first name is the only visitor input in the email.
 */

/** The slice of site.config.ts the reply reads. A structural type, so tests can pass a fixture. */
export interface AutoReplyConfig {
  business: { name: string; tagline: string };
  owner: { name: string; role: string };
  domain: { url: string };
  contact: { siteEmail: string | null; emailColors: { green: string; ink: string; ink2: string; rust: string; line: string } };
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** "https://example.com/" becomes "example.com". */
function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/** Builds the reply content. It never throws: placeholder or null config values just show up as text (or are left out). */
export function buildAutoReply(config: AutoReplyConfig) {
  const { business, owner, domain, contact } = config;
  const c = contact.emailColors;
  const email = contact.siteEmail;
  const host = displayHost(domain.url);
  const role = `${owner.role}, ${business.name}`;
  const link = `color:${escapeHtml(c.green)};text-decoration:none;`;
  const contactLinks = [
    ...(email ? [`<a href="mailto:${escapeHtml(email)}" style="${link}">${escapeHtml(email)}</a>`] : []),
    `<a href="${escapeHtml(domain.url)}" style="${link}">${escapeHtml(host)}</a>`,
  ].join(`<span style="color:${escapeHtml(c.line)};">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`);

  return {
    subject: "We got your note. Here's what happens next.",
    greeting: "Hi {firstName},",
    greetingNoName: "Hi there,",
    paragraphs: [
      "You reached out! That's the first step, and thanks for taking it. This reply is automatic.",
      "The next reply is from a person. We read every message and write back within one business day.",
    ],
    /** "{before}{linkText}{after}": the link text is the booking link in HTML; in plain text the URL follows on its own line. */
    booking: {
      before: "Ready to make something? ",
      linkText: "Choose a design and book your workshop",
      after: ".",
    },
    paragraphsAfter: [
      "Here is how it works: you choose a design, we guide you through your sessions at the bench, and you go home wearing something you made. No experience needed.",
      "If there's more you want us to know, reply to this email. Please leave out card numbers and passwords.",
    ],
    talkSoon: "Talk soon,",
    /** Colors for the wrapper in worker/messages.ts: body text and links. */
    colors: { ink: c.ink, link: c.green },
    /** Inline styles only; `{bookingUrl}` is filled from the booking link in config. */
    signatureHtml:
      `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:${escapeHtml(c.ink)};"><tr><td style="border-left:3px solid ${escapeHtml(c.green)};padding:2px 0 2px 12px;">` +
      `<div style="font-size:15px;font-weight:bold;line-height:20px;color:${escapeHtml(c.ink)};">${escapeHtml(owner.name)}</div>` +
      `<div style="font-size:13px;line-height:18px;color:${escapeHtml(c.ink2)};">${escapeHtml(role)}</div>` +
      `<div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:14px;line-height:20px;color:${escapeHtml(c.rust)};padding-top:4px;">${escapeHtml(business.tagline)}</div>` +
      `<div style="font-size:13px;line-height:18px;padding-top:6px;">${contactLinks}</div>` +
      `<div style="font-size:13px;line-height:18px;padding-top:2px;"><a href="{bookingUrl}" style="${link}font-weight:bold;">Book a workshop &rarr;</a></div>` +
      `<div style="font-size:12px;line-height:17px;color:${escapeHtml(c.ink2)};padding-top:10px;">Changed your mind? Reply &ldquo;no thanks&rdquo; and we won&rsquo;t write again.</div>` +
      "</td></tr></table>",
    signatureText: [
      owner.name,
      role,
      business.tagline,
      email ? `${email} | ${host}` : host,
      "Book a workshop: {bookingUrl}",
      "",
      'Changed your mind? Reply "no thanks" and we won\'t write again.',
    ],
  };
}

export type AutoReply = ReturnType<typeof buildAutoReply>;

/** The reply built from the real config. */
export const autoReply = buildAutoReply(siteConfig);
