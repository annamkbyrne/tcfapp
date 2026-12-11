# Government grant scams (FTC)

Source: https://consumer.ftc.gov/articles/government-grant-scams (fetched 2026-12-11)

## The FTC's points, quoted or close to the text
- "Offers of free money from government grants are scams."
- **How scammers reach people:** online ads for fake grants, calls with spoofed caller ID that looks like a government agency, and texts, emails or social-media messages saying "you might qualify for free money".
- **Scammers try to look official.** They pretend to be a real agency, or they invent one, "like the Federal Grants Administration, which doesn't exist."
- **Scammers ask for information or money.** They ask for a Social Security number to check whether you "qualify" (you will), then for bank details, or for up-front fees paid by gift card, cash reload card, wire transfer or cryptocurrency. "That's always a scam."
- **The government won't get in touch out of the blue about grants.** "Real government grants require an application, and they're always for a very specific purpose."
- "Don't pay for a list of government grants — and don't pay any up-front fees. The only place to find a list of all available federal grants is at grants.gov. And that list is free."
- **Where to report:** ReportFraud.ftc.gov.

## What this means for Fanm (our application)
These become the scam signals in `examples/01-resource-screen`. A resource is **rejected** if it:
1. Charges an application, processing or "release" fee, or sells a list of grants.
2. Asks for payment by gift card, wire, crypto or a cash reload card.
3. Claims to be a government program while its URL is not on `.gov` or `.mil`.
4. Promises approval ("guaranteed", "you qualify", "free money").
5. Asks for an SSN or bank details just to check eligibility.

A resource is **held for review** if it reached us through an unsolicited message, or it names an agency we cannot find on a `.gov` site.

The member-facing safety copy should point to grants.gov ("free, and the only full list of federal grants") and ReportFraud.ftc.gov.
