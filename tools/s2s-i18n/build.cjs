#!/usr/bin/env node
/**
 * Translations for the Strength to Strength pages (same approach as itoro-app.com).
 *
 * The English pages stay where they are and stay the source. Each translated page is
 * generated into <lang>/<file>.html from the English page plus one dictionary per
 * language in tools/s2s-i18n/dict/<lang>.json, keyed by the exact English string:
 *
 *   { "Three steps. Then we go.": "Tres pasos. Y arrancamos." }
 *
 * A string that carries inline markup shows it as numbered tags, which the
 * translation keeps and may reorder:  "<1>Pray.</1> Every day."
 *
 * Commands (run from the repository root)
 *   node tools/s2s-i18n/build.cjs strings          write tools/s2s-i18n/strings.json, every English string in order
 *   node tools/s2s-i18n/build.cjs build            annotate the English pages and write every language folder
 *   node tools/s2s-i18n/build.cjs check            same, and exit 1 if any string lacks a translation
 *   node tools/s2s-i18n/build.cjs print <in.html> <lang> <out.html>   translate a print file (guide PDFs)
 *
 * Translated: text, <title>, description and social tags, alt, placeholder, aria-label, title,
 * the intake questions (assets/s2s/intake-fields.js) and any s2sT("...") string in a page script.
 * Answers on the intake are always submitted in English, whatever the person reads.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://lawrenceadjah.com';
const LANGS = ['es', 'fr', 'it', 'pt'];
const HTML_LANG = { es: 'es', fr: 'fr', it: 'it', pt: 'pt-BR' };
const OG_LOCALE = { es: 'es_ES', fr: 'fr_FR', it: 'it_IT', pt: 'pt_BR' };
/** page id -> source file and public path. */
const PAGES = {
    s2s: { src: 's2s.html', url: '/s2s' },
    intake: { src: 's2s-intake.html', url: '/s2s/intake', fields: 'assets/s2s/intake-fields.js' },
    hub: { src: 's2s-hub.html', url: '/s2s/hub' },
    'guide-physical': { src: 's2s-guide-physical.html', url: '/s2s/guides/physical' },
    'guide-spiritual': { src: 's2s-guide-spiritual.html', url: '/s2s/guides/spiritual' },
};
/** Files that exist once per language at assets/s2s/<lang>/<name>. Links follow when the file is there. */
const ASSETS = [
    '/assets/s2s/strength-to-strength-introduction.pdf',
    '/assets/s2s/s2s-physical-strength-guide.pdf',
    '/assets/s2s/s2s-spiritual-strength-guide.pdf',
];
const ATTRS = new Set(['alt', 'placeholder', 'aria-label', 'title']);
const META_NAMES = new Set(['description', 'twitter:title', 'twitter:description', 'og:title', 'og:description']);
const INLINE = new Set(['a', 'abbr', 'b', 'br', 'cite', 'em', 'i', 'small', 'span', 'strong', 'sub', 'sup']);
const VOID = new Set(['br']);

/** Translations run longer than English. These keep the printed guides inside their pages. */
const PRINT_FIT = [
    '.log { table-layout: fixed; font-size: 7pt; }',
    '.log td { white-space: normal; padding: 6px 5px; line-height: 2; }',
    '.log th { padding: 6px 5px; letter-spacing: .1em; }',
    '.log th:first-child, .log td:first-child { width: 10%; }',
    '.log u { width: 15px; margin: 0 5px 0 2px; }',
    '.pg:has(.eats) { font-size: 9.3pt; line-height: 1.36; }',
    '.pg:has(.eats) .std { margin-bottom: 8px; } .pg:has(.eats) .std p { font-size: 11pt; }',
    '.pg:has(.eats) .more { margin-top: 6px; padding: 9px 14px 2px; }',
    '.pg:has(.eats) .more .ml dd { font-size: 8.3pt; line-height: 1.3; margin-bottom: 4px; }',
].join('\n');
const dictPath = lang => path.join(__dirname, 'dict', `${lang}.json`);
const readDict = lang => (fs.existsSync(dictPath(lang)) ? JSON.parse(fs.readFileSync(dictPath(lang), 'utf8')) : {});
const norm = s => s.replace(/\s+/g, ' ').trim();
const translatable = s => /[A-Za-zÀ-ÿ]{2,}/.test(s.replace(/<[^>]+>/g, ''));

function tokenize(html) {
    return html.match(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/g) || [];
}
const isText = t => t[0] !== '<';
const tagName = t => { const m = t.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/); return m ? m[1].toLowerCase() : null; };
const isInline = t => isText(t) || (INLINE.has(tagName(t)) && !/^<(script|style)\b/i.test(t));
const isClose = t => t[1] === '/';

function attrsOf(tag) {
    const out = {};
    tag.replace(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g, (m, k, q, dq, sq) => { out[k.toLowerCase()] = dq !== undefined ? dq : sq; return m; });
    return out;
}
function setAttr(tag, name, value) {
    const re = new RegExp(`(\\s${name}\\s*=\\s*)("[^"]*"|'[^']*')`, 'i');
    return re.test(tag) ? tag.replace(re, (m, lead) => `${lead}"${value}"`) : tag.replace(/\s*\/?>$/, m => ` ${name}="${value}"${m}`);
}
function translatableAttrs(tag) {
    const a = attrsOf(tag);
    const names = [];
    for (const k of Object.keys(a)) if (ATTRS.has(k) && translatable(a[k])) names.push(k);
    if (/^<meta\b/i.test(tag) && (META_NAMES.has(a.name) || META_NAMES.has(a.property)) && a.content) names.push('content');
    return names.map(k => [k, a[k]]);
}

/**
 * Walk a run of text and inline tags. `tr(key)` returns the translation or null.
 * Returns the output tokens. A unit is the smallest piece that still reads as a sentence.
 */
function processRun(run, tr) {
    if (!run.some(t => isText(t) && translatable(t))) return run;
    // Tags that open or close outside this run split it.
    const stack = [], pair = new Map(), loose = new Set();
    run.forEach((t, i) => {
        if (isText(t) || VOID.has(tagName(t))) return;
        if (!isClose(t)) stack.push(i);
        else if (stack.length && tagName(run[stack[stack.length - 1]]) === tagName(t)) { const o = stack.pop(); pair.set(o, i); pair.set(i, o); }
        else loose.add(i);
    });
    stack.forEach(i => loose.add(i));
    if (loose.size) {
        const out = []; let part = [];
        run.forEach((t, i) => { if (loose.has(i)) { out.push(...processRun(part, tr), t); part = []; } else part.push(t); });
        return out.concat(processRun(part, tr));
    }
    let a = 0, b = run.length - 1;
    while (a <= b && isText(run[a]) && !run[a].trim()) a++;
    while (b >= a && isText(run[b]) && !run[b].trim()) b--;
    if (a > 0 || b < run.length - 1) return [...run.slice(0, a), ...processRun(run.slice(a, b + 1), tr), ...run.slice(b + 1)];
    // One element wrapping everything: translate what is inside it.
    if (!isText(run[0]) && pair.get(0) === run.length - 1) return [run[0], ...processRun(run.slice(1, -1), tr), run[run.length - 1]];
    // Sibling elements with nothing readable between them (a row of links): one unit each.
    const top = []; let depth = 0, start = 0, topText = false;
    run.forEach((t, i) => {
        if (isText(t)) { if (depth === 0) { if (translatable(t)) topText = true; top.push([i, i]); } return; }
        if (VOID.has(tagName(t))) { if (depth === 0) top.push([i, i]); return; }
        if (!isClose(t)) { if (depth === 0) start = i; depth++; } else { depth--; if (depth === 0) top.push([start, i]); }
    });
    if (!topText && top.length > 1) return top.flatMap(([s, e]) => processRun(run.slice(s, e + 1), tr));
    // A unit. Tags become numbered placeholders.
    const number = new Map(); let n = 0;
    const key = norm(run.map((t, i) => {
        if (isText(t)) return t;
        if (VOID.has(tagName(t))) { number.set(i, ++n); return `<${n}/>`; }
        if (!isClose(t)) { number.set(i, ++n); return `<${n}>`; }
        return `</${number.get(pair.get(i))}>`;
    }).join(''));
    const value = tr(key);
    if (value === null) return run;
    const open = {}, close = {};
    number.forEach((num, i) => { open[num] = run[i]; if (pair.has(i)) close[num] = run[pair.get(i)]; });
    const lead = run[0].match(/^\s*/)[0], tail = isText(run[run.length - 1]) ? run[run.length - 1].match(/\s*$/)[0] : '';
    return [(isText(run[0]) ? lead : '') + value.replace(/<(\/?)(\d+)(\/?)>/g, (m, c, num) => (c ? close[num] : open[num]) || m) + tail];
}

/** Map over the page: `tr` sees every unit and attribute value and may return a replacement. */
function walk(html, tr, eachTag) {
    const out = []; let run = [];
    const flush = () => { if (run.length) { out.push(...processRun(run, tr)); run = []; } };
    for (let t of tokenize(html)) {
        if (!isText(t) && !t.startsWith('<!--') && !/^<(script|style)\b/i.test(t) && tagName(t)) {
            for (const [k, v] of translatableAttrs(t)) { const tv = tr(norm(v)); if (tv !== null) t = setAttr(t, k, tv.replace(/"/g, '&quot;')); }
            if (eachTag) t = eachTag(t);
        }
        if (isInline(t)) run.push(t); else { flush(); out.push(t); }
    }
    flush();
    return out.join('');
}

/** Strings a page's scripts show: s2sT("...") / T("...") literals and the intake questions. */
function scriptStrings(page, html) {
    const out = [];
    for (const m of html.matchAll(/\bT\(("(?:[^"\\]|\\.)*")\)/g)) out.push(JSON.parse(m[1]));
    if (PAGES[page] && PAGES[page].fields) {
        const box = {};
        vm.runInNewContext(fs.readFileSync(path.join(ROOT, PAGES[page].fields), 'utf8') + '\nthis.F=S2S_FIELDS;', box);
        for (const f of box.F) {
            for (const k of ['label', 'note', 'hint', 'minLabel', 'maxLabel']) if (f[k]) out.push(f[k]);
            for (const k of ['options', 'rows']) for (const v of f[k] || []) out.push(v);
        }
    }
    return [...new Set(out)].filter(translatable);
}

function extract(page, html) {
    const seen = new Set();
    walk(html, k => { if (translatable(k)) seen.add(k); return null; });
    for (const s of scriptStrings(page, html)) seen.add(s);
    return [...seen];
}

const langUrl = (lang, p) => (lang === 'en' ? p : `/${lang}${p}`);
function alternates(url) {
    return ['x-default', 'en', ...LANGS].map(l => `<link rel="alternate" hreflang="${l === 'pt' ? 'pt-BR' : l}" href="${SITE}${langUrl(l === 'x-default' ? 'en' : l, url)}">`).join('\n');
}
/** hreflang links and the language script, on the English source and on every copy. Idempotent. */
function annotate(html, url) {
    html = html.replace(/\n?<link rel="alternate" hreflang="[^"]*"[^>]*>/g, '').replace(/\n?<script src="\/assets\/s2s\/lang\.js"><\/script>/g, '').replace(/\n?<script>window\.S2S_I18N=[\s\S]*?<\/script>/g, '');
    html = html.replace(/(<link rel="canonical"[^>]*>)/i, m => `${m}\n${alternates(url)}`);
    return html.replace(/<\/head>/i, `<script src="/assets/s2s/lang.js"></script>\n</head>`);
}

function translatePage(page, lang, html, dict, missing) {
    const { url } = PAGES[page];
    const urls = new Set(Object.values(PAGES).map(p => p.url));
    const tr = k => {
        if (Object.prototype.hasOwnProperty.call(dict, k) && dict[k]) return dict[k];
        if (translatable(k)) missing.add(k);
        return null;
    };
    const eachTag = tag => {
        const a = attrsOf(tag);
        if (/^<html\b/i.test(tag)) return setAttr(tag, 'lang', HTML_LANG[lang]);
        if (/^<link\b/i.test(tag) && a.rel === 'canonical') return setAttr(tag, 'href', SITE + langUrl(lang, url));
        if (/^<meta\b/i.test(tag) && a.property === 'og:url') return setAttr(tag, 'content', SITE + langUrl(lang, url));
        if (/^<a\b/i.test(tag) && a.href) {
            const clean = a.href.split(/[?#]/)[0];
            if (urls.has(clean)) return setAttr(tag, 'href', langUrl(lang, clean) + a.href.slice(clean.length));
            if (ASSETS.includes(clean)) {
                const local = clean.replace('/assets/s2s/', `/assets/s2s/${lang}/`);
                if (fs.existsSync(path.join(ROOT, local))) return setAttr(tag, 'href', local + a.href.slice(clean.length));
            }
        }
        return tag;
    };
    let out = walk(annotate(html, url), tr, eachTag);
    if (!/property="og:locale"/.test(out)) out = out.replace(/(<meta property="og:url"[^>]*>)/i, `$1\n<meta property="og:locale" content="${OG_LOCALE[lang]}">`);
    const js = {};
    for (const s of scriptStrings(page, html)) { const v = tr(s); if (v !== null) js[s] = v; }
    if (Object.keys(js).length) out = out.replace(/<script src="\/assets\/s2s\/lang\.js"><\/script>/, m => `${m}\n<script>window.S2S_I18N=${JSON.stringify(js).replace(/</g, '\\u003c')};</script>`);
    return out;
}

/** A translation must keep the numbered tags and the {slots} of its English string. */
function lint(lang, dict) {
    const marks = s => (s.match(/<\/?\d+\/?>|\{\w+\}/g) || []).sort().join(' ');
    return Object.entries(dict).filter(([k, v]) => v && marks(k) !== marks(v)).map(([k]) => `${lang}: tags differ in "${k.slice(0, 70)}"`);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'strings') {
    const all = []; const seen = new Set();
    for (const page of Object.keys(PAGES)) for (const s of extract(page, fs.readFileSync(path.join(ROOT, PAGES[page].src), 'utf8'))) if (!seen.has(s)) { seen.add(s); all.push(s); }
    for (const extra of args) for (const s of extract(null, fs.readFileSync(extra, 'utf8'))) if (!seen.has(s)) { seen.add(s); all.push(s); }
    fs.writeFileSync(path.join(__dirname, 'strings.json'), JSON.stringify(all, null, 1) + '\n');
    console.log(`${all.length} strings`);
} else if (cmd === 'build' || cmd === 'check') {
    let bad = 0;
    for (const page of Object.keys(PAGES)) {
        const { src, url } = PAGES[page];
        const file = path.join(ROOT, src);
        const english = annotate(fs.readFileSync(file, 'utf8'), url);
        fs.writeFileSync(file, english);
        const total = extract(page, english).length;
        for (const lang of LANGS) {
            const missing = new Set();
            const out = translatePage(page, lang, english, readDict(lang), missing);
            fs.mkdirSync(path.join(ROOT, lang), { recursive: true });
            fs.writeFileSync(path.join(ROOT, lang, src), out);
            console.log(`${page} ${lang}: ${total - missing.size}/${total}`);
            if (missing.size) { bad++; if (cmd === 'check') for (const m of missing) console.log(`   - ${m}`); }
        }
    }
    const problems = LANGS.flatMap(l => lint(l, readDict(l)));
    problems.forEach(p => console.log(p));
    if (cmd === 'check' && (bad || problems.length)) process.exit(1);
} else if (cmd === 'print') {
    const [input, lang, output] = args;
    const dict = readDict(lang); const missing = new Set();
    const tr = k => (dict[k] ? dict[k] : (translatable(k) && missing.add(k), null));
    const out = walk(fs.readFileSync(input, 'utf8'), tr, tag => (/^<html\b/i.test(tag) ? setAttr(tag, 'lang', HTML_LANG[lang]) : tag));
    fs.writeFileSync(output, out.replace(/<\/head>/i, `<style>${PRINT_FIT}</style></head>`));
    console.log(`${path.basename(output)} ${lang}: missing ${missing.size}`);
    for (const m of missing) console.log(`   - ${m}`);
} else {
    console.log('usage: build.cjs strings [extra.html...] | build | check | print <in.html> <lang> <out.html>');
    process.exit(2);
}
