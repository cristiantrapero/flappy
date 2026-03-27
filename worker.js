const HTML = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Flappy Cristian 🐦</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #0d1117;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #e6edf3;
    overflow: hidden;
  }
  h1 {
    font-size: 1.4rem;
    margin-bottom: 12px;
    background: linear-gradient(135deg, #6366f1, #06b6d4);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  canvas {
    border: 2px solid #1e2d45;
    border-radius: 12px;
    box-shadow: 0 0 40px rgba(99,102,241,0.2);
    cursor: pointer;
  }
  #info {
    margin-top: 12px;
    font-size: 0.82rem;
    color: #64748b;
    text-align: center;
  }
  #hiscore {
    margin-top: 6px;
    font-size: 0.82rem;
    color: #6366f1;
  }
  a.back {
    margin-top: 16px;
    font-size: 0.8rem;
    color: #64748b;
    text-decoration: none;
    border: 1px solid #1e2d45;
    padding: 6px 16px;
    border-radius: 20px;
    transition: border-color 0.2s, color 0.2s;
  }
  a.back:hover { border-color: #6366f1; color: #e6edf3; }
</style>
</head>
<body>
<h1>Flappy Cristian 🐦</h1>
<canvas id="c" width="360" height="560"></canvas>
<div id="info">Espacio / Click / Tap para volar</div>
<div id="hiscore">🏆 Best: <span id="hi">0</span></div>
<a class="back" href="https://cristiantrapero.es">← cristiantrapero.es</a>

<script>
const c = document.getElementById('c');
const ctx = c.getContext('2d');
const W = c.width, H = c.height;

const GRAVITY = 0.45, FLAP = -8, PIPE_W = 52, GAP = 150, PIPE_SPEED = 2.8, PIPE_INTERVAL = 1600;

let bird, pipes, score, hiScore, state, lastPipe, animId;

const COLORS = {
  sky1: '#0a1628', sky2: '#0d1f3c',
  bird: '#6366f1', birdAcc: '#818cf8',
  pipe: '#1e3a5f', pipeAcc: '#2d5a8e',
  ground: '#111827', groundAcc: '#1a2234',
  text: '#e6edf3', muted: '#64748b',
  accent: '#06b6d4', score: '#f1f5f9'
};

function reset() {
  bird = { x: 80, y: H / 2, vy: 0, rotation: 0, alive: true };
  pipes = [];
  score = 0;
  lastPipe = 0;
  state = 'idle'; // idle, playing, dead
}

function flap() {
  if (state === 'idle') { state = 'playing'; }
  if (state === 'dead') { reset(); return; }
  if (bird.alive) bird.vy = FLAP;
}

function spawnPipe() {
  const topH = 60 + Math.random() * (H - GAP - 160);
  pipes.push({ x: W + 10, topH, scored: false });
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation * Math.PI / 180);

  // Body
  ctx.fillStyle = COLORS.bird;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing
  ctx.fillStyle = COLORS.birdAcc;
  ctx.beginPath();
  ctx.ellipse(-4, 4, 10, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(8, -3, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(10, -3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(11, -4, 1, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(14, -1);
  ctx.lineTo(22, 2);
  ctx.lineTo(14, 5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPipe(p) {
  const radius = 6;
  // Top pipe
  ctx.fillStyle = COLORS.pipe;
  ctx.beginPath();
  ctx.roundRect(p.x, 0, PIPE_W, p.topH - 16, [0, 0, radius, radius]);
  ctx.fill();
  // Top cap
  ctx.fillStyle = COLORS.pipeAcc;
  ctx.beginPath();
  ctx.roundRect(p.x - 6, p.topH - 20, PIPE_W + 12, 20, radius);
  ctx.fill();

  const botY = p.topH + GAP;
  // Bottom cap
  ctx.fillStyle = COLORS.pipeAcc;
  ctx.beginPath();
  ctx.roundRect(p.x - 6, botY, PIPE_W + 12, 20, radius);
  ctx.fill();
  // Bottom pipe
  ctx.fillStyle = COLORS.pipe;
  ctx.beginPath();
  ctx.roundRect(p.x, botY + 16, PIPE_W, H - botY - 16, [radius, radius, 0, 0]);
  ctx.fill();

  // Shimmer
  ctx.fillStyle = 'rgba(99,102,241,0.08)';
  ctx.fillRect(p.x + 8, 0, 8, p.topH - 16);
  ctx.fillRect(p.x + 8, botY + 16, 8, H - botY - 16);
}

function drawGround() {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, H - 60, W, 60);
  ctx.fillStyle = COLORS.groundAcc;
  ctx.fillRect(0, H - 60, W, 4);
  // grid lines
  ctx.strokeStyle = '#1e2d45';
  ctx.lineWidth = 1;
  for (let i = 0; i < W; i += 30) {
    ctx.beginPath();
    ctx.moveTo(i, H - 56);
    ctx.lineTo(i + 15, H - 4);
    ctx.stroke();
  }
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, COLORS.sky1);
  grad.addColorStop(1, COLORS.sky2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Stars
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  const stars = [[30,40],[80,20],[150,60],[220,30],[300,50],[340,15],[60,100],[190,90],[280,110]];
  stars.forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI*2); ctx.fill(); });
}

function drawScore() {
  ctx.fillStyle = COLORS.score;
  ctx.font = 'bold 42px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(score, W / 2, 70);

  ctx.font = '13px -apple-system, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(\`Best: \${hiScore}\`, W / 2, 90);
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(8,12,20,0.75)';
  ctx.fillRect(0, 0, W, H);

  if (state === 'idle') {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 28px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Flappy Cristian', W/2, H/2 - 40);
    ctx.fillStyle = COLORS.accent;
    ctx.font = '16px -apple-system, sans-serif';
    ctx.fillText('Pulsa para empezar', W/2, H/2);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '13px -apple-system, sans-serif';
    ctx.fillText('Espacio · Click · Tap', W/2, H/2 + 28);
  } else if (state === 'dead') {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 32px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', W/2, H/2 - 50);

    ctx.font = '18px -apple-system, sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(\`Puntuación: \${score}\`, W/2, H/2 - 10);

    if (score === hiScore && score > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px -apple-system, sans-serif';
      ctx.fillText('🏆 ¡Nuevo récord!', W/2, H/2 + 20);
    }

    ctx.fillStyle = COLORS.muted;
    ctx.font = '14px -apple-system, sans-serif';
    ctx.fillText('Pulsa para reintentar', W/2, H/2 + 50);
  }
}

function checkCollision(p) {
  const bx = bird.x, by = bird.y, br = 12;
  const px = p.x, pw = PIPE_W;
  if (bx + br > px && bx - br < px + pw) {
    if (by - br < p.topH || by + br > p.topH + GAP) return true;
  }
  return false;
}

let groundScroll = 0;

function loop(ts) {
  animId = requestAnimationFrame(loop);
  drawBackground();

  pipes.forEach(drawPipe);
  drawGround();

  if (state === 'playing') {
    // Physics
    bird.vy += GRAVITY;
    bird.y += bird.vy;
    bird.rotation = Math.min(90, Math.max(-25, bird.vy * 4));

    // Spawn pipes
    if (!lastPipe || ts - lastPipe > PIPE_INTERVAL) {
      spawnPipe();
      lastPipe = ts;
    }

    // Move pipes
    pipes = pipes.filter(p => p.x > -PIPE_W - 20);
    pipes.forEach(p => {
      p.x -= PIPE_SPEED;
      if (!p.scored && p.x + PIPE_W < bird.x) {
        p.scored = true;
        score++;
        if (score > hiScore) {
          hiScore = score;
          localStorage.setItem('flappy_hi', hiScore);
          document.getElementById('hi').textContent = hiScore;
        }
      }
      if (checkCollision(p)) die();
    });

    // Ground / ceiling
    if (bird.y + 14 >= H - 60 || bird.y - 14 <= 0) die();
  }

  drawBird();
  drawScore();

  if (state !== 'playing') drawOverlay();
}

function die() {
  bird.alive = false;
  state = 'dead';
}

function init() {
  hiScore = parseInt(localStorage.getItem('flappy_hi') || '0');
  document.getElementById('hi').textContent = hiScore;
  reset();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); flap(); } });
c.addEventListener('click', flap);
c.addEventListener('touchstart', e => { e.preventDefault(); flap(); }, { passive: false });

init();
</script>
</body>
</html>
`;

export default {
  async fetch(request) {
    return new Response(HTML, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
};
