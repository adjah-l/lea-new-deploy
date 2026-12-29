# Design pass: speaker pages

Checklist for a later pass on the three speaking pages and the pages they sit next to. Written after the December 2026 consistency pass.

## Shared tokens and components

These pages do not use a separate stylesheet. They repeat the speaking page and the article pages.

- Background `#0C0A09`, text `#E8E1D6`, display `#F4EEE4`, lede `#DCD4C8`, prose `#D8D0C4`, row copy `#B7AFA3`, meta `#8A8279`, copyright `#6E675E`, accent `#C7433C`.
- Type: Schibsted Grotesk for body, Big Shoulders Display 900 for the H1, JetBrains Mono for eyebrows, numbers, and the invite line.
- Header: fixed bar, caret, name, cross, MBA MEd MDiv, Invite, View work, menu button. Same markup as `/speaking`.
- Menu: the same 11 items as the rest of the site (Home through About). Speaking engagements is the current section, in the accent color, and it stays a link. Copyright sits in the menu, as on `/speaking` and the articles.
- Mobile nav: `/assets/mobile-nav.css`. The menu uses `inset: 0` and `z-index: 30` so that file's rules apply.
- Sections: red mono label with a hairline, then either a prose block or a four-column row (`52px`, title, description, format). Rows link the way signature talks do.
- Buttons: text links, `Invite Lawrence →`, plus "Response within 2 business days". No filled button.
- Focus: `a:focus-visible` and `button:focus-visible` use a 2px `#C7433C` outline. The same rule is on `/speaking`.

## Page by page

### Dallas loneliness and belonging

`/speaking/dallas-loneliness-belonging`

- Hero: eyebrow "Speaking engagements", H1 "Dallas loneliness and belonging", short lede, invite column.
- Sections: talks from the speaking page (Sleeping Giant, Building a Life, Finding Friendship, 5C Friendship), who it is for, Dallas address, on the record, FAQ, the other two pages, request a date.
- Booking path: every talk row and both invite lines go to `/request`.

### Christian relationships

`/speaking/christian-relationships`

- Hero states licensed and ordained minister, certified marriage counselor, and Founder and CEO.
- Sections: four messages (three talks plus The 100 Marriage), congregations and counseling, Dallas, credentials and the book, FAQ, the other pages, request a date.
- Booking path: talk rows go to `/request`. The 100 Marriage row goes to `/the100marriagebook`. Counseling link goes to counseling.lawrenceadjah.com.

### Social infrastructure and community building

`/speaking/social-infrastructure`

- Hero states Founder and CEO and points at the projects page.
- Sections: 5C Mutual Care Methodology, the Social Infrastructure Initiative, the loneliness keynotes, advising and consulting, who it is for, Dallas, on the record, FAQ, the other pages, request a date.
- Booking path: consulting row and both invite lines go to `/request`. The initiative row goes to `/partner`. The 5C row goes to the Family Dinner Foundation framework page.

## Screenshot checkpoints

Desktop is about 1440 wide. Mobile is 375 wide. Capture the full page, not only the hero.

- Hero: one H1, red eyebrow, hairline, lede on the left, invite line on the right. On a phone the invite line stacks under the lede and the credential line in the header hides.
- Rows: four columns on desktop. On a phone the description and the format sit under the title, and nothing scrolls sideways.
- Header: name, Invite, View work, and the menu button stay on screen while the page scrolls. Open the menu and confirm all 11 destinations, then Close and Escape.
- `/speaking`: focused pages, logo walls, signature talks, and ways to work together. No empty band where the date ticker was.
- Homepage: the Dallas line, the time, and the Strength to Strength link sit near the bottom edge. No empty strip under them. Check a phone height as well as desktop.
- Footer: copyright is inside the menu, not a second bar under the page.

## Accessibility checks

- One H1, then H2 section labels, then H3 for talk titles and questions. No skipped level.
- Logo alt text is "Lawrence E. Adjah". Institution and partner logos on `/speaking` keep their own alt text.
- Tab from the top of a speaker page. The first stop shows a red outline. The menu button does too.
- Contrast on `#0C0A09`: `#F4EEE4` 17.1, `#DCD4C8` 13.5, `#D8D0C4` 12.9, `#B7AFA3` 9.1, `#8A8279` 5.2. Those pass WCAG AA for body text. `#C7433C` is about 4.0, under 4.5 for small text, and it is the site accent. `#6E675E` is about 3.5 and is only the menu copyright, same as the rest of the site.
- Menu: 11 links, focus moves to Close on open and back to the button on close. Escape closes it.

## Copy rules

- No em dashes.
- Use only facts already published on this site.
- Keep the words "Founder and CEO" exactly.
- Do not add or expand: 50,000 people and 40 cities, "one of the world's largest", "only synchronous live prayer platform", bestseller and #1 release, Fortune 500, 5C licensing, and unlinked Ebony, Essence, Miami Herald, or "nationally syndicated" mentions.
- iToro is out of public beta. Describe it as "a voice-first global prayer platform and community" and link it to https://itoro-app.com. Do not call it a free prayer app, do not give user numbers, and do not use "instantly" or "first app" claims. mbio stays in public beta.
- If iToro reach is mentioned, use "reaching ~300 cities, 40 countries, 6 continents, and growing". Never give user numbers.
- The 5C Mutual Care Methodology may be named the way the projects page and the about page already name it. Do not add a licensing claim.
- Press names on these pages are only outlets that already have an article link.

## Open ideas not done here

- The header, menu, and mobile rules are still copied into each HTML file. A shared partial would stop them drifting.
- Other interior pages still have `padding-bottom: 52px` from the old ticker, and many mobile selectors still say `0px`, so they do not match the inline `0` and the grids may not collapse. This pass fixed that on the homepage and `/speaking` only.
- The partner page still runs its own marquee (50,000, 40 cities, 3 continents).
- Narrowing the same claims where they already appear on the about page, the homepage, the partner page, and the press page.
- Putting the three topics into the global menu. They stay on `/speaking` and on each other so the menu stays the 11-item set.
- A sitewide focus ring. It is on these three pages and on `/speaking`.
- Repeating the institution and partner logo walls on the topic pages.
- An iToro line. It is not on these pages.
- Lifting the accent red and the copyright gray up to AA for small text, as a sitewide token change.
