/* ==========================================================================
   MEMORY GALLERY MODULE (Premium Apology Template)
   ========================================================================== */


function initGallery() {
  const cards = qsa('.polaroid-card');
  const lightbox = qs('#lightbox');
  const lightboxImg = qs('#lightbox-img-source');
  const closeBtn = qs('#lightbox-close-btn');

  if (!lightbox || !lightboxImg) return;

  let currentIndex = 0;
  const imageUrls = Array.from(cards).map(card => card.getAttribute('data-img'));

  // Open Lightbox
  cards.forEach((card, index) => {
    card.addEventListener('click', () => {
      currentIndex = index;
      showImage(imageUrls[currentIndex]);
    });
  });

  function showImage(src) {
    lightboxImg.src = src;
    lightbox.classList.add('show');
    document.body.style.overflow = 'hidden'; // Stop background scrolling
  }

  // Close Lightbox
  function closeLightbox() {
    lightbox.classList.remove('show');
    document.body.style.overflow = ''; // Restore scroll
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeLightbox);
  }

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === closeBtn) {
      closeLightbox();
    }
  });

  // Keyboard navigation support
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('show')) return;

    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowRight') {
      currentIndex = (currentIndex + 1) % imageUrls.length;
      lightboxImg.src = imageUrls[currentIndex];
    } else if (e.key === 'ArrowLeft') {
      currentIndex = (currentIndex - 1 + imageUrls.length) % imageUrls.length;
      lightboxImg.src = imageUrls[currentIndex];
    }
  });

  // Hover 3D Tilt Feedback for Gallery Cards (luxury look)
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const xc = rect.width / 2;
      const yc = rect.height / 2;
      
      const angleX = (yc - y) / 10;
      const angleY = (x - xc) / 10;
      
      card.style.transform = `scale(1.04) rotateX(${angleX}deg) rotateY(${angleY}deg)`;
    });

    card.addEventListener('mouseleave', () => {
      // Revert to initial random rotate offset variables
      const rot = card.style.getPropertyValue('--rot') || '0deg';
      card.style.transform = `scale(1) rotate(${rot})`;
    });
  });
}

/**
 * Custom modern fullscreen player for video memory cards
 */
function initVideos() {
  const videoCards = qsa('.video-card');
  videoCards.forEach(card => {
    const video = qs('video', card);
    
    card.addEventListener('click', () => {
      if (video) {
        if (video.requestFullscreen) {
          video.requestFullscreen();
        } else if (video.webkitRequestFullscreen) {
          video.webkitRequestFullscreen();
        } else if (video.msRequestFullscreen) {
          video.msRequestFullscreen();
        }
        video.play();
        video.muted = false; // Unmute on fullscreen playback
      }
    });
  });
}

