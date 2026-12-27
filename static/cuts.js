"use strict";
// Quick changes of scene. Finding a body and ringing the bell slam two doors
// shut over the map, with the news on them, and open on the meeting. Any other
// change just opens out of the dark.

Object.assign(PICTURES, {
  alarmBell({ box, oval, poly, round }) {
    box("#5a3a1a", 3, 1, 26, 4);
    box("#8a5c2c", 3, 1, 26, 2);
    box("#4a3a20", 14, 4, 4, 4);
    poly("#5e4410", [16, 5], [23, 10], [25, 21], [29, 26], [3, 26], [7, 21], [9, 10]);
    poly("#e0b83a", [16, 7], [21, 11], [23, 21], [26, 25], [6, 25], [9, 21], [11, 11]);
    poly("#fff0a0", [13, 10], [15, 9], [13, 22], [10, 23]);
    round("#a67c1c", 5, 23, 22, 3, 1);
    oval("#5e4410", 13, 25, 6, 6);
  },
  graveMark({ box, round, oval }) {
    oval("#2b1d12", 2, 25, 28, 6);
    round("#26231f", 6, 2, 20, 27, 8);
    round("#a7a294", 8, 4, 16, 24, 7);
    box("#d3cebf", 9, 9, 2, 16);
    box("#4a463d", 15, 9, 3, 13);
    box("#4a463d", 11, 12, 11, 3);
    oval("#4f7a33", 3, 25, 9, 4);
    oval("#4f7a33", 20, 26, 8, 4);
  },
});

const CUT_LENGTH = 1500; // As long as the animations in style.css, in milliseconds
const DOORS_SHUT = 180; // When the doors meet
let cutTimer = null;
function endCut() {
  clearTimeout(cutTimer);
  $("cut").hidden = true;
  $("game").classList.remove("closing");
}
// news: { title, text, art, kind }, or nothing for a plain one
function cutTo(news) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  endCut();
  if (!news && still) return;
  $("cut").className = news ? news.kind : "plain";
  $("cut-card").hidden = !news;
  if (news) {
    $("cut-title").textContent = news.title;
    $("cut-text").textContent = news.text;
    drawPicture($("cut-art"), news.art);
    if (!still) $("game").classList.add("closing"); // The meeting waits until the doors have shut.
  }
  void $("cut").offsetWidth; // So that the animations start over
  $("cut").hidden = false;
  const ours = game;
  if (news && !still) setTimeout(() => ours === game && $("game").classList.remove("closing"), DOORS_SHUT);
  cutTimer = setTimeout(endCut, news ? CUT_LENGTH : 450);
}

function showCut(state, before) {
  if (state.phase === before.phase) return;
  if (state.phase === "meeting") {
    const bell = state.meeting.includes("bell");
    cutTo({ kind: bell ? "bell" : "body", title: bell ? "Emergency meeting!" : "Body found!", text: state.meeting, art: bell ? "alarmBell" : "graveMark" });
  } else if (state.phase === "play" || state.phase === "lobby") cutTo(null);
  else if (state.phase === "over") endCut(); // Whoever died last is shown first.
}
