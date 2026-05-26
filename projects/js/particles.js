/* ==========================================
   PARTICLES.JS - Canvas Sparkles & Ambient Particle Systems
   ========================================== */

let canvas = null;
let ctx = null;
let particles = [];
let ambientParticles = [];
let animationFrameId = null;

// Throttling for cursor sparkles
let lastMousePos = { x: 0, y: 0 };
const mouseMoveThreshold = 18; // px before spawning a trail sparkle

// Celebration/Sparkle Particle class
class Particle {
  constructor(x, y, isTrail = false) {
    this.x = x;
    this.y = y;
    this.isTrail = isTrail;
    
    // Curated design system colors
    const colors = [
      '#a855f7', // purple
      '#ec4899', // hot pink
      '#06b6d4', // neon cyan
      '#f59e0b', // gold
      '#d8b4fe', // light purple
      '#ffffff'  // white sparkle
    ];
    this.color = colors[Math.floor(Math.random() * colors.length)];
    
    // Trail sparkles are smaller
    this.size = isTrail ? Math.random() * 3 + 1.5 : Math.random() * 6 + 3.5;
    
    // Movement vectors
    if (isTrail) {
      // Float slowly upwards and sideways
      this.vx = Math.random() * 1 - 0.5;
      this.vy = Math.random() * -1.2 - 0.3;
      this.decay = Math.random() * 0.02 + 0.015;
    } else {
      // Radial explosion for task completion
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 4;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed - Math.random() * 3;
      this.decay = Math.random() * 0.014 + 0.01;
    }
    
    this.gravity = isTrail ? 0.01 : 0.16; // gravity pulls celebration items down
    this.friction = isTrail ? 0.99 : 0.95;
    
    this.alpha = 1;
    this.spin = Math.random() * 0.16 - 0.08;
    this.angle = Math.random() * Math.PI * 2;
    
    // Shapes: 0=circle, 1=star/cross, 2=rect
    this.shapeType = isTrail ? 1 : Math.floor(Math.random() * 3);
  }

  update() {
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += this.gravity;
    
    this.x += this.vx;
    this.y += this.vy;
    
    this.angle += this.spin;
    this.alpha -= this.decay;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = this.color;
    
    ctx.shadowBlur = this.isTrail ? 6 : 12;
    ctx.shadowColor = this.color;

    if (this.shapeType === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.shapeType === 1) {
      // Star / Cross
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(0, -this.size * 1.4);
        ctx.lineTo(this.size * 0.3, -this.size * 0.3);
        ctx.rotate(Math.PI / 2);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-this.size, -this.size / 2, this.size * 2, this.size);
    }
    
    ctx.restore();
  }
}

// Ambient Background Bubble class (floating in backdrop)
class AmbientBubble {
  constructor() {
    this.reset(true);
  }

  reset(randomY = false) {
    this.x = Math.random() * canvas.width;
    this.y = randomY ? Math.random() * canvas.height : canvas.height + 50;
    this.size = Math.random() * 40 + 20; // larger soft orbs
    this.vy = -(Math.random() * 0.3 + 0.15); // very slow upward
    this.vx = Math.random() * 0.2 - 0.1;
    this.alpha = Math.random() * 0.12 + 0.03; // extremely faint
    
    const purpleColors = ['#a855f7', '#ec4899', '#06b6d4'];
    this.color = purpleColors[Math.floor(Math.random() * purpleColors.length)];
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    
    // Reset if float off screen
    if (this.y < -this.size || this.x < -this.size || this.x > canvas.width + this.size) {
      this.reset(false);
    }
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    
    // Glowing gradient fill
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
    grad.addColorStop(0, this.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();
    
    ctx.restore();
  }
}

// Sizing reactivity
function resizeCanvas() {
  if (canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}

// Primary loop
function updateCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // 1. Draw and update Ambient Background Bubbles
  ambientParticles.forEach(b => {
    b.update();
    b.draw();
  });
  
  // 2. Draw and update Active Celebration/Trail Particles
  particles = particles.filter(p => p.alpha > 0);
  particles.forEach(p => {
    p.update();
    p.draw();
  });
  
  // Keep animating as long as we have trails or bubbles
  // Ambient bubbles run constantly so we keep loop alive
  animationFrameId = requestAnimationFrame(updateCanvas);
}

// Initialize particles engine
export function initParticles() {
  canvas = document.getElementById('celebration-canvas');
  if (!canvas) return;
  
  ctx = canvas.getContext('2d');
  resizeCanvas();
  
  window.addEventListener('resize', resizeCanvas);
  
  // Seed background bubbles (approx. 22 based on screen size)
  const bubbleCount = Math.floor(window.innerWidth / 80);
  for (let i = 0; i < bubbleCount; i++) {
    ambientParticles.push(new AmbientBubble());
  }

  // Setup cursor trails listener
  window.addEventListener('mousemove', (e) => {
    const dist = Math.hypot(e.clientX - lastMousePos.x, e.clientY - lastMousePos.y);
    if (dist > mouseMoveThreshold) {
      // Spawn 1-2 small sparkle trails
      particles.push(new Particle(e.clientX, e.clientY, true));
      lastMousePos = { x: e.clientX, y: e.clientY };
    }
  });
  
  // Start loop immediately to render ambient background bubbles
  if (!animationFrameId) {
    updateCanvas();
  }
}

// Celebration burst trigger
export function startCelebration(x, y) {
  if (!canvas || !ctx) return;
  
  const targetX = x !== undefined ? x : window.innerWidth / 2;
  const targetY = y !== undefined ? y : window.innerHeight / 2;
  
  // Spawn 50-70 sparklers
  const count = 55 + Math.floor(Math.random() * 20);
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(targetX, targetY, false));
  }
}
