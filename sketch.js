let video;
let detailStep;
let thresholdVal = 175;
let isMobileDevice;
let facingMode = 'user'; // 'user' = přední kamera, 'environment' = zadní kamera
let videoPlaying = true;
let screenshotImage;

function isMobile() {
  // Jednoduchá detekce mobilu přes user agent a velikost
  let check = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);
  return check || window.innerWidth <= 540;
}

function startVideo(cameraFacing) {
  if (video) {
    video.remove();
  }
  // Nastavíme video na lepší rozlišení s ohledem na mobil i PC
  let vidWidth = isMobileDevice ? 640 : windowWidth;
  let vidHeight = isMobileDevice ? 480 : windowHeight;

  video = createCapture({
    video: {
      facingMode: cameraFacing,
      width: vidWidth,
      height: vidHeight
    },
    audio: false
  }, () => {
    videoPlaying = true;
    screenshotImage = null;
  });
  video.size(vidWidth, vidHeight);
  video.hide();
}

function setup() {
  pixelDensity(2);
  smooth();
  frameRate(60);

  isMobileDevice = isMobile();

  createCanvas(windowWidth, windowHeight);
  // DetailStep nastavíme nízko i na mobilu, aby byla vizualita plynulá
  detailStep = isMobileDevice ? 2 : 1;

  startVideo(facingMode);
}

function draw() {
  background('#9361ff');

  if (screenshotImage) {
    // Při zobrazení snímku se tlačítka nezobrazují
    image(screenshotImage, 0, 0, width, height);
    return;
  }

  video.loadPixels();
  loadPixels();

  const w = video.width;
  const h = video.height;

  const videoAspect = w / h;
  const canvasAspect = width / height;

  let scale, offsetX = 0, offsetY = 0;

  // Zachování poměru stran s cover efektem bez deformace
  if (canvasAspect > videoAspect) {
    scale = height / h;
    offsetX = (width - w * scale) / 2;
  } else {
    scale = width / w;
    offsetY = (height - h * scale) / 2;
  }

  noStroke();

  // Oranžové plochy přesně podle originální vizuály
  fill('#ff5642');
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = (r * 0.4 + g * 0.4 + b * 0.2);
      if (bright > thresholdVal) {
        rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
      }
    }
  }

  // Žluté jemné obrysy (linka) – plynulé a přesné díky nižšímu detailStep
  stroke('#ffff00');
  strokeWeight(0.7);
  noFill();

  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = (r * 0.4 + g * 0.4 + b * 0.2);
      if (bright > thresholdVal) {
        let edge = false;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1]
        ];
        for (let i = 0; i < neighbors.length; i++) {
          let nx = neighbors[i][0];
          let ny = neighbors[i][1];
          let nidx = (ny * w + nx) * 4;
          let nr = video.pixels[nidx];
          let ng = video.pixels[nidx + 1];
          let nb = video.pixels[nidx + 2];
          let nbright = (nr * 0.4 + ng * 0.4 + nb * 0.2);
          if (nbright <= thresholdVal) {
            edge = true;
            break;
          }
        }
        if (edge) {
          rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
        }
      }
    }
  }

  if (isMobileDevice) {
    drawButtons();
  }
}

function drawButtons() {
  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos = height - btnSize - 20;

  // Bílé zaoblené tlačítko (horní) pro přepnutí kamery
  fill(255);
  rect(xPos, yPos - btnSize - spacing, btnSize, btnSize, 20);

  // Černé zaoblené tlačítko (spodní) pro pořízení fotky
  fill(0);
  rect(xPos, yPos, btnSize, btnSize, 20);
}

function mousePressed() {
  if (!isMobileDevice) return;

  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos1 = height - btnSize - 20; // spodní černé
  let yPos2 = yPos1 - btnSize - spacing; // horní bílé

  // Bílé tlačítko - přepnutí kamery
  if (mouseX >= xPos && mouseX <= xPos + btnSize &&
      mouseY >= yPos2 && mouseY <= yPos2 + btnSize) {
    facingMode = (facingMode === 'user') ? 'environment' : 'user';
    startVideo(facingMode);
  }

  // Černé tlačítko - screenshot
  else if (mouseX >= xPos && mouseX <= xPos + btnSize &&
           mouseY >= yPos1 && mouseY <= yPos1 + btnSize) {
    if (videoPlaying) {
      screenshotImage = get();
      videoPlaying = false;
      screenshotImage.loadPixels();
      screenshotImage.save('snapshot', 'png');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (isMobileDevice) {
    detailStep = 2; // nízký detail pro plynulost a zároveň linky
    if (video) video.size(640, 480);
  } else {
    detailStep = 1;
    if (video) video.size(windowWidth, windowHeight);
  }
}
