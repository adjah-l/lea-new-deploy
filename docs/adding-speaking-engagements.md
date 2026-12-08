# Adding a speaking engagement

Confirmed engagements, virtual or in person, show in the homepage ticker and in the Upcoming list on `/speaking`. Both read `data/engagements.json` in the browser. There is no build step. An engagement leaves both places on its own once its `end` instant has passed.

## 1. Add the engagement to the data file

Open `data/engagements.json` and add one object to the `engagements` array.

| Field | What to put |
|---|---|
| `title` | Event name, as the host publishes it. |
| `role` | Lawrence's role at that event. Example: `Spotlight Speaker`. |
| `talk` | The talk or workshop title. |
| `start` | ISO 8601 start with a numeric offset. Example: `2027-02-06T09:45:00-05:00`. February is Eastern Standard Time (`-05:00`). March through November dates that fall in daylight time use `-04:00`. |
| `end` | ISO 8601 end with the same kind of offset. The ticker and the Upcoming list hide the engagement once this instant has passed. Use the end of his session. |
| `timezone` | `America/New_York`. |
| `displayDate` | The day as it should read. Example: `Saturday, February 6, 2027`. |
| `displayTime` | Clock time in ET, with CT in parentheses. Example: `9:45 AM ET (8:45 AM CT)`. A range uses the word "to". Example: `10:15 to 11:45 AM ET (9:15 to 10:45 AM CT)`. |
| `format` | `virtual` or `in person`. |
| `venue` | Room or building. Leave `""` for a virtual event. |
| `city` | City and state. Leave `""` for a virtual event. |
| `officialUrl` | The event's official public page, `https://` only. Leave `""` if there is no public page. Never put a Zoom, Google Meet, Teams, or Webex link here. Those are ignored and the ticker uses the on-site page instead. |
| `slug` | Short name for the on-site page, lowercase with hyphens. Example: `nbpc-2027`. The page is `/speaking/events/<slug>`. |
| `speakerGraphic` | `""` until a graphic exists. Then a site path such as `/assets/nbpc-2027-speaker.png`. Only paths under `/assets/` are shown. |
| `session` | Optional. Example: `Concurrent Session D`. |
| `duration` | Optional. Example: `15 minutes plus Q&A`. |
| `organizer` | The host, as named on the official page. |

Write the visible sentences from facts Lawrence has confirmed or from the official page. Do not invent claims. Where his title appears, it stays exactly `Founder and CEO`. Do not use em dashes. Use commas, periods, and the word "to".

## 2. Where the ticker link goes

The ticker uses `officialUrl` when that value is a public `https://` page. If `officialUrl` is empty, or if it is a private meeting link, the ticker links to `/speaking/events/<slug>`.

The Upcoming list on `/speaking` links to the on-site page when `slug` is set.

## 3. On-site page, when you need one

Create the page when there is no official public URL, and also when the official page does not carry his session (the talk title, the time, or a speaker graphic). Match the layout of `/speaking/dallas-loneliness-belonging`.

1. Add `speaking-events-<slug>.html` at the repository root.
2. Set `rel="canonical"` to `https://lawrenceadjah.com/speaking/events/<slug>`.
3. Add both redirect lines to `_redirects`, next to the other speaking routes:

```
/speaking/events/<slug>    /speaking-events-<slug>.html    200
/speaking-events-<slug>.html    /speaking/events/<slug>    301!
```

4. Add Event JSON-LD in the page head. Include `name`, `startDate` (with the offset), `endDate`, `eventAttendanceMode`, `location`, `organizer`, and `performer` with the name `Lawrence E. Adjah`. Virtual events use `https://schema.org/OnlineEventAttendanceMode` and a `VirtualLocation` whose `url` is the official public page. In-person events use `https://schema.org/OfflineEventAttendanceMode` and a `Place` with a `PostalAddress`. Do not put a private meeting link in `location.url`.
5. To hold a speaker graphic, add `<figure class="la-graphic" id="la-speaker-graphic">` and call `laEngagements.fillGraphic("<slug>", document.getElementById("la-speaker-graphic"))`. While `speakerGraphic` is empty, the figure stays on the placeholder "Not yet available".
6. Add the new URL to the fallback link lists in `index.html` and `speaking.html`, so the link is still in the page if the runtime does not mount.
7. Add a line for the page in `llms.txt`.

## 4. Sitemap

From the repository root, after the new HTML file is saved:

```sh
python3 tools/build-sitemap.py
```

Commit `sitemap.xml` with the rest. `lastmod` is the date of the last commit that touched the file, so run the script again after that commit if you need the new date recorded.

## 5. Check it locally

```sh
python3 -m http.server 8899
```

Open `http://localhost:8899/`. The ticker sits on the bottom edge of the homepage. Each item is a link. It pauses on hover and on keyboard focus. With past `end` values, those items are absent and the bar is not rendered, so the homepage does not keep an empty strip.
