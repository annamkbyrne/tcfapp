# Apple HIG: Writing

Source: https://developer.apple.com/design/human-interface-guidelines/writing (fetched 2026-12-11)

## Getting started (quoted or close to the text)
- **Determine your app's voice.** "Create a list of common terms, and reference that list to keep your language consistent."
- **Match your tone to the context.** Be straightforward when someone hits an error or is making a payment, and lighter when they reach a goal.
- **Be clear.** "Check each word to be sure it needs to be there. If you can use fewer words, do so. When in doubt, read your writing out loud."
- **Write for everyone.** "Choose simple, plain language and write with accessibility and localization in mind, avoiding jargon and gendered terminology."

## Best practices
- **Consider each screen's purpose.** "Put the most important information first." If a screen holds more than one idea, consider splitting it across screens.
- **Be action oriented.** "When labeling buttons and links, it's almost always best to use a verb." "Send" works better than "Let's do it!" Avoid "Click here"; use descriptive link text instead, which "is especially important for people using screen readers".
- **Build language patterns,** and pick a capitalisation style for each element type, then apply it everywhere. "Title case is generally considered formal, while sentence case is more casual."
- **Multi-step flows:** start with something like "Get Started", use "Continue" or "Next" consistently, and finish with "Done".
- **Use possessive pronouns sparingly.** "Favorites" says the same as "Your Favorites". "Avoid using *we* altogether because it may be unclear who the 'we' in question refers to … 'We're having trouble loading this content.' Something like 'Unable to load content' is much clearer."
- **Write for the device.** Don't say "click" on a touch device where you mean "tap".
- **Empty states:** "Provide clear next steps on any blank screens." Guide people to an action, with a button or link if possible, and don't put crucial information in a state that can disappear.
- **Error messages:** show them "as close to the problem as possible, avoid blame, and be clear about what someone can do to fix it." "'That password is too short' isn't as helpful as 'Choose a password with at least 8 characters.'" "Interjections like 'oops!' or 'uh-oh' are typically unnecessary and can sound insincere."
- **Settings:** describe what a setting does when it is on. To send someone to a setting, link to it rather than describing where it is.
- **Text fields:** label every field and use hint text for the format ("name@example.com"). Show errors next to the field and tell people how to get it right: "'Use only letters for your name' is better than 'Don't use numbers or symbols.' Avoid robotic error messages … like 'Invalid name.'"

## Fanm application
- In the Fanm voice, "we" may appear in brand copy where it clearly means The Fanm Collective, but **never in errors or system messages** (the HIG rule).
- Buttons are verbs in sentence case ("See my results", "Save profile"). Links describe where they go.
- Use "tap" or a neutral verb ("choose", "select") and never "click".
