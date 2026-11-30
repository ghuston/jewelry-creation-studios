// The components for this site's own blocks, keyed by block type. See README.md in this folder.
import type { BlockComponent } from "@/blocks/types";
import { ClosingPhotoBlock } from "./closing-photo/ClosingPhotoBlock";
import { FactsRowBlock } from "./facts-row/FactsRowBlock";
import { FeatureBlock } from "./feature/FeatureBlock";
import { ImageTilesBlock } from "./image-tiles/ImageTilesBlock";
import { PhotoBandBlock } from "./photo-band/PhotoBandBlock";
import { QuestionsBlock } from "./questions/QuestionsBlock";
import { SlideshowHeroBlock } from "./slideshow-hero/SlideshowHeroBlock";
import { StatementBlock } from "./statement/StatementBlock";
import { StepColumnsBlock } from "./step-columns/StepColumnsBlock";

export const siteBlockComponents: Record<string, BlockComponent> = {
  "slideshow-hero": SlideshowHeroBlock,
  "facts-row": FactsRowBlock,
  statement: StatementBlock,
  feature: FeatureBlock,
  "step-columns": StepColumnsBlock,
  "image-tiles": ImageTilesBlock,
  "photo-band": PhotoBandBlock,
  questions: QuestionsBlock,
  "closing-photo": ClosingPhotoBlock,
};
