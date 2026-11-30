# Strength to Strength in five languages

The Strength to Strength pages speak English (the source), Spanish, French, Italian and Brazilian
Portuguese. It follows the approach used on itoro-app.com. English pages stay where they are. Each
translated page is generated into `/es/`, `/fr/`, `/it/` and `/pt/` from the English page and one
dictionary per language in `dict/<lang>.json`, keyed by the exact English string.

## How a visitor gets their language

`/assets/s2s/lang.js` runs first on every Strength to Strength page.

1. `?lang=es` in the address chooses that language and saves it.
2. Otherwise the saved choice (`s2s_lang` cookie, one year) applies.
3. Otherwise the browser's language list decides: the first of English, Spanish, French, Italian or
   Portuguese that appears in it.
4. Otherwise English.

Detection only moves a visitor from an English address. A translated address (`/es/s2s`) always shows
that language, so a shared link opens as sent. The switch in the header (floating on phones) saves the
choice. The query string and fragment travel with the visitor, so a hub link with its token keeps working.

## The intake

The questions live in `assets/s2s/intake-fields.js`. A person reads them in their language and the
answers are submitted in English, so the practice file and the Google Sheet stay in one language.
The form's first field, "Language for your emails and materials", starts on the page's language and is
sent as `lang`. The counseling app saves it on the client and every email follows it.

## Editing

- Change the English page as usual, then `node tools/s2s-i18n/build.cjs check`. New or changed strings
  are listed per language.
- `node tools/s2s-i18n/build.cjs strings` rewrites `strings.json`, the full list in page order.
  Add the translations to each `dict/<lang>.json`. `node tools/s2s-i18n/validate.cjs tools/s2s-i18n/strings.json tools/s2s-i18n/dict/es.json`
  checks one dictionary.
- `node tools/s2s-i18n/build.cjs build` regenerates the four folders and re-adds the `hreflang`
  links and the language script to the English pages. Commit the generated pages; Netlify serves them as is.
- The guides, their PDFs and the Excerpt Edition are built from the marketing workspace:
  `outputs/strength-to-strength-excerpt-2026-11-02/build-source/build_translations.py` does all of it,
  pages included.

A string with inline markup shows it as numbered tags: `<1>Pray.</1> Every day.` A translation keeps
every tag and may move it. Text a page script shows goes through `T("...")` (`window.s2sT`).

## Adding a page or a language

A page: add it to `PAGES` in `build.cjs`, add its rewrite and `.html` redirect per language to
`_redirects`, translate, build. A language: add it to `LANGS`, `HTML_LANG` and `OG_LOCALE` in
`build.cjs`, to `NAMES` and the path pattern in `lang.js`, to the intake's language field, to
`_redirects`, and to `S2S_LANGS` and the catalogs in the counseling app (`src/lib/s2s-lang.ts`).

## What stays in English

The book's title and cover, the name Strength to Strength, product names, the share image
(`assets/s2s/og.png`), the structured data block, and the address suggestions Google returns.
