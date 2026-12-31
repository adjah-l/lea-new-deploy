/* Homepage speaking ticker. The four confirmed items are already in the HTML.
   After load, this rebuilds the row from /data/engagements.json and leaves out
   past engagements (end before now). Hover, focus, and prefers-reduced-motion
   all stop the motion. */
(function () {
  var root = document.getElementById("la-events-ticker");
  if (!root || !window.laEngagements) return;

  function show(rows) {
    if (!rows || !rows.length) {
      root.hidden = true;
      document.documentElement.classList.remove("la-has-events-ticker");
      return;
    }

    var track = document.createElement("div");
    track.className = "la-marquee";

    function set(copy) {
      var group = document.createElement("span");
      group.className = copy ? "la-marquee-set la-marquee-copy" : "la-marquee-set";
      if (copy) {
        group.setAttribute("aria-hidden", "true");
        group.inert = true;
      }
      rows.forEach(function (row) {
        var link = document.createElement("a");
        link.href = row.href;
        link.textContent = row.label;
        if (row.target) {
          link.target = row.target;
          link.rel = row.rel || "noopener";
        }
        if (copy) link.tabIndex = -1;
        group.appendChild(link);
      });
      return group;
    }

    track.appendChild(set(false));
    track.appendChild(set(true));
    root.replaceChildren(track);
    root.hidden = false;
    document.documentElement.classList.add("la-has-events-ticker");
  }

  function place(link) {
    var ticker = root.getBoundingClientRect();
    var box = link.getBoundingClientRect();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      if (box.left < ticker.left + 8 || box.right > ticker.right - 8) {
        link.scrollIntoView({ inline: "nearest", block: "nearest" });
      }
      return;
    }
    var track = root.querySelector(".la-marquee");
    if (!track) return;
    track.style.animation = "none";
    track.style.transform = "translate3d(0,0,0)";
    ticker = root.getBoundingClientRect();
    box = link.getBoundingClientRect();
    var next = 0;
    if (box.width >= ticker.width - 24) next = -(box.left - ticker.left - 12);
    else if (box.left < ticker.left + 12) next = -(box.left - ticker.left - 12);
    else if (box.right > ticker.right - 12) next = -(box.right - ticker.right + 12);
    track.style.transform = "translate3d(" + next + "px,0,0)";
  }

  root.addEventListener("focusin", function (event) {
    var link = event.target.closest ? event.target.closest("a") : null;
    if (!link || !root.contains(link) || link.tabIndex < 0) return;
    place(link);
  });

  root.addEventListener("focusout", function (event) {
    if (root.contains(event.relatedTarget)) return;
    var track = root.querySelector(".la-marquee");
    if (!track) return;
    track.style.animation = "";
    track.style.transform = "";
  });

  window.laEngagements.load(function (err, rows) {
    if (err) {
      if (!root.querySelector("a")) {
        root.hidden = true;
        document.documentElement.classList.remove("la-has-events-ticker");
      }
      return;
    }
    show(rows);
  });
})();
