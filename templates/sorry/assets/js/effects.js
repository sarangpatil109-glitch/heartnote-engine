/* ==========================================================================
   VISUAL EFFECTS ENGINE (Premium Apology Template)
   ========================================================================== */


function initEffects() {
  initFireflies();
}

/**
 * Creates and coordinates a high-end, responsive fireflies canvas
 */
function initFireflies() {
  const canvas = qs('#hero-fireflies');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let animationFrameId;
  let particles = [];
  const maxParticles = 65; // Balanced density

  // Dimensions
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  // Mouse State
  const mouse = {
    x: null,
    y: null,
    radius: 120, // Interaction radius
  };

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
  });

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Particle Class Definition
  class Firefly {
    constructor() {
      this.reset();
      this.y = Math.random() * height; // Distribute evenly on start
    }

    reset() {
      this.x = Math.random() * width;
      this.y = height + 20; // Spawn from the bottom
      this.size = Math.random() * 2 + 0.8;
      this.speedY = -(Math.random() * 0.4 + 0.15); // Drifting upwards
      this.speedX = Math.random() * 0.4 - 0.2;
      this.alpha = Math.random() * 0.6 + 0.2;
      this.flickerSpeed = Math.random() * 0.03 + 0.005;
      this.flickerDir = Math.random() > 0.5 ? 1 : -1;
      this.amplitude = Math.random() * 25 + 5; // Sideways drift amplitude
      this.frequency = Math.random() * 0.005 + 0.002; // Sideways drift frequency
      this.time = Math.random() * 1000;
      
      // Luxury palette selection: Gold, Rose, Soft White
      const colors = ['224, 169, 109', '183, 110, 121', '245, 245, 247'];
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      this.time += 1;
      
      // Floating motion combining upward drift + side-to-side sine waves
      this.y += this.speedY;
      this.x += this.speedX + Math.sin(this.time * this.frequency) * 0.15;

      // Soft flicker
      this.alpha += this.flickerSpeed * this.flickerDir;
      if (this.alpha >= 0.8 || this.alpha <= 0.15) {
        this.flickerDir *= -1;
      }

      // Mouse Interaction (Push particles away gently)
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < mouse.radius) {
          const force = (mouse.radius - dist) / mouse.radius;
          const forceX = (dx / dist) * force * 1.5;
          const forceY = (dy / dist) * force * 1.5;
          
          this.x += forceX;
          this.y += forceY;
        }
      }

      // Recycle if out of bounds
      if (this.y < -10 || this.x < -10 || this.x > width + 10) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      // Glow circle using radial gradient
      const gradient = ctx.createRadialGradient(
        this.x, this.y, 0,
        this.x, this.y, this.size * 3
      );
      gradient.addColorStop(0, `rgba(${this.color}, ${this.alpha})`);
      gradient.addColorStop(0.4, `rgba(${this.color}, ${this.alpha * 0.4})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = gradient;
      ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Initialize Particles
  for (let i = 0; i < maxParticles; i++) {
    particles.push(new Firefly());
  }

  // Anim Loop
  function animate() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.update();
      p.draw();
    });

    animationFrameId = requestAnimationFrame(animate);
  }

  animate();
}

