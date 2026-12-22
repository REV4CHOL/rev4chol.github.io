// ABOUT's pictures. The page loads this module lazily once its own content is up (`src/pages/about.ts`); the
// contract is `./art-contract.ts`.
import type { AboutArt } from './art-contract';

export function mountAboutArt(): AboutArt | null {
  return null;
}
