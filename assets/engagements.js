/* Upcoming speaking engagements. The list lives in /data/engagements.json.
   The homepage ticker and the speaking page both read that file in the browser
   and hide any engagement whose end instant has passed. */
(function (global) {
  var PRIVATE_URL = /zoom\.us|zoom\.com|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|webex\.com/i;
  var PUBLIC_HTTP = /^https?:\/\//i;
  var GRAPHIC_PATH = /^\/assets\/[A-Za-z0-9._/-]+$/;

  function upcoming(list, now) {
    var clock = now == null ? Date.now() : now;
    return (list || []).filter(function (item) {
      var end = Date.parse(item && item.end);
      return !isNaN(end) && end >= clock;
    }).sort(function (a, b) {
      return Date.parse(a.start) - Date.parse(b.start);
    });
  }

  function publicUrl(url) {
    if (!url || !PUBLIC_HTTP.test(url) || PRIVATE_URL.test(url)) return "";
    return url;
  }

  function pageHref(item) {
    if (item && item.slug) return "/speaking/events/" + item.slug;
    return publicUrl(item && item.officialUrl) || "/speaking";
  }

  function tickerHref(item) {
    return publicUrl(item && item.officialUrl) || pageHref(item);
  }

  function placeLabel(item) {
    if (!item) return "";
    if (item.format === "virtual") return "Virtual";
    var place = [item.venue, item.city].filter(Boolean).join(", ");
    return place || "In person";
  }

  function tickerLabel(item) {
    return [
      item.title,
      item.role,
      item.talk,
      item.displayDate,
      item.displayTime,
      placeLabel(item)
    ].filter(Boolean).join(" \u00b7 ");
  }

  function pad(n) {
    var s = String(n);
    return s.length >= 3 ? s : ("000" + s).slice(-3);
  }

  function rows(list, now) {
    return upcoming(list, now).map(function (item, i) {
      var href = tickerHref(item);
      var page = pageHref(item);
      var external = PUBLIC_HTTP.test(href);
      var pageExternal = PUBLIC_HTTP.test(page);
      var summary = [item.talk, item.displayDate, item.displayTime].filter(Boolean).join(". ");
      if (item.session) summary = summary ? summary + ". " + item.session : item.session;
      return {
        href: href,
        target: external ? "_blank" : "",
        rel: external ? "noopener" : "",
        pageHref: page,
        pageTarget: pageExternal ? "_blank" : "",
        pageRel: pageExternal ? "noopener" : "",
        label: tickerLabel(item),
        title: item.title || "",
        summary: summary,
        formatLabel: item.format === "virtual" ? "Virtual" : "In person",
        index: pad(i + 1)
      };
    });
  }

  function load(cb) {
    fetch("/data/engagements.json", { credentials: "same-origin" })
      .then(function (res) {
        if (!res.ok) throw new Error("engagements " + res.status);
        return res.json();
      })
      .then(function (data) {
        cb(null, rows((data && data.engagements) || []));
      })
      .catch(function (err) {
        cb(err);
      });
  }

  function fillGraphic(slug, el) {
    if (!el || !slug) return;
    fetch("/data/engagements.json", { credentials: "same-origin" })
      .then(function (res) {
        if (!res.ok) throw new Error("engagements " + res.status);
        return res.json();
      })
      .then(function (data) {
        var match = ((data && data.engagements) || []).filter(function (item) {
          return item && item.slug === slug;
        })[0];
        var src = match && match.speakerGraphic;
        if (!src || !GRAPHIC_PATH.test(src)) return;
        var img = document.createElement("img");
        img.src = src;
        img.alt = (match.title || "Event") + " speaker graphic";
        el.replaceChildren(img);
      })
      .catch(function () {});
  }

  global.laEngagements = {
    upcoming: upcoming,
    rows: rows,
    load: load,
    fillGraphic: fillGraphic,
    tickerHref: tickerHref,
    pageHref: pageHref
  };
})(window);
