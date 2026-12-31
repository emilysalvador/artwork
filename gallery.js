// Orthographic, depth-buffered rendering of this exhibition's embedded binary glTF.
async function makeRenderer(encoded) {
  const data = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0)), file = new DataView(data.buffer);
  const len = file.getUint32(12, true), g = JSON.parse((new TextDecoder).decode(data.subarray(20, 20 + len)));
  function block(i) {
    const v = g.bufferViews[i];
    return data.subarray(28 + len + v.byteOffset, 28 + len + v.byteOffset + v.byteLength);
  }
  function attr(i) {
    const a = g.accessors[i], v = block(a.bufferView), kind = a.componentType === 5126 ? Float32Array : Uint16Array;
    return new kind(data.buffer, v.byteOffset, v.length / kind.BYTES_PER_ELEMENT);
  }
  const parts = g.meshes[0].primitives, A = parts[0].attributes, p = attr(A.POSITION), n = attr(A.NORMAL), uv = attr(A.TEXCOORD_0), idx = parts.map(m => attr(m.indices));
  const tex = new Image, bytes = block(g.images[0].bufferView);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  tex.src = "data:image/jpeg;base64," + btoa(bin);
  await tex.decode();
  const tw = tex.width, th = tex.height, buf = document.createElement("canvas");
  buf.width = tw;
  buf.height = th;
  const tc = buf.getContext("2d");
  tc.drawImage(tex, 0, 0);
  const colors = tc.getImageData(0, 0, tw, th).data;
  const count = p.length / 3, x = new Float32Array(count), y = x.slice(), z = x.slice(), l = x.slice();
  let image, depth;
  return function render(canvas, yaw, tilt, scale = 1, fast = false) {
    const rect = canvas.getBoundingClientRect(), res = fast ? Math.min(640, Math.round(rect.width * 1.2)) : Math.min(1600, Math.round(rect.width * 2.35));
    if (!res) return;
    const w = res, h = res, ctx = canvas.getContext("2d");
    if (canvas.width !== w) canvas.width = canvas.height = w;
    if (!image || image.width !== w) {
      image = ctx.createImageData(w, h);
      depth = new Float32Array(w * h);
    }
    const out = image.data;
    out.fill(0);
    depth.fill(-10);
    const s = sin(yaw), c = cos(yaw), u = sin(tilt), v = cos(tilt), f = scale * w * 3.28;
    function sin(a) {
      return Math.sin(a);
    }
    function cos(a) {
      return Math.cos(a);
    }
    for (let i = 0, j = 0; i < count; i++, j += 3) {
      const a = p[j], b = p[j + 1], d = p[j + 2], r = d * c + a * s;
      x[i] = w * .5 + f * (a * c - d * s);
      y[i] = h * .5 - f * (v * b - u * r);
      z[i] = r * v + b * u;
      const nx = n[j] * c - n[j + 2] * s, nz = n[j + 2] * c + n[j] * s, ny = n[j + 1];
      const light = .58 * ny + .6 * (nz * v + ny * u) - .45 * nx;
      l[i] = .81 + .21 * light + .065 * Math.max(0, ny) + .045 * (b / .12);
      if (i < 2288 && i % 572 >= 266 && i % 572 < 532) l[i] *= .77 + .2 * b / .12;
    }
    for (let m = 0; m < idx.length; m++) {
      const list = idx[m];
      for (let i = 0; i < list.length; i += 3) {
        const a = list[i], b = list[i + 1], d = list[i + 2], ax = x[a], ay = y[a], bx = x[b] - ax, by = y[b] - ay, dx = x[d] - ax, dy = y[d] - ay, det = bx * dy - by * dx;
        if (Math.abs(det) < 1e-5) continue;
        const left = Math.max(0, Math.ceil(Math.min(ax, x[b], x[d]))), right = Math.min(w - 1, Math.floor(Math.max(ax, x[b], x[d]))), top = Math.max(0, Math.ceil(Math.min(ay, y[b], y[d]))), bottom = Math.min(h - 1, Math.floor(Math.max(ay, y[b], y[d])));
        const tx = dy / det, ty = -dx / det, fx = -by / det, fy = bx / det;
        for (let row = top; row <= bottom; row++) {
          let B = (left - ax) * tx + (row - ay) * ty, D = (left - ax) * fx + (row - ay) * fy;
          for (let col = left, pos = row * w + left; col <= right; col++, pos++, B += tx, 
          D += fx) {
            const C = 1 - B - D;
            if (B < -1e-5 || D < -1e-5 || C < -1e-5) continue;
            const zz = z[a] * C + z[b] * B + z[d] * D;
            if (zz < depth[pos]) continue;
            depth[pos] = zz;
            const light = l[a] * C + l[b] * B + l[d] * D, q = pos * 4;
            if (m === 1) {
              const e = light * (.9 + .11 * Math.sin(i * .019));
              out[q] = 190 * e;
              out[q + 1] = 165 * e;
              out[q + 2] = 123 * e;
            } else {
              const U = tw * (uv[a * 2] * C + uv[b * 2] * B + uv[d * 2] * D), V = th * (uv[a * 2 + 1] * C + uv[b * 2 + 1] * B + uv[d * 2 + 1] * D), t = ((V | 0) * tw + (U | 0)) * 4;
              out[q] = colors[t] * light;
              out[q + 1] = colors[t + 1] * light;
              out[q + 2] = colors[t + 2] * light;
            }
            out[q + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  };
}

const $ = s => document.querySelector(s), $$ = s => [ ...document.querySelectorAll(s) ], motion = matchMedia("(prefers-reduced-motion: no-preference)");

// Image filenames match across the gallery and detail folders.
const art = [ [ "Watermelon Summer", "Bright yellow and green paint curves into orange and pink, crossed by long blue and red strokes.", "assets/gallery/watermelon-summer.webp" ], [ "Stamped circles", "Red, blue and yellow circles and broken arcs stamped on paper.", "assets/gallery/stamped-circles.webp" ], [ "Dicromatic Snowflake", "A faint lattice of multicolored angular lines on creased white paper.", "assets/gallery/dicromatic-snowflake.webp" ], [ "Lantern", "An orange handprint on yellow paper between two green-painted paper plate halves.", "assets/gallery/lantern.webp" ], [ "Blue and gray marks", "Broad blue-gray strokes beneath dark dabs and small scattered marks.", "assets/gallery/blue-and-gray-marks.webp" ], [ "Paper sailboat", "A marbled triangular sail on a wooden mast and a painted paper plate hull.", "assets/gallery/paper-sailboat.webp" ], [ "Folded paper and twine", "A pink paper sculpture with an open rim, crayon markings and knotted twine." ], [ "Handprint", "A pink handprint on white paper, laminated on a mint-green mitten with a loop of twine.", "assets/gallery/handprint.webp" ] ];

const icon = (path, angle = 0) => `<svg viewBox="0 0 24 24" style="transform:rotate(${angle}deg)" aria-hidden="true"><path d="${path}"/></svg>`, arrow = a => icon("M3 12h18m-7-7 7 7-7 7", a), expand = icon("M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6");

const caption = i => `<span><span class="num">0${i + 1}</span> ${art[i][0]}${i === 6 ? "<small>3D reconstruction from video</small>" : ""}</span>`;

const works = $$(".work"), index = $("#index"), viewer = $("#viewer"), zone = $(".zoomzone"), detail = $("#detail"), grid = $(".grid");

let current = 0, trigger = null, goAfter = null;

const dimensions = [ [ 2952, 3079 ], [ 2600, 1949 ], [ 2019, 2600 ], [ 1699, 2600 ], [ 2600, 1996 ], [ 1934, 2600 ], null, [ 1500, 3e3 ] ];

art.forEach(([name, desc, src], i) => {
  const cutout = [ 3, 5, 7 ].includes(i);
  if (src) {
    works[i].innerHTML = `<button class="art ${cutout ? "float" : ""}" aria-haspopup="dialog" aria-label="View ${name}"><span class="${cutout ? "cutout" : "mat"}"><img alt="${desc}" width="${dimensions[i][0]}" height="${dimensions[i][1]}"></span><span class="label">${caption(i)}${expand}</span></button>`;
    works[i].querySelector("img").src = src;
  } else $("#openModel").innerHTML = caption(i) + expand;
  const b = works[i].querySelector("button");
  b.onclick = () => {
    openDialog(viewer, b);
    show(i);
  };
  const tile = document.createElement("button");
  tile.innerHTML = `<span class="thumb"><img alt=""></span><span class="label"><span class="num">0${i + 1}</span> ${name}</span>`;
  if (src) tile.querySelector("img").src = src;
  tile.onclick = () => {
    goAfter = i;
    index.close();
  };
  grid.append(tile);
});

function jump(i) {
  const target = i ? works[i] : $("#start");
  works[i].querySelector("button").focus({
    preventScroll: true
  });
  target.scrollIntoView({
    block: i ? "center" : "start",
    behavior: motion.matches ? "smooth" : "instant"
  });
}

$(".mobileNext").onclick = $("#begin").onclick = e => {
  e.preventDefault();
  jump(1);
};

$("#back").onclick = $("#home").onclick = e => {
  e.preventDefault();
  $("#home").focus({
    preventScroll: true
  });
  scrollTo({
    top: 0,
    behavior: motion.matches ? "smooth" : "instant"
  });
};

function openDialog(d, from) {
  trigger = from;
  d.showModal();
  d.scrollTop = 0;
  d.querySelector(".close").focus();
}

$("#indexBtn").onclick = e => openDialog(index, e.currentTarget);

for (let d of [ index, viewer ]) {
  const close = d.querySelector(".close");
  close.insertAdjacentHTML("beforeend", icon("M5 5l14 14M19 5 5 19"));
  close.onclick = () => d.close();
  d.onclose = () => {
    if (goAfter != null) {
      jump(goAfter);
      goAfter = null;
    } else trigger?.focus({
      preventScroll: true
    });
  };
  d.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const focus = [ ...d.querySelectorAll('button:not(:disabled),[tabindex="0"]') ].filter(el => el.getClientRects().length);
    if (e.shiftKey && document.activeElement === focus[0]) {
      e.preventDefault();
      focus.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === focus.at(-1)) {
      e.preventDefault();
      focus[0].focus();
    }
  });
}

let level = 0;

const scales = [ 1, 1.5, 2, 3, 4, 6 ];

function zoomTo(val, fx = .5, fy = .5) {
  level = Math.max(0, Math.min(scales.length - 1, val));
  const z = scales[level], wide = zone.clientWidth, tall = zone.clientHeight, x = (zone.scrollLeft + wide * fx) / Math.max(1, zone.scrollWidth), y = (zone.scrollTop + tall * fy) / Math.max(1, zone.scrollHeight);
  zone.classList.toggle("big", z > 1);
  detail.style.width = z * 100 + "%";
  detail.style.height = z * 100 + "%";
  if (z > 1) {
    const ratio = detail.naturalWidth / detail.naturalHeight || 1, fit = Math.min(wide / ratio, tall);
    detail.style.width = Math.max(wide, fit * ratio * z) + "px";
    detail.style.height = Math.max(tall, fit * z) + "px";
  }
  zone.scrollTo(x * zone.scrollWidth - wide * fx, y * zone.scrollHeight - tall * fy);
  $(".zoomvalue").textContent = z * 100 + "%";
  $("#minus").disabled = level === 0;
  $("#plus").disabled = level === scales.length - 1;
}

let detailRequest = 0;

function loadDetail(i) {
  const request = ++detailRequest;
  const [name, description, preview] = art[i];
  detail.src = preview;
  detail.alt = description;
  const source = new Image;
  source.onload = () => {
    if (request === detailRequest && viewer.open && current === i) detail.src = source.src;
  };
  source.src = preview.replace("assets/gallery/", "assets/detail/");
}

function show(i) {
  current = (i + art.length) % art.length;
  const m = current === 6;
  $("#viewTitle").innerHTML = caption(current).replace(/<small>.*<\/small>/, "");
  detail.hidden = $("#zoom").hidden = m;
  $("#bigOrbit").hidden = $(".note").hidden = $(".zoomzone .stand").hidden = !m;
  zone.tabIndex = m ? -1 : 0;
  zoomTo(0);
  if (m) redraw(); else {
    loadDetail(current);
  }
}

$("#prev").insertAdjacentHTML("afterbegin", arrow(180));

$("#next").insertAdjacentHTML("beforeend", arrow(0));

$("#prev").onclick = () => show(current - 1);

$("#next").onclick = () => show(current + 1);

$("#plus").innerHTML = icon("M3 12h18M12 3v18");

$("#minus").innerHTML = icon("M3 12h18");

$("#plus").onclick = () => zoomTo(level + 1);

$("#minus").onclick = () => zoomTo(level - 1);

$("#fit").onclick = () => zoomTo(0);

viewer.addEventListener("keydown", e => {
  if (e.target.tagName === "CANVAS" || e.target === zone && level) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    show(current + (e.key === "ArrowRight" ? 1 : -1));
  } else if (current !== 6 && [ "+", "=", "-", "0" ].includes(e.key)) {
    e.preventDefault();
    zoomTo(e.key === "0" ? 0 : level + (e.key === "-" ? -1 : 1));
  }
});

let pan = null;

zone.onpointerdown = e => {
  if (current === 6 || e.button !== 0) return;
  pan = [ e.clientX, e.clientY, zone.scrollLeft, zone.scrollTop ];
  if (e.pointerType === "mouse") zone.setPointerCapture(e.pointerId);
};

zone.onpointermove = e => {
  if (pan && level && e.pointerType === "mouse") zone.scrollTo(pan[2] + pan[0] - e.clientX, pan[3] + pan[1] - e.clientY);
};

zone.onpointercancel = () => pan = null;

zone.onpointerup = e => {
  if (pan && Math.hypot(e.clientX - pan[0], e.clientY - pan[1]) < 5) {
    const r = zone.getBoundingClientRect();
    zoomTo(level ? 0 : 2, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }
  pan = null;
};

let yaw = -.37, tilt = .24, renderer, raf = 0, drag = null;

const small = $("#bag"), large = $("#bigBag");

function redraw(fast = false) {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    if (!renderer) return;
    renderer(viewer.open && current === 6 ? large : small, yaw, tilt, .945, fast);
  });
}

function turn(x, y, reset = false) {
  yaw = reset ? -.37 : yaw + x;
  tilt = reset ? .24 : Math.max(-1.52, Math.min(1.52, tilt + y));
  redraw();
}

for (const set of [ $("#orbit"), $("#bigOrbit") ]) {
  for (const [label, rotation, x, y] of [ [ "Turn left", 180, -.35, 0 ], [ "Turn right", 0, .35, 0 ], [ "Look from above", 270, 0, .24 ], [ "Look from below", 90, 0, -.24 ], [ "Reset", null, 0, 0 ] ]) {
    const b = document.createElement("button");
    b.setAttribute("aria-label", label);
    b.title = label;
    b.innerHTML = rotation === null ? icon("M4 5v6h6M4.4 11a8 8 0 1 1 1.5 6") : arrow(rotation);
    b.onclick = () => turn(x, y, rotation === null);
    set.append(b);
  }
}

for (const canvas of [ small, large ]) {
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [ e.clientX, e.clientY, yaw, tilt ];
  };
  canvas.onpointermove = e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    yaw = drag[2] - (e.clientX - drag[0]) * 5 / canvas.clientWidth;
    tilt = Math.max(-1.52, Math.min(1.52, drag[3] + (e.clientY - drag[1]) * 3 / canvas.clientWidth));
    redraw(true);
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    redraw();
  };
  canvas.onkeydown = e => {
    const key = [ "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home" ].indexOf(e.key);
    if (key < 0) return;
    e.preventDefault();
    turn([ -.18, .18, 0, 0, 0 ][key], [ 0, 0, .16, -.16, 0 ][key], key === 4);
  };
}

viewer.addEventListener("close", () => {
  if (current === 6) redraw();
});

makeRenderer(sculptureData).then(r => {
  renderer = r;
  r(small, yaw, tilt);
  grid.children[6].querySelector("img").src = small.toDataURL("image/webp", .85);
  redraw();
});

if (location.hash === "#handprint" || location.hash === "#w8") {
  requestAnimationFrame(() => works[7].scrollIntoView({
    block: "center"
  }));
}

let queued = false;

function wall() {
  queued = false;
  $("header").classList.toggle("away", scrollY > innerHeight * .65);
  works.forEach((el, i) => {
    if (i >= 6) return;
    const a = el.getBoundingClientRect(), offset = i === 0 ? scrollY * .062 : (innerHeight * .5 - a.top - a.height * .5) * (i % 2 ? .045 : -.037);
    el.style.setProperty("--lift", Math.max(-27, Math.min(27, offset)) + "px");
  });
}

addEventListener("scroll", () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(wall);
  }
}, {
  passive: true
});

addEventListener("resize", () => {
  wall();
  redraw();
  if (viewer.open && level) zoomTo(0);
});

wall();

