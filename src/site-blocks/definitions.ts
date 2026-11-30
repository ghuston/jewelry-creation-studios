// This site's own blocks. See README.md in this folder. The template ships this list empty and never changes it, so a
// template update leaves the site's blocks alone.
import type { AnyBlockDefinition } from "../blocks/schema.ts";
import { closingPhotoDefinition } from "./closing-photo/definition.ts";
import { factsRowDefinition } from "./facts-row/definition.ts";
import { featureDefinition } from "./feature/definition.ts";
import { imageTilesDefinition } from "./image-tiles/definition.ts";
import { photoBandDefinition } from "./photo-band/definition.ts";
import { questionsDefinition } from "./questions/definition.ts";
import { slideshowHeroDefinition } from "./slideshow-hero/definition.ts";
import { statementDefinition } from "./statement/definition.ts";
import { stepColumnsDefinition } from "./step-columns/definition.ts";

export const siteBlocks: AnyBlockDefinition[] = [
  slideshowHeroDefinition,
  factsRowDefinition,
  statementDefinition,
  featureDefinition,
  stepColumnsDefinition,
  imageTilesDefinition,
  photoBandDefinition,
  questionsDefinition,
  closingPhotoDefinition,
];
