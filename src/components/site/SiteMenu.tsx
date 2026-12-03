"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { HlLink } from "@/components/hl/HlLink";
import { menuLabel } from "@/content/nav";
import { siteChrome } from "@/content/site-chrome";
import { CartMenuItem } from "./CartCount";
import type { MenuItem } from "@/lib/pages";

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The "Menu" button and the panel it opens under the header, at every width. A disclosure, not a dialog: the panel is
 * inert while closed, Escape closes it and returns focus to the button, and it closes when the page changes, when focus
 * moves past it or on a press outside it.
 */
export function SiteMenu({ items }: { items: readonly MenuItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [shownAt, setShownAt] = useState(pathname);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // The page changed (a link, Back or Forward): close for good, so coming back never finds it open.
  if (shownAt !== pathname) {
    setShownAt(pathname);
    setOpen(false);
  }
  const menuOpen = open && shownAt === pathname;

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [menuOpen]);

  function onBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !rootRef.current?.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <div ref={rootRef} className="contents" onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={menuOpen}
        aria-controls="site-menu"
        onClick={() => setOpen(!menuOpen)}
        className="hl-menu-button -ml-2.5 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-3 justify-self-start px-2.5 font-ui text-bar font-medium text-ink md:-ml-0 md:px-0"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
        <span className="sr-only md:not-sr-only">
          <span className="hl-u">{menuLabel}</span>
        </span>
      </button>

      <nav
        id="site-menu"
        aria-label={siteChrome.menuPanelLabel}
        data-open={menuOpen}
        inert={!menuOpen}
        className="panel hl-menu absolute inset-x-0 top-full"
      >
        <div className="panel-inner bg-white">
          <ul role="list" className="mx-auto grid max-w-page gap-x-14 px-5.5 pb-8 pt-3 md:grid-cols-2 md:px-14 md:pb-14 md:pt-8">
            {items.map((item) => (
              <li key={item.href} className="border-b border-hairline">
                <HlLink
                  href={item.href}
                  aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                  className="flex min-h-14 items-center py-2 font-display text-menu text-ink"
                  onClick={() => {
                    setOpen(false);
                    // A link to this page goes nowhere, so focus would be left on a link that just became inert.
                    if (item.href === pathname) buttonRef.current?.focus();
                  }}
                >
                  <span className="hl-u">{item.label}</span>
                </HlLink>
              </li>
            ))}
            <CartMenuItem onFollow={() => setOpen(false)} />
          </ul>
        </div>
      </nav>
    </div>
  );
}
