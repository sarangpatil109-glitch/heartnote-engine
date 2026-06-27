/* JavaScript Effects - Floating Particles, Drifting Fireflies, Mouse Glow Spotlight */

// 1. Interactive Mouse Glow (Luxury Cursor Spotlight)
function initMouseGlow() {
  const spotlight = document.createElement('div');
  spotlight.style.position = 'fixed';
  spotlight.style.pointerEvents = 'none';
  spotlight.style.width = '600px';
  spotlight.style.height = '600px';
  spotlight.style.borderRadius = '50%';
  spotlight.style.background = 'radial-gradient(circle, rgba(212, 175, 55, 0.05) 0%, rgba(212, 175, 55, 0) 70%)';
  spotlight.style.transform = 'translate(-50%, -50%)';
  spotlight.style.zIndex = '1';
  spotlight.style.transition = 'opacity 0.5s ease';
  spotlight.style.opacity = '0';
  document.body.appendChild(spotlight);

  document.addEventListener('mousemove', (e) => {
    spotlight.style.opacity = '1';
    spotlight.style.left = `${e.clientX}px`;
    spotlight.style.top = `${e.clientY}px`;
  });

  document.addEventListener('mouseleave', () => {
    spotlight.style.opacity = '0';
  });
}

// 2. Click to Spawn Floating Hearts (Highly Premium Micro-interaction)
function initClickHearts() {
  const heartSymbols = ['❤️', '💖', '💕', '🌸', '✨', '💘'];
  
  document.addEventListener('click', (e) => {
    // Avoid triggering on fast button clicks to keep layout clean
    if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.interactive-clickable')) return;
    
    const heart = document.createElement('span');
    heart.innerText = heartSymbols[Math.floor(Math.random() * heartSymbols.length)];
    heart.style.position = 'fixed';
    heart.style.left = `${e.clientX}px`;
    heart.style.top = `${e.clientY}px`;
    heart.style.pointerEvents = 'none';
    heart.style.zIndex = '99999';
    heart.style.fontSize = `${Math.random() * 12 + 16}px`;
    heart.style.userSelect = 'none';
    
    // Animate physics
    const driftX = (Math.random() - 0.5) * 160;
    const rotate = (Math.random() - 0.5) * 90;
    
    heart.style.transition = 'transform 1.8s cubic-bezier(0.1, 0.8, 0.3, 1), opacity 1.8s ease';
    heart.style.transform = 'translate(-50%, -50%) scale(1)';
    heart.style.opacity = '1';
    
    document.body.appendChild(heart);
    
    // Force browser repaint
    heart.getBoundingClientRect();
    
    heart.style.transform = `translate(calc(-50% + ${driftX}px), calc(-50% - 220px)) scale(1.6) rotate(${rotate}deg)`;
    heart.style.opacity = '0';
    
    setTimeout(() => {
      heart.remove();
    }, 1800);
  });
}

// 3. Dynamic Ambient Background Elements Generation (Fireflies & Rose Gold Hearts)
function generateAmbientEffects() {
  const container = document.body;
  
  // Create Fireflies
  const fireflyCount = 28;
  for (let i = 0; i < fireflyCount; i++) {
    const firefly = document.createElement('div');
    firefly.className = 'firefly';
    firefly.style.setProperty('--firefly-size', `${Math.random() * 3 + 2}px`);
    firefly.style.setProperty('--firefly-duration', `${Math.random() * 10 + 10}s`);
    firefly.style.setProperty('--firefly-delay', `${Math.random() * -12}s`);
    firefly.style.setProperty('--firefly-left', `${Math.random() * 100}%`);
    firefly.style.setProperty('--firefly-top', `${Math.random() * 100}%`);
    container.appendChild(firefly);
  }
  
  // Create Floating Hearts in Background
  const particlesCount = 12;
  for (let i = 0; i < particlesCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'floating-particle';
    particle.innerHTML = '❤️';
    particle.style.fontSize = `${Math.random() * 10 + 10}px`;
    particle.style.opacity = '0.15';
    particle.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 150}px`);
    particle.style.setProperty('--drift-duration', `${Math.random() * 10 + 15}s`);
    particle.style.setProperty('--drift-delay', `${Math.random() * -18}s`);
    particle.style.setProperty('--drift-left', `${Math.random() * 100}%`);
    container.appendChild(particle);
  }
}

