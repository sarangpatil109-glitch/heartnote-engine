/* JavaScript Gift - Interactive Gift Box Opening, Dynamic Screen Confetti Burst, Coupon Revealed */

function initGiftReveal() {
  const giftBox = q('.gift-box');
  const container = q('.gift-box-container');
  const rewardElement = q('.gift-reward');

  if (!giftBox) return;

  giftBox.addEventListener('click', () => {
    if (giftBox.classList.contains('is-opened')) return;

    // Trigger open state
    giftBox.classList.add('is-opened');
    
    // Confetti burst
    createConfettiBurst();

    // Reveal the coupon and rewards
    setTimeout(() => {
      container.classList.add('revealed');
    }, 600);
  });
}

function createConfettiBurst() {
  const colors = ['#dfba73', '#e0a899', '#7c2635', '#faf7f2', '#dfba73', '#e0a99e'];
  const confettiCount = 120;
  
  for (let i = 0; i < confettiCount; i++) {
    const p = document.createElement('div');
    p.style.position = 'fixed';
    p.style.width = `${Math.random() * 8 + 6}px`;
    p.style.height = `${Math.random() * 12 + 6}px`;
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    p.style.borderRadius = '2px';
    p.style.zIndex = '18000';
    p.style.pointerEvents = 'none';
    
    // Spawn at center of gift box
    const rect = q('.gift-box').getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    
    p.style.left = `${startX}px`;
    p.style.top = `${startY}px`;
    
    // Explode angles
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 15 + 10;
    const velX = Math.cos(angle) * speed;
    const velY = Math.sin(angle) * speed - 8; // upward bias
    
    document.body.appendChild(p);
    
    let x = startX;
    let y = startY;
    let gravity = 0.5;
    let drag = 0.98;
    let rot = Math.random() * 360;
    let rotSpeed = (Math.random() - 0.5) * 15;
    let opacity = 1;
    
    let currentVelX = velX;
    let currentVelY = velY;
    
    function update() {
      currentVelX *= drag;
      currentVelY *= drag;
      currentVelY += gravity;
      
      x += currentVelX;
      y += currentVelY;
      rot += rotSpeed;
      opacity -= 0.015;
      
      p.style.transform = `translate(${x - startX}px, ${y - startY}px) rotate(${rot}deg)`;
      p.style.opacity = opacity;
      
      if (opacity > 0 && y < window.innerHeight + 10) {
        requestAnimationFrame(update);
      } else {
        p.remove();
      }
    }
    
    requestAnimationFrame(update);
  }
}

