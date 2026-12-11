# Plain language: W3C WAI and digital.gov

Sources (fetched 2026-12-11):
- W3C WAI, *Writing for Web Accessibility*: https://www.w3.org/WAI/tips/writing/
- digital.gov (GSA), *Writing for understanding*: https://digital.gov/guides/plain-language/writing

## W3C WAI tips (quoted or close to the text)
- **Page titles** must be informative and unique. Put the page name before the organisation name, and include the current step in a multi-step process (e.g. "Question 3 of 8 – Scorecard – The Fanm Collective").
- **Headings:** "Use short headings to group related paragraphs and clearly describe the sections."
- **Link text** should describe the target. "Avoid using ambiguous link text, such as 'click here' or 'read more'." Say the file type and size, e.g. "Proposal Documents (RTF, 20MB)".
- **Alt text** gives "the information or function of the image". Decorative images need none.
- **Instructions and errors** must be "clear, easy to understand, and avoid unnecessarily technical language. Describe input requirements, such as date formats."
- **Clear and concise:** use short, clear sentences and paragraphs, avoid unnecessarily complex words, "Expand acronyms on first use", consider a glossary, and use lists.

## digital.gov plain language (quoted or close to the text)
- Content is easier to understand with "shorter words, short sections, active voice, present tense".
- **Active voice:** "Active voice makes it clear who should do what." Not "It must be done," but "You must do it."
  - Passive sentences usually have a form of "to be" (are, was, were, could be, have been) plus a past participle (generally "-ed").
- **Present tense** "makes your writing simpler, more direct, and more forceful."
- **Avoid hidden verbs:** say "We analyze data", not "We conduct an analysis of the data".
  - Watch for nouns ending in -ment, -tion, -sion or -ance that are paired with achieve, effect, give, have, make, reach or take.

## Fanm application (used by `examples/01-copy-lint`)
- At most 25 words per sentence in product copy.
- Warn on likely passive voice (`is|are|was|were|be|been` followed by a word ending in -ed).
- Warn on hidden-verb phrases: "make a decision", "provide assistance", "conduct a review", "submit an application".
- Fail on "click here", "read more" and bare "learn more" as link text.
- Expand acronyms on first use per screen: "Small Business Administration (SBA)", "Community Development Financial Institution (CDFI)".
