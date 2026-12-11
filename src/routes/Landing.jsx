import { useEffect, useRef } from 'react';
import { common } from '../lib/copy/index.js';
import { Footer, Header, JoinBar } from '../features/landing/chrome.jsx';
import { AtAGlance, Hero, HowItWorks, ScorecardBand, SoundFamiliar, Ticker, WhichOne } from '../features/landing/sections-a.jsx';
import { GiverSpotlight, Partners, Path, SampleStories, WhatYouGet } from '../features/landing/sections-b.jsx';
import { Calculator, Pricing } from '../features/landing/sections-c.jsx';
import { Closing, Faq, Letter, PartnersInvestors } from '../features/landing/sections-d.jsx';

/** The landing page: the 20 sections of PRD Part VII section 2, in order. */
export default function Landing() {
  const main = useRef(null);
  useEffect(() => { document.title = common.brand.name; }, []);
  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); main.current?.scrollIntoView(); }}>{common.a11y.skipToContent}</a>
      <Header />
      <main id="main" ref={main} tabIndex={-1}>
        <Hero />
        <AtAGlance />
        <Ticker />
        <SoundFamiliar />
        <HowItWorks />
        <ScorecardBand />
        <WhichOne />
        <WhatYouGet />
        <Path />
        <GiverSpotlight />
        <SampleStories />
        <Partners />
        <Pricing />
        <Calculator />
        <Letter />
        <Faq />
        <PartnersInvestors />
        <Closing />
      </main>
      <Footer />
      <JoinBar />
    </>
  );
}
