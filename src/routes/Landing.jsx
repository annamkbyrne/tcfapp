import { common } from '../lib/copy/index.js';
import { usePage } from '../components/usePage.js';
import { Hero, HowItWorks, VerifiedPrograms } from '../features/landing/sections-a.jsx';
import { WhatYouGet } from '../features/landing/sections-b.jsx';
import { Pricing } from '../features/landing/sections-c.jsx';
import { Closing, Faq, Letter } from '../features/landing/sections-d.jsx';

/** The landing page: nine sections (the ninth, the footer, is shared chrome). */
export default function Landing() {
  usePage(common.titles.landing);
  return (
    <main id="main" tabIndex={-1}>
      <Hero />
      <HowItWorks />
      <VerifiedPrograms />
      <WhatYouGet />
      <Pricing />
      <Faq />
      <Letter />
      <Closing />
    </main>
  );
}
