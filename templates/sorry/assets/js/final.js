/* ==========================================================================
   FINAL FORGIVENESS & CELEBRATION ENGINE (Premium Apology Template)
   ========================================================================== */


function initForgivenessEngine() {
  const yesBtn = qs('#final-yes-btn');
  const noBtn = qs('#final-no-btn');
  const canvas = qs('#confetti-canvas');

  if (!yesBtn || !noBtn || !canvas) return;

  const ctx = canvas.getContext('2d');
  let animationFrameId;
  let confetti = [];
  const colors = ['#e0a96d', '#b76e79', '#f5f5f7', '#ffccd5', '#ffe5ec'];

  // Resize canvas
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });

  class ConfettiPiece {
    constructor() {
      this.x = Math.random() * canvas.width;
      this.y = -20;
      this.size = Math.random() * 8 + 4;
      this.speedX = Math.random() * 4 - 2;
      this.speedY = Math.random() * 5 + 3;
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.rotation = Math.random() * 360;
      this.rotationSpeed = Math.random() * 6 - 3;
    }

    update() {
      this.y += this.speedY;
      this.x += this.speedX + Math.sin(this.y / 30) * 0.5;
      this.rotation += this.rotationSpeed;
      
      if (this.y > canvas.height + 20) {
        this.y = -20;
        this.x = Math.random() * canvas.width;
      }
    }

    draw() {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rotation * Math.PI) / 180);
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
      ctx.restore();
    }
  }

  function startConfettiLoop() {
    confetti = [];
    for (let i = 0; i < 150; i++) {
      confetti.push(new ConfettiPiece());
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confetti.forEach(p => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(animate);
    }

    animate();
  }

  // YES action
  yesBtn.addEventListener('click', () => {
    startConfettiLoop();
    
    // Smooth elegant alert fade
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(10, 10, 12, 0.95)',
      zIndex: '1000000',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      opacity: '0',
      transition: 'opacity 1.5s ease',
      color: 'var(--color-text-primary)',
      fontFamily: 'var(--font-display)',
      textAlign: 'center',
      padding: 'var(--spacing-md)'
    });

    overlay.innerHTML = `
      <h1 style="font-size: 3.5rem; color: var(--color-gold); margin-bottom: 20px; animation: float 6s ease-in-out infinite;">Thank You, Evelyn</h1>
      <p style="font-family: var(--font-body); font-weight: 300; font-size: 1.1rem; max-width: 600px; line-height: 1.8; color: var(--color-text-secondary);">
        My heart is filled with gratitude. I promise to cherish this path, communicate with absolute love, and protect your precious smile every single day.
      </p>
    `;

    document.body.appendChild(overlay);
    
    setTimeout(() => {
      overlay.style.opacity = '1';
    }, 100);
  });

  // PLAYFUL NO action (Magnetic evasion)
  noBtn.addEventListener('mouseover', () => {
    // Escape mouse position randomly
    const newX = Math.random() * (window.innerWidth - 150);
    const newY = Math.random() * (window.innerHeight - 80);
    
    noBtn.style.position = 'fixed';
    noBtn.style.left = `${newX}px`;
    noBtn.style.top = `${newY}px`;
    noBtn.style.zIndex = '999999';
    noBtn.style.transition = 'all 0.3s ease';
  });
}

