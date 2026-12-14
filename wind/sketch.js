// Floyd 2024–2026 applicant map: choose a year, click a dot, hover over the bars.
// Needs china_map.png and FinalSheet_2024.csv (plus 2025 / 2026 CSVs) next to this file.

let mapImage;
let tables = {};
let availableYears = [];
let activeYear = '2024';

let dots = [];
let panel, controls, hoveredBar = null;
let view = { x: 0, y: 0, s: 1 };

const MIN_GROUP_SIZE = 3; // Pool regions smaller than this to protect privacy

// Province value in the CSV -> [x, y] in the map image's own pixels
const SPOTS = {
  'Beijing': [1250, 543], 'Shanghai': [1441, 862], 'Tianjin City': [1286, 568],
  'Jiangsu Province': [1363, 829], 'Zhejiang Province': [1399, 902],
  'Shandong Province': [1283, 667], 'Hunan Province': [1158, 1000],
  'Chongqing City': [951, 939], 'Guangdong Province': [1191, 1195],
  'Taiwan Province': [1420, 1140], 'Liaoning Province': [1456, 452],
  'Guizhou Province': [947, 1053], 'Sichuan Province': [849, 897],
  'Gansu Province': [876, 695], 'Anhui Province': [1299, 852],
  'Shaanxi Province': [1039, 763], 'hubei province': [1214, 915],
  'Guangxi Zhuang Autonomous Region': [1011, 1189]
};

// Pooled spot placed cleanly in the bottom-left / open ocean area of the map
const POOLED_SPOT = [520, 1180];

// [chart title, CSV column]
const QUESTIONS = [
  ['How they heard about Floyd', 'Q5_How did you learn about Floyd?'],
  ['Age', 'age'],
  ['Gender', 'Q2_What is your gender?'],
  ['Philosophy books or theories mentioned', 'Previous Knowledge of Philosophy(number of books/theories mentioned)'],
  ['Philosophical interests', 'Q9_Interests:'],
  ['What makes them happy', 'Happiness categories'],
  ['What makes them feel confused', 'Trouble categories'],
  ['Expectations for the camp', 'expectation categorization'],
  ['Times at Floyd camp before', 'Q13_Have you ever participated in Floyd summer camp?']
];

function preload() {
  mapImage = loadImage('china_map.png');
  // Load each year's CSV; update filenames if yours differ
  const files = {
    '2024': 'FinalSheet4.csv',
    '2025': 'FinalSheet2025.csv',
    '2026': 'FinalSheet2026.csv'
  };

  for (const [yr, file] of Object.entries(files)) {
    loadTable(
      file,
      'csv',
      'header',
      (tbl) => {
        tables[yr] = tbl;
        if (!availableYears.includes(yr)) availableYears.push(yr);
        availableYears.sort();
      },
      () => console.warn(`Optional file ${file} not found; skipping ${yr}.`)
    );
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);

  // Year selector bar (top-left)
  controls = createDiv('');
  controls.style('position', 'fixed');
  controls.style('top', '14px');
  controls.style('left', '16px');
  controls.style('display', 'flex');
  controls.style('gap', '6px');
  controls.style('z-index', '10');
  controls.style('font-family', 'Inter, system-ui, sans-serif');

  // Side detail panel
  panel = createDiv('');
  panel.style('position', 'fixed');
  panel.style('top', '0');
  panel.style('right', '0');
  panel.style('width', 'min(420px, 100%)');
  panel.style('height', '100%');
  panel.style('overflow-y', 'auto');
  panel.style('box-sizing', 'border-box');
  panel.style('padding', '24px');
  panel.style('background', '#fafaf8');
  panel.style('color', '#1a1a1a');
  panel.style('border-left', '1px solid #e2e0d8');
  panel.style('box-shadow', '-4px 0 20px rgba(0,0,0,0.06)');
  panel.style('font-family', 'Inter, system-ui, sans-serif');
  panel.style('z-index', '20');
  panel.hide();

  if (!availableYears.includes(activeYear) && availableYears.length > 0) {
    activeYear = availableYears[availableYears.length - 1];
  }
  renderYearButtons();
  buildDotsForYear(activeYear);
}

function renderYearButtons() {
  controls.html('');
  const yearsToShow = availableYears.length ? availableYears : ['2024', '2025', '2026'];
  for (const yr of yearsToShow) {
    const hasData = Boolean(tables[yr]);
    const isActive = yr === activeYear;
    const btn = createButton(yr);
    btn.parent(controls);
    btn.style('padding', '6px 12px');
    btn.style('font-size', '13px');
    btn.style('font-weight', isActive ? '600' : '400');
    btn.style('border-radius', '999px');
    btn.style('border', isActive ? '1px solid #01576e' : '1px solid #d4d2ca');
    btn.style('background', isActive ? '#01576e' : '#ffffff');
    btn.style('color', isActive ? '#ffffff' : (hasData ? '#1a1a1a' : '#999999'));
    btn.style('cursor', hasData ? 'pointer' : 'not-allowed');
    if (hasData) {
      btn.mousePressed(() => {
        activeYear = yr;
        panel.hide();
        renderYearButtons();
        buildDotsForYear(yr);
      });
    }
  }
}

function buildDotsForYear(yr) {
  dots = [];
  const tbl = tables[yr];
  if (!tbl) return;

  const allRows = tbl.getRows();
  const matchedIndices = new Set();
  const pooledRows = [];

  for (const name in SPOTS) {
    const matching = [];
    allRows.forEach((r, idx) => {
      const prov = (r.getString('Province') || '').trim().toLowerCase();
      if (prov === name.toLowerCase()) {
        matching.push(r);
        matchedIndices.add(idx);
      }
    });

    if (matching.length >= MIN_GROUP_SIZE) {
      dots.push({
        name,
        rows: matching,
        x: SPOTS[name][0],
        y: SPOTS[name][1],
        r: 9 + 2.6 * Math.sqrt(matching.length),
        isPooled: false
      });
    } else if (matching.length > 0) {
      pooledRows.push(...matching);
    }
  }

  // Include any rows whose province wasn't in SPOTS into the pooled group
  allRows.forEach((r, idx) => {
    if (!matchedIndices.has(idx)) pooledRows.push(r);
  });

  if (pooledRows.length > 0) {
    dots.push({
      name: 'Other Regions (pooled)',
      rows: pooledRows,
      x: POOLED_SPOT[0],
      y: POOLED_SPOT[1],
      r: 9 + 2.6 * Math.sqrt(pooledRows.length),
      isPooled: true
    });
  }
}

function draw() {
  background(255);
  const tbl = tables[activeYear];

  // Fit the whole map in the window, below the header
  view.s = min(width / mapImage.width, (height - 74) / mapImage.height);
  view.x = (width - mapImage.width * view.s) / 2;
  view.y = 74;

  noStroke();
  fill('#1a1a1a');
  textFont('Georgia, serif');
  textAlign(CENTER, TOP);
  textSize(min(22, width / 34));
  text(`Floyd ${activeYear} Philosophy Summer Camp Applicants`, width / 2, 14);

  textFont('Inter, system-ui, sans-serif');
  fill('#555555');
  textSize(13);
  const totalCount = tbl ? tbl.getRowCount() : 0;
  text(`${totalCount} applicants · Click a dot to inspect`, width / 2, 46);

  image(mapImage, view.x, view.y, mapImage.width * view.s, mapImage.height * view.s);

  const hit = dotAt(mouseX, mouseY);
  for (const d of dots) {
    const cx = view.x + d.x * view.s;
    const cy = view.y + d.y * view.s;
    const diam = max(11, d.r * 2 * view.s);

    stroke(255);
    strokeWeight(2);
    if (d === hit) {
      fill('#f5d418');
    } else if (d.isPooled) {
      fill('#4a7c89');
    } else {
      fill('#01576e');
    }
    circle(cx, cy, diam);

    if (d.isPooled) {
      noStroke();
      fill('#4a7c89');
      textSize(11);
      textAlign(CENTER, TOP);
      text('Pooled', cx, cy + diam / 2 + 4);
    }
  }
  cursor(hit ? HAND : ARROW);

  if (hit) {
    const label = `${hit.name}: ${hit.rows.length}`;
    textFont('Inter, system-ui, sans-serif');
    textSize(13);
    textAlign(LEFT, CENTER);
    noStroke();
    fill('#1a1a1a');
    rect(mouseX + 12, mouseY - 26, textWidth(label) + 16, 24, 6);
    fill(255);
    text(label, mouseX + 20, mouseY - 14);
  }
}

function dotAt(mx, my) {
  if (panel.elt.style.display !== 'none' && mx > width - panel.elt.offsetWidth) return null;
  return dots.find(d =>
    dist(mx, my, view.x + d.x * view.s, view.y + d.y * view.s) <= max(9, d.r * view.s));
}

function mousePressed() {
  if (panel.elt.style.display !== 'none' && mouseX > width - panel.elt.offsetWidth) return;
  const d = dotAt(mouseX, mouseY);
  if (d) showRegion(d);
  else panel.hide();
}

function showRegion(d) {
  const tbl = tables[activeYear];
  const total = tbl.getRowCount();
  const cols = tbl.columns || [];

  let html = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <span style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#666;">${activeYear} Cohort</span>
        <h2 style="margin:2px 0 4px;font-family:Georgia,serif;font-size:20px;font-weight:normal;">${d.name}</h2>
        <p style="margin:0;font-size:13px;color:#555;">${d.rows.length} of ${total} applicants (${Math.round(100 * d.rows.length / total)}%)</p>
      </div>
      <button id="close" style="background:none;border:1px solid #ccc;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;">Close</button>
    </div>
    <hr style="border:0;border-top:1px solid #e2e0d8;margin:16px 0;">
  `;

  for (const [title, column] of QUESTIONS) {
    if (cols.length && !cols.includes(column)) continue; // Skip if a year's CSV doesn't include this question

    const counts = {};
    for (const row of d.rows) {
      let value = (row.getString(column) || '').trim() || 'No answer';
      if (value === 'Socializaion') value = 'Socializing';
      counts[value] = (counts[value] || 0) + 1;
    }

    const numeric = column === 'age' || column.startsWith('Previous');
    const entries = Object.entries(counts).sort((a, b) =>
      numeric ? Number(a[0]) - Number(b[0]) : b[1] - a[1]);

    html += `<h3 style="margin:20px 0 8px;font-size:13px;font-weight:600;color:#222;">${title}</h3>`;
    for (const [value, n] of entries) {
      const pct = Math.round((100 * n) / d.rows.length);
      html += `
        <div class="bar-row" title="${value}: ${n} applicants (${pct}%)" style="margin-bottom:8px;padding:4px 6px;border-radius:6px;transition:background 0.15s;">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px;">
            <span>${value}</span>
            <span style="color:#555;"><b>${n}</b> (${pct}%)</span>
          </div>
          <div style="height:7px;background:#e6e4dc;border-radius:4px;overflow:hidden;">
            <div style="height:100%;background:#01576e;width:${pct}%;border-radius:4px;"></div>
          </div>
        </div>`;
    }
  }

  panel.html(html);
  panel.show();
  panel.elt.scrollTop = 0;

  document.getElementById('close').onclick = () => panel.hide();
  panel.elt.querySelectorAll('.bar-row').forEach(el => {
    el.onmouseenter = () => (el.style.background = '#f0efe9');
    el.onmouseleave = () => (el.style.background = 'transparent');
  });
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
