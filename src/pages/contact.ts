import { mountContact } from '../contact/mount';
import { startPage } from '../shell/page';

// (the page itself is src/contact/mount.ts: ABOUT's film mounts the same one in its own document)
startPage('contact', ({ site }) => { mountContact(site); });
