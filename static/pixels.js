"use strict";
// Tools for drawing pixel art in code. The rest of the game measures in steps
// of a sixteenth of a tile, and pictures have two pixels to each step, so a
// tile is 32 pixels square and a character 32 by 48.
const TILE = 16;
const FINE = 2;
const OUTLINE = "#1c1610";

// Lighter above 1 and darker below
function shade(color, amount) {
  const parts = [1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(color.slice(i, i + 2), 16) * amount)));
  return "#" + parts.map((n) => n.toString(16).padStart(2, "0")).join("");
}

// From 0 to 255, as the eye sees it
function brightness(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.3 * r + 0.59 * g + 0.11 * b;
}

function newCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Whole numbers that look random but are the same every time
function numbers(seed) {
  let n = (seed * 7919 + 17) % 2147483647;
  return (below) => {
    n = (n * 48271) % 2147483647;
    return n % below;
  };
}

function pen(c, left = 0, top = 0) {
  const box = (color, x, y, w, h = w) => {
    c.fillStyle = color;
    c.fillRect(left + Math.round(x), top + Math.round(y), Math.round(w), Math.round(h));
  };
  const oval = (color, x, y, w, h = w) => {
    for (let row = 0; row < h; row++) {
      const up = ((row + 0.5) / h) * 2 - 1;
      const half = (Math.sqrt(1 - up * up) * w) / 2;
      const from = Math.round(w / 2 - half);
      box(color, x + from, y + row, Math.round(w / 2 + half) - from, 1);
    }
  };
  // A box with its corners cut off in steps
  const round = (color, x, y, w, h, cut = 1) => {
    for (let i = 0; i <= cut; i++) box(color, x + i, y + cut - i, w - 2 * i, h - 2 * (cut - i));
  };
  const line = (color, x0, y0, x1, y1, thick = 1) => {
    const steps = Math.max(1, Math.abs(Math.round(x1 - x0)), Math.abs(Math.round(y1 - y0)));
    for (let i = 0; i <= steps; i++) box(color, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, thick, thick);
  };
  const poly = (color, ...points) => {
    const ys = points.map(([, y]) => y);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const cuts = [];
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= y + 0.5 !== by <= y + 0.5) cuts.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const from = Math.round(cuts[i]);
        box(color, from, y, Math.max(1, Math.round(cuts[i + 1]) - from), 1);
      }
    }
  };
  // Shaded shapes, lit from the top left
  const ball = (color, x, y, w, h = w) => {
    oval(shade(color, 0.66), x, y, w, h);
    oval(color, x, y, Math.round(w * 0.88), Math.round(h * 0.86));
    oval(shade(color, 1.25), x + Math.round(w * 0.16), y + Math.round(h * 0.13), Math.round(w * 0.42), Math.round(h * 0.34));
  };
  const slab = (color, x, y, w, h = w) => {
    box(color, x, y, w, h);
    box(shade(color, 0.68), x, y + h - 1, w, 1);
    box(shade(color, 0.68), x + w - 1, y, 1, h);
    box(shade(color, 1.25), x, y, w - 1, 1);
    box(shade(color, 1.25), x, y, 1, h - 1);
  };
  const specks = (color, x, y, w, h, count, seed = 1, wide = 1) => {
    const random = numbers(seed);
    for (let i = 0; i < count; i++) box(color, x + random(w - wide + 1), y + random(h), wide, 1);
  };
  return { box, oval, round, line, poly, ball, slab, specks };
}

// Puts a dark edge round whatever has been drawn. Shadows get none.
function outline(canvas, color = OUTLINE) {
  const { width, height } = canvas;
  const c = canvas.getContext("2d");
  const { data } = c.getImageData(0, 0, width, height);
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 200;
  c.fillStyle = color;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) c.fillRect(x, y, 1, 1);
    }
  }
}

function drawing(width, height, draw) {
  const canvas = newCanvas(width, height);
  draw(pen(canvas.getContext("2d")));
  outline(canvas);
  return canvas;
}
