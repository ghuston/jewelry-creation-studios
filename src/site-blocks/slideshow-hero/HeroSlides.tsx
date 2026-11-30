"use client";

import { useEffect, useState } from "react";
import type { ImageFocus } from "@/blocks/schema";
import { siteBlockWords } from "@/content/site-blocks";
import { FOCUS } from "../focus";

type SlideImage = { src: string; alt: string; focus?: ImageFocus };
export type Slide = { image: SlideImage; phone?: SlideImage };

/**
 * The hero's photos. The first is in the HTML and asked for first. The others are added only once the page has loaded,
 * and the crossfade (hl-signature-slideshow in hl.css) starts only when both have arrived, so a photo that fails leaves
 * the first one standing. Only the first photo is announced; the others come and go behind it. Under reduced motion the others are never fetched. The button pauses and resumes.
 */
export function HeroSlides({ slides }: { slides: readonly Slide[] }) {
  const [rest, setRest] = useState(false);
  const [arrived, setArrived] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = arrived >= slides.length - 1;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const begin = () => setRest(true);
    if (document.readyState === "complete") {
      const timer = window.setTimeout(begin, 0);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", begin, { once: true });
    return () => window.removeEventListener("load", begin);
  }, []);

  return (
    <>
      <div className="hl-slides absolute inset-0" data-running={running ? "" : undefined} data-paused={paused ? "" : undefined}>
        {slides.map((slide, index) =>
          index > 0 && !rest ? null : (
            <picture key={slide.image.src} className="hl-slide absolute inset-0">
              {slide.phone ? <source media="(max-width: 767px)" srcSet={slide.phone.src} /> : null}
              <img
                src={slide.image.src}
                alt={slide.image.alt}
                aria-hidden={index > 0 ? "true" : undefined}
                width={1800}
                height={1200}
                fetchPriority={index === 0 ? "high" : "low"}
                onLoad={index === 0 ? undefined : () => setArrived((count) => count + 1)}
                className={`size-full object-cover ${FOCUS[slide.image.focus ?? "center"]}`}
              />
            </picture>
          ),
        )}
      </div>
      <div aria-hidden="true" className="hl-hero-veil absolute inset-0" />
      {running ? (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? siteBlockWords.playPhotos : siteBlockWords.pausePhotos}
          className="hl-slides-toggle absolute right-5.5 top-5.5 z-10 grid size-11 cursor-pointer place-items-center border border-white/40 bg-dark/80 text-white focus-visible:-outline-offset-4 focus-visible:outline-white md:right-6.5"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
            <path d={paused ? "M8 5l11 7-11 7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
          </svg>
        </button>
      ) : null}
    </>
  );
}
