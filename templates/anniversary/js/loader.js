/* JavaScript Loader - Elegant Visual Preloader, Progress Bar, and Entry Coordinator */

function initLoader(onLoadedCallback) {
  const loader = q('#luxury-loader');
  const progressBar = q('.loader-progress-bar');
  const loaderText = q('.loader-text');
  const loaderContent = q('.loader-content');
  
  if (!loader) return;
  
  // Find all images and videos to load
  const images = Array.from(qAll('img')).map(img => img.src).filter(Boolean);
  const videos = Array.from(qAll('video, [data-video-url]')).map(el => {
    return el.src || el.getAttribute('data-video-url');
  }).filter(Boolean);

  let progress = 0;
  let loadedRequired = 0;
  const totalRequired = images.length || 1;

  function updateProgress(val) {
    progress = Math.min(val, 99);
    if (progressBar) progressBar.style.width = `${progress}%`;
    if (loaderText) loaderText.innerText = `Preparing Love Story (${Math.floor(progress)}%)`;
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
      if (loaderText) loaderText.innerText = 'Preparing Love Story (100%)';
      setTimeout(showEnterButton, 400);
    });
  });
  
  function showEnterButton() {
    if (loaderText) loaderText.style.display = 'none';
    if (progressBar) progressBar.parentNode.style.display = 'none';
    
    const enterBtn = document.createElement('button');
    enterBtn.className = 'btn-luxury pulse-gold';
    enterBtn.innerHTML = 'Enter Story';
    enterBtn.style.marginTop = '1.5rem';
    enterBtn.style.animation = 'loaderFadeUp 0.8s ease forwards';
    
    loaderContent.appendChild(enterBtn);
    
    enterBtn.addEventListener('click', (e) => {
      loader.classList.add('fade-out');
      
      if (typeof onLoadedCallback === 'function') {
        onLoadedCallback();
      }
      
      setTimeout(() => {
        loader.remove();
      }, 1000);
    });
  }
}

