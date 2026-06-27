/* JavaScript Video - High-Fidelity Lightbox Player and Playlist Coordinator */

function initVideoPlayer() {
  const lightbox = q('#video-lightbox');
  const lightboxClose = q('.video-lightbox-close');
  const playerContainer = q('.video-lightbox-player-box');
  const videoCards = qAll('.video-card');

  if (!lightbox) return;

  function qAll(sel) {
    return document.querySelectorAll(sel);
  }

  videoCards.forEach((card) => {
    card.addEventListener('click', () => {
      const videoUrl = card.getAttribute('data-video-url');
      if (!videoUrl) return;

      openVideo(videoUrl);
    });
  });

  function openVideo(url) {
    // Check if background music is active, dim it slightly
    if (window.pauseBackgroundMusic) {
      window.pauseBackgroundMusic();
    }

    playerContainer.innerHTML = '';

    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      // Embed YouTube
      let id = '';
      if (url.includes('youtu.be/')) {
        id = url.split('youtu.be/')[1].split('?')[0];
      } else {
        id = url.split('v=')[1].split('&')[0];
      }
      playerContainer.innerHTML = `
        <iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      `;
    } else {
      // HTML5 video
      playerContainer.innerHTML = `
        <video src="${url}" controls autoplay class="w-full h-full"></video>
      `;
    }

    lightbox.classList.add('active');
  }

  function closeVideo() {
    playerContainer.innerHTML = '';
    lightbox.classList.remove('active');
    
    // Resume background music if wanted
    if (window.playBackgroundMusic) {
      window.playBackgroundMusic();
    }
  }

  lightboxClose.addEventListener('click', closeVideo);
  
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeVideo();
  });
}

