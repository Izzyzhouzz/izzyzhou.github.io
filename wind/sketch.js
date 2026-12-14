let w;
let x, y;
let speedMultiplier = 0.5;  // how fast the circle moves
let originalX, originalY;
let gusts = [];
let font = 'Barriecito, cursive'; // loaded by index.html
let placeName = 'Local Weather';
let weatherStatus = 'Finding your location...';

// ---- helpers that plain p5.js does not have ----
function rgb(r, g, b) { return color(r, g, b); }
function nfd(n, places) { return Number(n).toFixed(places); }

// live weather from Open-Meteo (free, no key)
function requestWeather(lat, lon) {
  const weather = { ready: false };
  const url = 'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}` +
    '&current=temperature_2m,wind_speed_10m,wind_direction_10m' +
    '&hourly=wind_gusts_10m&forecast_hours=24&temperature_unit=fahrenheit&wind_speed_unit=mph';
  const update = () => fetch(url)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      weather.getTemperature = () => data.current.temperature_2m;
      weather.getWindSpeed = () => data.current.wind_speed_10m;
      weather.getWindDirection = () => data.current.wind_direction_10m;
      weather.getWindGust = () => data.hourly.wind_gusts_10m;
      weather.ready = true;
    })
    .catch(() => { weatherStatus = 'Could not load the weather. Please try again later.'; });
  update();
  weather.timer = setInterval(update, 15 * 60 * 1000);
  return weather;
}

function hoursMinutesSeconds() {
  return new Date().toTimeString().slice(0, 8);
}

function setup() {
  createCanvas(375, 667);
  originalX = x = width / 2;
  originalY = y = height / 2;
  // show Boston right away if location is unavailable or slow
  const useBoston = () => {
    if (w) return;
    placeName = 'Boston Weather';
    w = requestWeather(42.36, -71.06);
  };
  if (!navigator.geolocation) {
    useBoston();
    return;
  }
  weatherStatus = 'Requesting location permission...';
  const fallback = setTimeout(useBoston, 6000);
  navigator.geolocation.getCurrentPosition(
    position => {
      clearTimeout(fallback);
      if (w) clearInterval(w.timer);
      placeName = 'Local Weather';
      weatherStatus = 'Loading local weather...';
      w = requestWeather(position.coords.latitude, position.coords.longitude);
    },
    () => { clearTimeout(fallback); useBoston(); }
  );
}

function draw() {
  if (w && w.ready) {
    drawWeather();
  } else {
    background('#283A5B');
    noStroke();
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(18);
    text(weatherStatus, 20, height / 2 - 50, width - 40, 100);
  }
}

// background, sun/moon and text colors by hour of day
function skyColors(hour) {
  if (hour >= 5 && hour < 7) return ['#FFD1A1', rgb(255, 238, 153), rgb(80, 63, 74)];
  if (hour >= 7 && hour < 10) return ['#FFECB3', rgb(255, 245, 114), rgb(32, 57, 76)];
  if (hour >= 10 && hour < 15) return ['#B3E5FC', rgb(255, 224, 22), rgb(0, 45, 71)];
  if (hour >= 15 && hour < 18) return ['#9FD3FF', rgb(255, 159, 71), rgb(0, 109, 94)];
  if (hour >= 18 && hour < 20) return ['#FFB48F', rgb(255, 98, 0), rgb(73, 0, 0)];
  return ['#283A5B', rgb(255, 244, 191), rgb(255, 247, 223)];
}

function drawWeather() {
  const [bgColor, sunColor, tColor] = skyColors(new Date().getHours());
  const speed = w.getWindSpeed();
  const temp = w.getTemperature();
  const direction = w.getWindDirection();
  gusts = w.getWindGust('hours');
  const gustVal = round(gusts[0]);
  const level = speed <= 10 ? 0 : speed <= 15 ? 1 : speed <= 20 ? 2 : speed <= 25 ? 3 : 4;
  const circleSize = 12 + 3 * level;
  const legend = [rgb(122, 207, 255), rgb(230, 190, 255), rgb(173, 245, 190),
                  rgb(253, 253, 150), rgb(255, 182, 193)];
  const circleColor = legend[level];

  background(bgColor);
  textAlign(CENTER, CENTER);

  // wind speed legend
  stroke(0, 101, 194);
  strokeWeight(4);
  [55, 79, 100, 119, 135].forEach((ly, i) => {
    fill(legend[4 - i]);
    circle(20, ly, 24 - 3 * i);
  });

  noStroke();
  fill(tColor);
  textFont(font);
  textSize(20);
  text('Wind Speed', 70, 15);
  textSize(15);
  text('(hourly mph)', 70, 33);
  textSize(18);
  text('<10', 70, 135);
  text('10-15', 70, 118);
  text('16-20', 70, 99);
  text('21-25', 70, 78);
  text('>25', 70, 55);
  textSize(30);
  text(placeName, 200, 75);
  text(round(temp) + '°F', 200, 130);

  strokeWeight(2);
  fill(sunColor);
  circle(width / 2, height / 2, 350);

  // bubble gun, turned to the wind direction
  push();
  translate(width / 2, height / 2);
  rotate(radians(direction - 90));
  stroke(0, 45, 94);
  fill(0, 226, 151);
  rect(-10, -20, 70, 30);   // body
  fill(255, 120, 150);
  rect(-5, 10, 25, 50);     // handle
  fill(255, 142, 76);
  rect(55, -10, 23, 15);    // barrel
  fill(255, 200, 0);
  arc(18, 10, 30, 30, 0, HALF_PI); // trigger
  fill(255, 187, 0);
  stroke(0, 101, 194);
  [52, 40, 28, 16].forEach(by => circle(6, by, 10)); // bubble container
  pop();

  // the bubble drifts with the wind
  const angle = radians(direction - 90);
  x += cos(angle) * speed * speedMultiplier;
  y += sin(angle) * speed * speedMultiplier;
  const fromCenter = dist(x, y, width / 2, height / 2);

  fill(circleColor);
  stroke(0, 101, 194);
  circle(x, y, circleSize);
  // one small bubble per mph of gust, in rings of ten
  if (fromCenter > 60) {
    for (let i = 0; i < gustVal; i++) {
      const ring = floor(i / 10);
      const r = circleSize + 1 + ring * 10;
      circle(x + cos(i * TWO_PI / 10) * r, y + sin(i * TWO_PI / 10) * r, circleSize * 0.2);
    }
  }

  // gust icon, top right
  stroke(tColor);
  for (let i = 0; i < 10; i++) {
    circle(320 + cos(i * TWO_PI / 10) * 13, 60 + sin(i * TWO_PI / 10) * 13, circleSize * 0.2);
  }
  noStroke();
  fill(tColor);
  textSize(18);
  text('Strength of', 320, 10);
  text('Wind Gust!', 320, 30);

  if (fromCenter >= 175) {
    x = originalX;
    y = originalY;
  }

  textSize(25);
  text('Wind Speed: ' + nfd(speed, 1) + ' mph', width / 2, 530);
  text('Wind Gust: ' + gustVal + ' mph', width / 2, 560);
  text('Wind Direction: ' + round(direction) + '°', width / 2, 590);
  text('Time: ' + hoursMinutesSeconds(), width / 2, 640);
}
