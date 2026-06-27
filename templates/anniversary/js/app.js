/* Master Application Entry - Coordinates All Premium Modules and Global Event Hooks */











document.addEventListener('DOMContentLoaded', () => {
  // 1. Boot up the luxury preloader first
  initLoader(() => {
    // --- Safe autoplay callback when the couple clicks "Enter Story" ---
    if (window.playBackgroundMusic) {
      window.playBackgroundMusic();
    }
  });

  // 2. Initialize luxurious effects & firefly generators
  initMouseGlow();
  initClickHearts();
  generateAmbientEffects();

  // 3. Kickoff data calculations and music players
  initCountdown('2018-10-14T18:30:00'); // Anniversary start date (champagne met date!)
  initMusicPlayer();
  initVideoPlayer();

  // 4. Initialize visual sliders, grids and timelines
  initGallery();
  initTimeline();
  initMemoryBook();
  initGiftReveal();

  // 5. Fire off scroll reveal transitions
  initScrollReveals();

  // 6. Wax Seal Envelope Interaction
  const envelopeWrap = q('.envelope-wrapper');
  if (envelopeWrap) {
    envelopeWrap.addEventListener('click', () => {
      envelopeWrap.classList.toggle('is-open');
    });
  }

  // 7. Click triggers on flip-cards
  const flipCards = document.querySelectorAll('.flip-card-container');
  flipCards.forEach(card => {
    card.addEventListener('click', () => {
      card.classList.toggle('is-flipped');
    });
  });
});

