// CONTACT's pictures. The page loads this module lazily once its own content is up (`src/pages/contact.ts`); the
// contract is `./art-contract.ts`.
import type { ContactArt, ContactChannel } from './art-contract';

export function mountContactArt(_channels: ContactChannel[]): ContactArt | null {
  return null;
}
