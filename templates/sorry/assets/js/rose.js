/* ==========================================================================
   INTERACTIVE ROSE MODULE (Premium Apology Template)
   ========================================================================= */


function initRose() {
  const trigger = qs('#interactive-rose-trigger');
  const msg = qs('#rose-bloom-msg');
  const glow = qs('#rose-glow');
  const petalLeft = qs('#petal-l');
  const petalRight = qs('#petal-r');

  if (!trigger) return;

  let state = 0; // 0 = closed, 1 = bloomed, 2 = petals flying

  trigger.addEventListener('click', () => {
    if (state === 0) {
      // Step 1: Bloom
      if (petalLeft && petalRight) {
        petalLeft.style.transform = 'translateX(-8px) rotate(-18deg) scale(1.1)';
        petalRight.style.transform = 'translateX(8px) rotate(18deg) scale(1.1)';
      }
      if (glow) glow.style.opacity = '1';
      if (msg) msg.classList.add('show');
      
      state = 1;
    } else if (state === 1) {
      // Step 2: Flying petals
      spawnFallingPetals();
      state = 2;
    } else {
      // Re-trigger flying petals
      spawnFallingPetals();
    }
  });
}

/**
 * Creates luxury falling rose petals that drift across the viewport
 */
function spawnFallingPetals() {
  const maxPetals = 20;
  
  for (let i = 0; i < maxPetals; i++) {
    const petal = document.createElement('div');
    petal.classList.add('floating-petal');
    document.body.appendChild(petal);

    // Apply elegant physical styles dynamically
    const size = Math.random() * 15 + 15;
    const drift = Math.random() * 200 - 100; // Drift sideways
    const rotation = Math.random() * 360;
    const duration = Math.random() * 4 + 4; // 4 to 8 seconds

    Object.assign(petal.style, {
      position: 'fixed',
      top: '-20px',
      left: `${Math.random() * 100}vw`,
      width: `${size}px`,
      height: `${size * 0.8}px`,
      background: 'radial-gradient(circle, #ca3e4e 0%, #a42635 100%)',
      borderRadius: '50% 0 50% 50%',
      pointerEvents: 'none',
      zIndex: '99999',
      opacity: '0.8',
      animation: `petal-fall ${duration}s linear forwards`,
      '--drift': `${drift}px`,
      '--rotation': `${rotation}deg`
    });

    // Remove element after fall completes
    setTimeout(() => {
      petal.remove();
    }, duration * 1000);
  }
}

