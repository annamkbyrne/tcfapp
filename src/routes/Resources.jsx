import { common } from '../lib/copy/index.js';

// Phase 1 shell. The UI lands in phase 2, once the copy and styles are in.
export default function Resources() {
  return (
    <main id="main">
      <h1 className="sr-only">{common.brand.name}</h1>
    </main>
  );
}
