/* ==========================================================================
   APP ENTIRE ENTRYPOINT (Premium Apology Template)
   ========================================================================== */











// Global interactive state
const AppState = {
  isMuted: true,
  musicStarted: false,
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Loader
  initLoader(() => {
    console.log('Premium Apology Template Loaded.');
    
    // 2. Initialize visual canvas effects (Fireflies)
    initEffects();
    
    // 3. Initialize scroll reveals for all section contents
    initScrollReveal('.reveal-element', 'visible', 0.15);
    
    // 4. Setup luxury cursor tracking glow
    initCursorGlow();

    // 5. Setup CTA button smooth scrolling
    setupCtaScroll();

    // 6. Initialize all remaining modular template elements
    initLetter();
    initGallery();
    initVideos();
    initAudioEngine();
    initRose();
    initGift();
    initForgivenessEngine();
  });
});

/**
 * Handles smooth scrolling from the Hero CTA to the next active section
 */
function setupCtaScroll() {
  const ctaBtn = qs('.btn-luxury');
  if (ctaBtn) {
    ctaBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const nextSection = qs('#letter') || qs('main > section:nth-of-type(2)');
      if (nextSection) {
        nextSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
}

/**
 * Custom modern luxury cursor glow effect
 */
function initCursorGlow() {
  const glow = document.createElement('div');
  glow.classList.add('cursor-glow');
  document.body.appendChild(glow);

  // Styling properties added dynamically to support high performance
  Object.assign(glow.style, {
    position: 'fixed',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(224, 169, 109, 0.05) 0%, rgba(0,0,0,0) 70%)',
    pointerEvents: 'none',
    zIndex: '9999',
    transform: 'translate(-50%, -50%)',
    opacity: '0',
    transition: 'opacity 0.6s ease',
  });

  document.addEventListener('mousemove', (e) => {
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
    if (glow.style.opacity === '0') {
      glow.style.opacity = '1';
    }
  });

  document.addEventListener('mouseleave', () => {
    glow.style.opacity = '0';
  });
}


