/* JavaScript Gallery - Polaroid Masonry Wall, Hover Tilt Effects, Swipeable Fullscreen Lightbox */

let activeImageIndex = 0;
const imagesList = [];

function initGallery() {
  const lightbox = q('#lightbox');
  const lightboxImg = q('.lightbox-img');
  const lightboxCaption = q('.lightbox-caption');
  const lightboxClose = q('.lightbox-close');
  const prevBtn = q('.lightbox-prev');
  const nextBtn = q('.lightbox-next');
  
  const polaroids = qAll('.gallery-grid-item .polaroid-frame');
  
  if (!lightbox) return;

  // Cache images details
  polaroids.forEach((polaroid, index) => {
    const img = q('img', polaroid);
    const caption = q('.caption', polaroid);
    
    imagesList.push({
      src: img.getAttribute('src'),
      caption: caption ? caption.innerText : ''
    });

    // Random slight rotation for premium organic Polaroid layout look!
    const randomRotate = (Math.random() - 0.5) * 6; // -3deg to +3deg
    polaroid.style.transform = `rotate(${randomRotate}deg)`;

    polaroid.addEventListener('mouseenter', () => {
      polaroid.style.transform = `translateY(-10px) rotate(${randomRotate * 0.4}deg) scale(1.02)`;
      polaroid.style.zIndex = '10';
    });

    polaroid.addEventListener('mouseleave', () => {
      polaroid.style.transform = `rotate(${randomRotate}deg)`;
      polaroid.style.zIndex = '1';
    });

    polaroid.addEventListener('click', () => {
      openLightbox(index);
    });
  });

  function openLightbox(index) {
    activeImageIndex = index;
    updateLightbox();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = 'auto';
  }

  function updateLightbox() {
    const currentItem = imagesList[activeImageIndex];
    if (!currentItem) return;

    lightboxImg.style.opacity = '0';
    lightboxImg.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
      lightboxImg.setAttribute('src', currentItem.src);
      lightboxCaption.innerText = currentItem.caption;
      lightboxImg.style.opacity = '1';
      lightboxImg.style.transform = 'scale(1)';
    }, 200);
  }

  function showNext() {
    activeImageIndex = (activeImageIndex + 1) % imagesList.length;
    updateLightbox();
  }

  function showPrev() {
    activeImageIndex = (activeImageIndex - 1 + imagesList.length) % imagesList.length;
    updateLightbox();
  }

  // Bind Events
  lightboxClose.addEventListener('click', closeLightbox);
  nextBtn.addEventListener('click', showNext);
  prevBtn.addEventListener('click', showPrev);

  // Close when clicking outside content
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.closest('.lightbox-content-wrapper') === null && e.target !== nextBtn && e.target !== prevBtn) {
      closeLightbox();
    }
  });

  // Swipe Gestures Support for Mobile
  let touchStartX = 0;
  let touchEndX = 0;
  
  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });

  lightbox.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  });

  function handleSwipe() {
    const swipeThreshold = 50;
    if (touchEndX < touchStartX - swipeThreshold) {
      showNext(); // Swipe Left
    } else if (touchEndX > touchStartX + swipeThreshold) {
      showPrev(); // Swipe Right
    }
  }

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'ArrowRight') showNext();
    if (e.key === 'ArrowLeft') showPrev();
    if (e.key === 'Escape') closeLightbox();
  });
}

