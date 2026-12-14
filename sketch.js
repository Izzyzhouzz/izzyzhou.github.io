// Floyd applicant map 2024-2026: pick a year, click a dot, hover the buttons.
// Needs china_map.png and floyd_all.csv next to this file.
let mapImage, dataTable;
let selectedCity = null;
let translateX = 0, translateY = 0, scaleFactor = 1;
let dragging = false, previousMouse = { x: 0, y: 0 };

// Province value in the CSV -> [x, y] in the map image's own pixels
const SPOTS = {
  'Beijing': [1250, 543], 'Shanghai': [1441, 862], 'Tianjin City': [1286, 568],
  'Jiangsu Province': [1363, 829], 'Zhejiang Province': [1399, 902],
  'Shandong Province': [1283, 667], 'Hunan Province': [1158, 1000],
  'Chongqing City': [951, 939], 'Guangdong Province': [1191, 1195],
  'Taiwan Province': [1420, 1140], 'Liaoning Province': [1456, 452],
  'Guizhou Province': [947, 1053], 'Sichuan Province': [849, 897],
  'Gansu Province': [876, 695], 'Anhui Province': [1299, 852],
  'Shaanxi Province': [1039, 763], 'Hubei Province': [1214, 915],
  'Guangxi Zhuang Autonomous Region': [1011, 1189],
  'Hebei Province': [1203, 605], 'Henan Province': [1190, 740],
  'Jiangxi Province': [1268, 980], 'Yunnan Province': [798, 1122]
};

// button label, chart title, CSV column (null = region squares)
const BUTTONS = [
  ['Region', 'Region', null],
  ['Information\nSource', 'Information Source', 'source'],
  ['Gender', 'Gender', 'gender'],
  ['Age', 'Age', 'age'],
  ['Knowledge\nBackground', 'Books/Theories Mentioned', 'books'],
  ['Philosophical\nInterests', 'Philosophical Interest', 'interest'],
  ['What makes\nyou feel\nhappy?', 'Happiness Source', 'happy'],
  ['What makes\nyou feel\nconfused?', 'Confusion Source', 'confused'],
  ['Expectations\nto the camp', 'Camp Expectation', 'expect'],
  ['Been A\nParticipant?', 'Participation History', 'visits'],
  ['2025 Big\nQuestion', 'Big Question Chosen', 'bigq']
];
const TABS = ['All', '2024', '2025', '2026'];
let tab = 'All';

// shorter wording for long answers, so labels fit under the bars
const SHORT = {
  'AI, Society and Big Questions': 'AI, Society\n& Big\nQuestions',
  'No clear answer': 'No clear\nanswer',
  'Socializaion': 'Socializing',
  'Identity Formation and Self Awareness': 'Identity\nFormation',
  'Modernism, Rationalism, Post Modernism': 'Modernism\nPost\nModernism',
  'Existentialism, Absurdism, Nihilism': 'Existential-\nism\nAbsurdism\nNihilism',
  'connection/company': 'Connection\n& Company',
  'external recognitions': 'External\nRecog-\nnition',
  'self growth and exploration': 'Self\nGrowth',
  'Exploration and self-improvements': 'Self\nExploration',
  'Learning philosophical ideas': 'Learning\nPhilosophy',
  'connections and discussions': 'Connections\n& Discussions'
};

const BLUES = [[0,24,56], [0,18,122], [0,0,212], [0,110,237], [0,167,255],
               [90,208,255], [151,241,255], [238,245,255], [238,245,255]];
const PANEL = { x: 140, y: 60, w: 1200, h: 840 };
let dots = [];

function preload() {
  mapImage = loadImage('china_map.png');
  dataTable = loadTable('floyd_all.csv', 'csv', 'header');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Chalkduster, cursive'); // no font file to host

  buildDots();
}

// applicants in the selected year
function tabRows() {
  return dataTable.getRows().filter(r => tab === 'All' || r.getString('year') === tab);
}

function buildDots() {
  const all = tabRows();
  dots = [];
  for (const name in SPOTS) {
    const rows = all.filter(r => r.getString('province') === name);
    if (rows.length) dots.push({ name, rows, x: SPOTS[name][0], y: SPOTS[name][1] });
  }
  // biggest regions get the biggest, darkest dots
  dots.sort((a, b) => b.rows.length - a.rows.length);
  dots.forEach((d, i) => {
    d.r = min(30, 9 + 1.8 * Math.sqrt(d.rows.length));
    d.color = BLUES[min(i, BLUES.length - 1)];
  });
}

function drawTabs() {
  const s = panelScale();
  push();
  scale(s);
  TABS.forEach((name, i) => {
    stroke(1, 87, 110);
    strokeWeight(2);
    fill(name === tab ? color(245, 212, 24) : color(255));
    rect(20, 100 + i * 60, 105, 48, 6);
    noStroke();
    fill(1, 87, 110);
    textAlign(CENTER, CENTER);
    textSize(20);
    text(name, 72, 124 + i * 60);
  });
  pop();
}

function tabAt(mx, my) {
  const s = panelScale();
  return TABS.find((name, i) => mx >= 20 * s && mx <= 125 * s &&
    my >= (100 + i * 60) * s && my <= (148 + i * 60) * s);
}

// map image pixels -> canvas units before zoom and pan
function baseScale() {
  return min(width / mapImage.width, (height - 90) / mapImage.height);
}

// shrink the info panel if the window is smaller than it
function panelScale() {
  return min(1, width / (PANEL.x + PANEL.w + 20), height / (PANEL.y + PANEL.h + 20));
}

// left edge that centers the map
function mapLeft() {
  return (width - mapImage.width * baseScale()) / 2;
}

function dotAt(mx, my) {
  const b = baseScale();
  const x = (mx - translateX) / scaleFactor;
  const y = (my - translateY) / scaleFactor;
  return dots.find(d => dist(x, y, mapLeft() + d.x * b, 90 + d.y * b) <= max(6, d.r * b));
}

function draw() {
  background(255);
  const b = baseScale();

  push();
  translate(translateX, translateY);
  scale(scaleFactor);
  image(mapImage, mapLeft(), 90, mapImage.width * b, mapImage.height * b);
  noStroke();
  fill(1, 87, 110);
  textAlign(CENTER, TOP);
  textSize(min(30, width / 36));
  text('Floyd Philosophy Summer Camp', width / 2, 10);
  text(`Applicant Distributions: ${tab === 'All' ? '2024-2026' : tab}`, width / 2, 52);
  stroke(0);
  strokeWeight(1.5);
  for (const d of dots) {
    fill(d.color);
    circle(mapLeft() + d.x * b, 90 + d.y * b, d.r * 2 * b);
  }
  pop();

  cursor(!selectedCity && dotAt(mouseX, mouseY) ? HAND : ARROW);
  if (selectedCity) drawPanel();
  drawTabs();
}

function drawPanel() {
  const s = panelScale();
  const mx = mouseX / s, my = mouseY / s;
  push();
  scale(s);

  fill(1, 87, 110);
  stroke(0);
  strokeWeight(2);
  rect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  noStroke();
  fill(184, 255, 255);
  textAlign(LEFT, TOP);
  textSize(22);
  text(`Hover over boxes to learn more about applicants of ${selectedCity.name}`,
       PANEL.x + 20, PANEL.y + 20);

  let hovered = null;
  BUTTONS.forEach((button, i) => {
    const x = 160 + (i % 2) * 200;
    const y = 150 + floor(i / 2) * 122;
    const over = mx >= x && mx <= x + 185 && my >= y && my <= y + 108;
    if (over) hovered = button;
    stroke(0);
    strokeWeight(2);
    fill(over ? color(245, 212, 24) : color(2, 141, 177));
    rect(x, y, 185, 108);
    noStroke();
    fill(184, 255, 255);
    textAlign(LEFT, TOP);
    textSize(19);
    textLeading(25);
    text(button[0], x + 6, y + 8);
  });

  if (hovered) drawChart(hovered);
  pop();
}

function drawChart([, title, column]) {
  const rows = selectedCity.rows;
  const total = tabRows().length;
  fill(184, 255, 255);
  stroke(1, 87, 110);
  strokeWeight(1);
  rect(600, 160, 700, 660);

  noStroke();
  fill(1, 87, 110);
  textAlign(CENTER, CENTER);
  textSize(20);
  text(`${title} Distribution\n(${selectedCity.name})`, 950, 205);

  if (!column) {
    // one square per applicant, this region highlighted
    text(`${total} Total Applicants | ${rows.length} from this region`, 950, 270);
    stroke(0);
    for (let i = 0; i < total; i++) {
      fill(i < rows.length ? color(245, 212, 24) : color(255));
      square(731 + (i % 20) * 22, 320 + floor(i / 20) * 22, 19);
    }
    return;
  }

  // blank means that year's form did not ask this
  const counts = {};
  const years = new Set();
  let answered = 0;
  for (const row of rows) {
    const value = row.getString(column).trim();
    if (!value) continue;
    counts[value] = (counts[value] || 0) + 1;
    years.add(row.getString('year'));
    answered++;
  }
  if (!answered) {
    text('No data for this question in this selection', 950, 450);
    return;
  }
  const numeric = column === 'age' || column === 'books';
  const keys = Object.keys(counts).sort((a, c) =>
    numeric ? a - c : counts[c] - counts[a]);
  text(`${answered} of ${rows.length} applicants, from ${[...years].sort().join(', ')}`, 950, 260);

  const slot = min(130, 680 / keys.length);
  const left = 950 - (slot * keys.length) / 2;
  const perColumn = max(20, ceil(max(Object.values(counts)) / 3));
  const step = 400 / perColumn;
  keys.forEach((key, i) => {
    const n = counts[key];
    const columns = ceil(n / perColumn);
    const size = min(step - 2, (slot - 8) / columns);
    const center = left + slot * (i + 0.5);
    stroke(50);
    fill(245, 212, 24);
    for (let j = 0; j < n; j++) {
      square(center - (columns * size) / 2 + floor(j / perColumn) * size,
             720 - ((j % perColumn) + 1) * step, size);
    }
    noStroke();
    fill(1, 87, 110);
    textAlign(CENTER, CENTER);
    textSize(18);
    text(n, center, 706 - min(n, perColumn) * step);
    textAlign(CENTER, TOP);
    textSize(12);
    textLeading(15);
    text(SHORT[key] || key.replace(/ /g, '\n'), center, 730);
  });
}

function mousePressed() {
  fullscreen(true);
  const picked = tabAt(mouseX, mouseY);
  if (picked) {
    tab = picked;
    buildDots();
    if (selectedCity) {
      // keep the same region open in the new year
      const name = selectedCity.name;
      selectedCity = dots.find(d => d.name === name) || { name, rows: [] };
    }
    return;
  }
  if (selectedCity) {
    // click outside the panel to close it
    const s = panelScale();
    const mx = mouseX / s, my = mouseY / s;
    if (mx < PANEL.x || mx > PANEL.x + PANEL.w || my < PANEL.y || my > PANEL.y + PANEL.h) {
      selectedCity = null;
    }
    return;
  }
  const d = dotAt(mouseX, mouseY);
  if (d) {
    selectedCity = d;
    return;
  }
  dragging = true;
  previousMouse = { x: mouseX, y: mouseY };
}

function mouseDragged() {
  if (!dragging) return;
  translateX += mouseX - previousMouse.x;
  translateY += mouseY - previousMouse.y;
  previousMouse = { x: mouseX, y: mouseY };
}

function mouseReleased() {
  dragging = false;
}

function mouseWheel(event) {
  const zoom = event.delta > 0 ? 0.95 : 1.05;
  if (scaleFactor * zoom < 0.5 || scaleFactor * zoom > 3.5) return false;
  translateX = mouseX - (mouseX - translateX) * zoom;
  translateY = mouseY - (mouseY - translateY) * zoom;
  scaleFactor *= zoom;
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
