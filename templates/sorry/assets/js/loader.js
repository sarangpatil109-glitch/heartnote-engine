/* ==========================================================================
   LUXURY LOADER MODULE (Premium Apology Template)
   ========================================================================== */


function initLoader(callback) {
  const loader = qs('#luxury-loader');
  const countEl = qs('.loader-percentage');
  const path = qs('.loader-emblem path');
  const content = qs('.content-wrapper');

  if (!loader || !countEl) {
    if (callback) callback();
    return;
  }

  // Prevent scroll during loading
  document.body.style.overflow = 'hidden';

  // Setup SVG Path Animation if exists
  if (path) {
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    path.style.strokeDashoffset = length;
  }

  // Find all images and videos to load
  const images = Array.from(qsa('img')).map(img => img.src).filter(Boolean);
  const videos = Array.from(qsa('video')).map(v => v.src || qs('source', v)?.src).filter(Boolean);

  let progress = 0;
  let loadedRequired = 0;
  const totalRequired = images.length || 1;

  function updateProgress(val) {
    progress = Math.min(val, 99); // max 99% until fully complete
    const displayProgress = Math.floor(progress);
    countEl.textContent = `${displayProgress}%`;

    if (path) {
      const length = path.getTotalLength();
      path.style.strokeDashoffset = length - (length * (progress / 100));
    }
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
        // Required asset failed, but we still count it to not block completely
        loadedRequired++;
        updateProgress((loadedRequired / totalRequired) * 100);
        resolve();
      };
      img.src = src;
    });
  });

  // Load optional assets (Videos) - using Promise.allSettled equivalent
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
    // Required loaded. Now check videos (optional)
    const videoTimeout = new Promise(res => setTimeout(res, 2000));
    
    Promise.race([
      Promise.allSettled(videoPromises),
      videoTimeout
    ]).then(() => {
      // Completed loading
      progress = 100;
      countEl.textContent = `100%`;
      if (path) {
        path.style.strokeDashoffset = 0;
      }
      setTimeout(triggerLoaderExit, 500);
    });
  });

  function triggerLoaderExit() {
    loader.classList.add('loader-hidden');
    if (content) {
      content.classList.add('loaded');
    }
    document.body.style.overflow = '';
    setTimeout(() => {
      loader.style.display = 'none';
      if (callback) callback();
    }, 1500);
  }
}

