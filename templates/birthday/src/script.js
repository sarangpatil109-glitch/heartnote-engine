/**
 * Premium Birthday Website Template - Client Script
 * Crafted with luxury styling, high performance, and smooth animations.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Particles Background
  initParticles();

  // 2. Setup Cursor/Card Glow Effects
  initMouseGlow();

  // 3. Setup Magnetic Buttons
  initMagneticButtons();

  // 4. Setup Click Ripple Animations
  initRippleClick();

  // 5. Run Luxury Loader Progress & Transitions
  runLoader();

  // 6. Setup Timeline Scroll Reveal
  initScrollReveal();

  // 7. Setup Memory Gallery Lightbox
  initLightbox();

  // 8. Setup Love Letter Seal and Typing
  initLoveLetter();

  // 9. Setup Birthday Countdown
  initCountdown();

  // 10. Setup Interactive Cake
  initCake();

  // 11. Setup Floating Music Player
  initMusicPlayer();

  // 12. Setup Gift Box Surprise
  initGift();

  // 13. Setup circular Voice Message player
  initVoicePlayer();

  // 14. Setup Friends testimonial carousel
  initWishesCarousel();
});

/* ==================================================
   1. Background Particle System (Fireflies & Stardust)
   ================================================== */
function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  // Resize listener
  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Particle Class
  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.size = Math.random() * 2 + 0.5; // Stardust or glowing firefly
      this.speedX = (Math.random() - 0.5) * 0.3;
      this.speedY = (Math.random() - 0.5) * 0.3 - 0.1; // Gentle upwards drift
      this.opacity = Math.random() * 0.5 + 0.1;
      this.opacitySpeed = Math.random() * 0.01 + 0.002;
      this.growing = Math.random() > 0.5;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      // Wrap around edges
      if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
        this.reset();
      }

      // Smooth pulsing glowing effect
      if (this.growing) {
        this.opacity += this.opacitySpeed;
        if (this.opacity >= 0.8) this.growing = false;
      } else {
        this.opacity -= this.opacitySpeed;
        if (this.opacity <= 0.1) this.growing = true;
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(229, 192, 123, ${this.opacity})`; // Warm Gold glow
      ctx.shadowBlur = this.size * 3;
      ctx.shadowColor = 'rgba(229, 192, 123, 0.4)';
      ctx.fill();
    }
  }

  // Populate particles
  const particleCount = Math.min(60, Math.floor((width * height) / 25000));
  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  // Animation Loop
  function animate() {
    ctx.clearRect(0, 0, width, height);
    ctx.shadowBlur = 0; // Reset shadow for background clear
    
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(animate);
  }

  animate();
}

/* ==================================================
   2. Interactive Card/Glow Pointer Effect
   ================================================== */
function initMouseGlow() {
  document.addEventListener('mousemove', (e) => {
    const cards = document.querySelectorAll('.mouse-glow-card');
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });
}

/* ==================================================
   3. Magnetic Buttons with Luxury Pull Effect
   ================================================== */
function initMagneticButtons() {
  const magneticButtons = document.querySelectorAll('.btn-magnetic');

  magneticButtons.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      // Soft physical pull factor (magnetic pull)
      btn.style.transform = `translate(${x * 0.35}px, ${y * 0.35}px) scale(1.02)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0px, 0px) scale(1)';
    });
  });
}

/* ==================================================
   4. Ripple Click Animation Effects
   ================================================== */
function initRippleClick() {
  document.addEventListener('click', (e) => {
    // Only apply on clickable items or buttons
    const target = e.target.closest('button, .btn-magnetic, .gallery-item, .wish-card, .timeline-card');
    if (!target) return;

    const ripple = document.createElement('span');
    ripple.classList.add('ripple');

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = `${size}px`;

    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    target.appendChild(ripple);

    setTimeout(() => {
      ripple.remove();
    }, 800);
  });
}

/* ==================================================
   5. Luxury Loader Sequence
   ================================================== */
function runLoader() {
  const loader = document.getElementById('luxury-loader');
  const progressBar = document.getElementById('loader-bar');
  const progressText = document.getElementById('loader-progress');
  const heroSection = document.getElementById('hero-section');
  const scrollIndicator = document.getElementById('scroll-indicator');

  if (!loader) return;

  // Find all images and videos to load
  const images = Array.from(document.querySelectorAll('img')).map(img => img.src).filter(Boolean);
  const videos = Array.from(document.querySelectorAll('video, [data-video], [data-video-url]')).map(el => {
    return el.src || el.getAttribute('data-video') || el.getAttribute('data-video-url');
  }).filter(Boolean);

  let progress = 0;
  let loadedRequired = 0;
  const totalRequired = images.length || 1;

  function updateProgress(val) {
    progress = Math.min(val, 99);
    if (progressBar) progressBar.style.width = `${progress}%`;
    if (progressText) progressText.innerText = `${Math.floor(progress)}%`;
  }

  // Load required assets (Images)
  const imagePromises = images.map(src => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        loadedRequired++;
        updateProgress((loadedRequired / totalRequired) * 100);
        resolve();
      };
      img.onerror = () => {
        loadedRequired++;
        updateProgress((loadedRequired / totalRequired) * 100);
        resolve();
      };
      img.src = src;
    });
  });

  // Load optional assets (Videos)
  const videoPromises = videos.map(src => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.src = src;
      video.preload = 'auto';
      video.oncanplaythrough = () => resolve();
      video.onloadeddata = () => resolve();
      video.onerror = () => reject();
      
      // Fallback timeout for slow videos
      setTimeout(resolve, 3000);
    });
  });

  // Wait for images first, then race videos
  Promise.allSettled(imagePromises).then(() => {
    const videoTimeout = new Promise(res => setTimeout(res, 2000));
    
    Promise.race([
      Promise.allSettled(videoPromises),
      videoTimeout
    ]).then(() => {
      progress = 100;
      if (progressBar) progressBar.style.width = '100%';
      if (progressText) progressText.innerText = '100%';
      
      // Delay before transition
      setTimeout(() => {
        loader.classList.add('loaded');
        
        // Transition Hero animation
        if (heroSection) {
          heroSection.classList.add('animate');
        }
        
        // Make scroll indicator visible
        setTimeout(() => {
          if (scrollIndicator) {
            scrollIndicator.classList.add('visible');
          }
        }, 1200);

      }, 400);
    });
  });
}

/* ==================================================
   6. Timeline Scroll Reveal
   ================================================== */
function initScrollReveal() {
  const cards = document.querySelectorAll('.timeline-card-wrap');
  
  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal');
        // Once revealed, no need to keep tracking
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  cards.forEach(card => {
    observer.observe(card);
  });
}

/* ==================================================
   7. Memory Gallery Lightbox System
   ================================================== */
function initLightbox() {
  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxSubtitle = document.getElementById('lightbox-subtitle');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!lightbox) return;

  let currentIndex = -1;
  const itemsData = [];

  // Parse all gallery items to cache information
  galleryItems.forEach((item, index) => {
    const img = item.querySelector('.gallery-img');
    const title = item.querySelector('.gallery-caption-title')?.innerText || '';
    const subtitle = item.querySelector('.gallery-caption-subtitle')?.innerText || '';
    
    itemsData.push({
      src: img ? img.src : '',
      title: title,
      subtitle: subtitle
    });

    item.addEventListener('click', () => {
      openLightbox(index);
    });
  });

  function openLightbox(index) {
    currentIndex = index;
    updateLightboxContent();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden'; // Stop page scrolling
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = ''; // Restore page scrolling
  }

  function updateLightboxContent() {
    if (currentIndex < 0 || currentIndex >= itemsData.length) return;
    const data = itemsData[currentIndex];
    if (lightboxImg) lightboxImg.src = data.src;
    if (lightboxTitle) lightboxTitle.innerText = data.title;
    if (lightboxSubtitle) lightboxSubtitle.innerText = data.subtitle;
  }

  function showNext() {
    currentIndex = (currentIndex + 1) % itemsData.length;
    updateLightboxContent();
  }

  function showPrev() {
    currentIndex = (currentIndex - 1 + itemsData.length) % itemsData.length;
    updateLightboxContent();
  }

  // Hook event listeners
  if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if (nextBtn) nextBtn.addEventListener('click', showNext);
  if (prevBtn) prevBtn.addEventListener('click', showPrev);

  // Close on outer container click
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });

  // Keyboard accessibility
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') showNext();
    if (e.key === 'ArrowLeft') showPrev();
  });

  // Mobile Swipe Gestures
  let touchStartX = 0;
  let touchEndX = 0;

  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const swipeThreshold = 50;
    if (touchEndX < touchStartX - swipeThreshold) {
      showNext(); // Swipe left -> Next
    }
    if (touchEndX > touchStartX + swipeThreshold) {
      showPrev(); // Swipe right -> Previous
    }
  }
}

/* ==================================================
   8. Love Letter System & Typewriter Reveal
   ================================================== */
function initLoveLetter() {
  const waxSealContainer = document.getElementById('wax-seal-container');
  const waxSeal = document.getElementById('wax-seal');
  const envelope = document.getElementById('paper-envelope');
  const letterPanel = document.getElementById('letter-content-panel');
  const letterBody = document.getElementById('letter-body');

  if (!waxSealContainer || !letterPanel || !letterBody) return;

  const letterText = `My Dearest Sophia,

From the very first moment our lives touched, you brought a brilliant warmth into my world that I never knew was missing. Your kindness, your radiant grace, and your infectious laugh make every standard day feel like an extraordinary adventure.

On this beautiful day celebrating your birth, I want you to know how profoundly loved, admired, and cherished you are. You inspire me to be better, laugh louder, and dream larger.

May this coming year bless you with unlimited joy, endless serene moments, and all the magical dreams your heart desires.

Forever and always, yours.`;

  waxSealContainer.addEventListener('click', () => {
    // Break the seal
    if (waxSeal) waxSeal.classList.add('broken');
    
    // Smooth timing delay
    setTimeout(() => {
      if (waxSealContainer) waxSealContainer.style.display = 'none';
      if (envelope) envelope.classList.add('opened');
      
      // Slide out envelope and slide in letter panel
      setTimeout(() => {
        if (envelope) envelope.style.display = 'none';
        letterPanel.classList.add('show');
        
        // Start typing letter content
        typeWriter(letterBody, letterText, 0, 35);
      }, 800);
    }, 600);
  });

  function typeWriter(element, text, index, speed) {
    if (index < text.length) {
      // Append char by char
      element.innerHTML += text.charAt(index) === '\n' ? '<br/>' : text.charAt(index);
      
      // Auto scroll slightly if needed
      setTimeout(() => {
        typeWriter(element, text, index + 1, speed);
      }, speed);
    } else {
      // Highlight signature on finish
      const sig = document.getElementById('letter-signature');
      if (sig) {
        sig.style.opacity = '0';
        sig.style.transition = 'opacity 1.5s ease-in';
        sig.style.opacity = '1';
      }
    }
  }
}

/* ==================================================
   9. Active Live Countdown Clock
   ================================================== */
function initCountdown() {
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl = document.getElementById('cd-mins');
  const secsEl = document.getElementById('cd-secs');

  if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

  // Design choice: Set countdown target to exactly 15 days in the future 
  // so the template is always alive and showing an elegant ticking state.
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + 15);
  targetDate.setHours(0, 0, 0, 0);

  function updateClock() {
    const now = new Date().getTime();
    const distance = targetDate.getTime() - now;

    if (distance < 0) {
      // If reached, reset target to 15 days out to stay perpetually fresh in template previews
      targetDate.setDate(new Date().getDate() + 15);
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    // Update with beautiful double digits padding
    daysEl.innerText = String(days).padStart(2, '0');
    hoursEl.innerText = String(hours).padStart(2, '0');
    minsEl.innerText = String(minutes).padStart(2, '0');
    secsEl.innerText = String(seconds).padStart(2, '0');
  }

  // Run immediately and then start ticking interval
  updateClock();
  setInterval(updateClock, 1000);
}

/* ==================================================
   10. Interactive Cake System
   ================================================== */
function initCake() {
  const candles = document.querySelectorAll('.candle');
  const actionHint = document.getElementById('cake-action-hint');
  const wishReveal = document.getElementById('wish-reveal-box');

  if (candles.length === 0) return;

  let litCount = 0;
  const totalCandles = candles.length;

  candles.forEach((candle) => {
    candle.addEventListener('click', () => {
      const flame = candle.querySelector('.flame');
      if (flame && !flame.classList.contains('active')) {
        flame.classList.add('active');
        litCount++;
        
        // Spawn miniature heat sparkles
        spawnSparkles(candle);

        if (litCount === totalCandles) {
          if (actionHint) actionHint.innerText = 'Tap candles to blow them out & make a wish!';
          setupBlowOutListener();
        }
      }
    });
  });

  function spawnSparkles(parent) {
    const rect = parent.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const sparkle = document.createElement('div');
      sparkle.style.position = 'fixed';
      sparkle.style.width = sparkle.style.height = `${Math.random() * 4 + 2}px`;
      sparkle.style.background = '#ffd700';
      sparkle.style.borderRadius = '50%';
      sparkle.style.pointerEvents = 'none';
      sparkle.style.zIndex = '9999';
      
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 20 + 10;
      const x = rect.left + rect.width / 2 + Math.cos(angle) * distance;
      const y = rect.top + Math.sin(angle) * distance;

      sparkle.style.left = `${x}px`;
      sparkle.style.top = `${y}px`;
      sparkle.style.transition = 'transform 0.8s ease-out, opacity 0.8s';
      document.body.appendChild(sparkle);

      requestAnimationFrame(() => {
        sparkle.style.transform = `translate(${(Math.random() - 0.5) * 40}px, -${Math.random() * 50 + 20}px)`;
        sparkle.style.opacity = '0';
      });

      setTimeout(() => sparkle.remove(), 800);
    }
  }

  function setupBlowOutListener() {
    candles.forEach((candle) => {
      // Create a one-time blow out click event
      const blowOutHandler = () => {
        const flame = candle.querySelector('.flame');
        if (flame && flame.classList.contains('active')) {
          flame.classList.remove('active');
          litCount--;

          if (litCount === 0) {
            // All blown out -> celebrate!
            if (actionHint) actionHint.style.display = 'none';
            triggerCelebration();
          }
        }
        candle.removeEventListener('click', blowOutHandler);
      };

      candle.addEventListener('click', blowOutHandler);
    });
  }

  function triggerCelebration() {
    // 1. Reveal hidden wish box
    if (wishReveal) {
      wishReveal.classList.add('show');
    }

    // 2. Confetti Explosion
    for (let i = 0; i < 150; i++) {
      const confetti = document.createElement('div');
      confetti.style.position = 'fixed';
      confetti.style.width = `${Math.random() * 8 + 6}px`;
      confetti.style.height = `${Math.random() * 8 + 6}px`;
      
      const colors = ['#e5c07b', '#e8a598', '#f4acb7', '#fff', '#ffd700', '#ff006e'];
      confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
      confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '3px';
      confetti.style.zIndex = '10000';
      confetti.style.pointerEvents = 'none';

      const fromLeft = Math.random() > 0.5;
      const startX = fromLeft ? -20 : window.innerWidth + 20;
      const startY = window.innerHeight * 0.7;

      confetti.style.left = `${startX}px`;
      confetti.style.top = `${startY}px`;
      confetti.style.transition = 'transform 3s cubic-bezier(0.1, 0.8, 0.3, 1), opacity 3s';
      document.body.appendChild(confetti);

      const targetX = fromLeft ? Math.random() * (window.innerWidth * 0.7) : window.innerWidth * 0.3 + Math.random() * (window.innerWidth * 0.7);
      const targetY = Math.random() * (window.innerHeight * 0.5) - 100;

      requestAnimationFrame(() => {
        confetti.style.transform = `translate(${targetX - startX}px, ${targetY - startY}px) rotate(${Math.random() * 720}deg)`;
        confetti.style.opacity = '0';
      });

      setTimeout(() => confetti.remove(), 3000);
    }
  }
}

/* ==================================================
   11. Premium Floating Music Player Widget
   ================================================== */
function initMusicPlayer() {
  const widget = document.getElementById('music-player');
  const playPauseBtn = document.getElementById('play-pause-btn');
  const disc = document.getElementById('player-disc');
  const trackTitle = document.getElementById('track-title');
  const progressBar = document.getElementById('progress-bar');
  const progressContainer = document.getElementById('progress-container');

  if (!widget || !playPauseBtn || !disc) return;

  // Reveal player widget slightly after Hero animation completes
  setTimeout(() => {
    widget.classList.add('visible');
  }, 4000);

  // We simulate ambient background romantic synth loop values
  let isPlaying = false;
  let progress = 0;
  let progressTimer = null;

  playPauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;

    if (isPlaying) {
      playPauseBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
      disc.classList.add('playing');
      if (trackTitle) trackTitle.innerText = 'Serenade for Sophia';
      
      // Start timeline ticking simulation
      progressTimer = setInterval(() => {
        progress += 0.5;
        if (progress >= 100) progress = 0;
        if (progressBar) progressBar.style.width = `${progress}%`;
      }, 500);

    } else {
      playPauseBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
      disc.classList.remove('playing');
      clearInterval(progressTimer);
    }
  });

  // Scrub progress handler
  if (progressContainer) {
    progressContainer.addEventListener('click', (e) => {
      const rect = progressContainer.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      progress = (clickX / rect.width) * 100;
      if (progressBar) progressBar.style.width = `${progress}%`;
    });
  }
}

/* ==================================================
   12. Surprise Gift Box System
   ================================================== */
function initGift() {
  const giftWrapper = document.getElementById('gift-box-wrapper');
  const giftReveal = document.getElementById('gift-reveal-content');

  if (!giftWrapper || !giftReveal) return;

  giftWrapper.addEventListener('click', () => {
    if (!giftWrapper.classList.contains('open')) {
      giftWrapper.classList.add('open');

      // Cinematic delayed lid-flying and opening transitions
      setTimeout(() => {
        giftWrapper.style.display = 'none';
        giftReveal.classList.add('show');
        
        // Burst localized sparkly gold stardust from box location
        triggerGiftSparkles();
      }, 1200);
    }
  });

  function triggerGiftSparkles() {
    for (let i = 0; i < 40; i++) {
      const star = document.createElement('div');
      star.style.position = 'fixed';
      star.innerHTML = '✦';
      star.style.color = '#e5c07b';
      star.style.fontSize = `${Math.random() * 16 + 8}px`;
      star.style.pointerEvents = 'none';
      star.style.zIndex = '9999';

      const rect = giftReveal.getBoundingClientRect();
      const startX = rect.left + rect.width / 2;
      const startY = rect.top + rect.height / 3;

      star.style.left = `${startX}px`;
      star.style.top = `${startY}px`;
      star.style.transition = 'transform 1.5s cubic-bezier(0.1, 0.8, 0.3, 1), opacity 1.5s';
      document.body.appendChild(star);

      requestAnimationFrame(() => {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 180 + 50;
        star.style.transform = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) rotate(${Math.random() * 360}deg)`;
        star.style.opacity = '0';
      });

      setTimeout(() => star.remove(), 1500);
    }
  }
}

/* ==================================================
   13. Circular Voice Message Player Logic
   ================================================== */
function initVoicePlayer() {
  const playBtn = document.getElementById('voice-play-btn');
  const waveContainer = document.getElementById('voice-waves');
  const durationText = document.getElementById('voice-duration');

  if (!playBtn || !waveContainer) return;

  let isPlaying = false;
  let timeRemaining = 42; // Simulated 42 second voice memo
  let interval = null;

  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;

    if (isPlaying) {
      playBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
      waveContainer.classList.add('active');
      
      interval = setInterval(() => {
        timeRemaining--;
        if (timeRemaining <= 0) {
          timeRemaining = 42;
          isPlaying = false;
          clearInterval(interval);
          playBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
          waveContainer.classList.remove('active');
        }
        
        if (durationText) {
          const mins = Math.floor(timeRemaining / 60);
          const secs = timeRemaining % 60;
          durationText.innerText = `${mins}:${String(secs).padStart(2, '0')}`;
        }
      }, 1000);

    } else {
      playBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
      waveContainer.classList.remove('active');
      clearInterval(interval);
    }
  });
}

/* ==================================================
   14. Swipeable Friends Testimonial Carousel
   ================================================== */
function initWishesCarousel() {
  const carousel = document.getElementById('wishes-carousel');
  const prevBtn = document.getElementById('wishes-prev');
  const nextBtn = document.getElementById('wishes-next');

  if (!carousel) return;

  let currentTranslateX = 0;
  const cardWidth = 380 + 32; // Card width + gap size

  function slide(direction) {
    const maxTranslate = -(carousel.scrollWidth - carousel.parentElement.clientWidth);
    
    if (direction === 'next') {
      currentTranslateX -= cardWidth;
      if (currentTranslateX < maxTranslate) {
        currentTranslateX = maxTranslate; // Lock at end
      }
    } else {
      currentTranslateX += cardWidth;
      if (currentTranslateX > 0) {
        currentTranslateX = 0; // Lock at start
      }
    }

    carousel.style.transform = `translateX(${currentTranslateX}px)`;
  }

  if (nextBtn) nextBtn.addEventListener('click', () => slide('next'));
  if (prevBtn) prevBtn.addEventListener('click', () => slide('prev'));

  // Mobile Touch Drag Interactions
  let startX = 0;
  let isDragging = false;
  let initialTranslate = 0;

  carousel.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    isDragging = true;
    initialTranslate = currentTranslateX;
    carousel.style.transition = 'none'; // Instant response on drag
  }, { passive: true });

  carousel.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - startX;
    currentTranslateX = initialTranslate + diff;
    
    // Bounds boundaries
    if (currentTranslateX > 50) currentTranslateX = 50;
    const maxTranslate = -(carousel.scrollWidth - carousel.parentElement.clientWidth) - 50;
    if (currentTranslateX < maxTranslate) currentTranslateX = maxTranslate;

    carousel.style.transform = `translateX(${currentTranslateX}px)`;
  }, { passive: true });

  carousel.addEventListener('touchend', () => {
    isDragging = false;
    carousel.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
    
    // Snap to nearest card boundary
    currentTranslateX = Math.round(currentTranslateX / cardWidth) * cardWidth;
    
    // Check boundaries snap
    if (currentTranslateX > 0) currentTranslateX = 0;
    const maxTranslate = -(carousel.scrollWidth - carousel.parentElement.clientWidth);
    if (currentTranslateX < maxTranslate) currentTranslateX = maxTranslate;

    carousel.style.transform = `translateX(${currentTranslateX}px)`;
  });
}




