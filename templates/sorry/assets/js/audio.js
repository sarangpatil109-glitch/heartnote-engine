/* ==========================================================================
   AUDIO INTERACTIVE AUDIO & AMBIENT MUSIC ENGINE (Premium Apology Template)
   ========================================================================== */



function initAudioEngine() {
  // 1. Core Background Player config
  const bgPlaylist = [
    { name: "Serenade of Autumn", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { name: "Whispers of the Wind", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { name: "Hope for Tomorrow", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" }
  ];
  let activePlaylistIndex = 0;

  const bgMusic = new Audio();
  bgMusic.loop = true;
  bgMusic.volume = 0.35; // Soft ambient volume

  // Elements
  const globalToggle = qs('#global-music-toggle');
  const panel = qs('#music-panel');
  const statusText = qs('#player-status-text');
  const playBtn = qs('#player-play');
  const prevBtn = qs('#player-prev');
  const nextBtn = qs('#player-next');
  const progressLine = qs('#player-progress');
  const progressBar = qs('#player-progress-bar');

  // Load song
  function loadSong(index) {
    activePlaylistIndex = index;
    bgMusic.src = bgPlaylist[activePlaylistIndex].url;
    if (statusText) {
      statusText.textContent = bgPlaylist[activePlaylistIndex].name;
    }
  }

  loadSong(activePlaylistIndex);

  // Toggle expanded panels on clicking floating disk
  if (globalToggle) {
    globalToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.classList.toggle('show');
      
      // Auto-start music if not started yet
      if (!AppState.musicStarted) {
        startAmbientMusic();
      } else {
        togglePlayState();
      }
    });
  }

  document.addEventListener('click', () => {
    if (panel) panel.classList.remove('show');
  });

  if (panel) {
    panel.addEventListener('click', (e) => e.stopPropagation());
  }

  function startAmbientMusic() {
    bgMusic.play().then(() => {
      AppState.musicStarted = true;
      globalToggle.classList.add('disk-spinning');
      if (playBtn) playBtn.textContent = '‖';
    }).catch(err => console.log("User interaction required to play music"));
  }

  function togglePlayState() {
    if (bgMusic.paused) {
      bgMusic.play();
      globalToggle.classList.add('disk-spinning');
      if (playBtn) playBtn.textContent = '‖';
    } else {
      bgMusic.pause();
      globalToggle.classList.remove('disk-spinning');
      if (playBtn) playBtn.textContent = '▶';
    }
  }

  if (playBtn) playBtn.addEventListener('click', togglePlayState);

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      activePlaylistIndex = (activePlaylistIndex + 1) % bgPlaylist.length;
      loadSong(activePlaylistIndex);
      bgMusic.play();
      globalToggle.classList.add('disk-spinning');
      if (playBtn) playBtn.textContent = '‖';
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      activePlaylistIndex = (activePlaylistIndex - 1 + bgPlaylist.length) % bgPlaylist.length;
      loadSong(activePlaylistIndex);
      bgMusic.play();
      globalToggle.classList.add('disk-spinning');
      if (playBtn) playBtn.textContent = '‖';
    });
  }

  // Progress update
  bgMusic.addEventListener('timeupdate', () => {
    if (bgMusic.duration) {
      const percentage = (bgMusic.currentTime / bgMusic.duration) * 100;
      if (progressBar) progressBar.style.width = `${percentage}%`;
    }
  });

  if (progressLine) {
    progressLine.addEventListener('click', (e) => {
      const rect = progressLine.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;
      bgMusic.currentTime = (clickX / width) * bgMusic.duration;
    });
  }


  // 2. Personal Recorded Voice Message Engine
  const voiceNote = new Audio("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3");
  voiceNote.volume = 0.8;

  const voiceToggle = qs('#voice-play-toggle');
  const voiceIcon = qs('#voice-play-icon');
  const voiceProgress = qs('#voice-progress');
  const voiceProgressBar = qs('#voice-progress-bar');
  const voiceTimer = qs('#voice-timer');
  const visBars = qsa('.vis-bar');

  let visInterval;

  function toggleVoicePlay() {
    if (voiceNote.paused) {
      // Pause background music to listen to voice
      if (!bgMusic.paused) {
        bgMusic.pause();
        if (playBtn) playBtn.textContent = '▶';
        globalToggle.classList.remove('disk-spinning');
      }

      voiceNote.play();
      voiceToggle.style.backgroundColor = 'var(--color-rose)';
      voiceIcon.innerHTML = `<rect x="6" y="4" width="4" height="16" fill="currentColor"></rect><rect x="14" y="4" width="4" height="16" fill="currentColor"></rect>`;
      startVisBars();
    } else {
      voiceNote.pause();
      voiceToggle.style.backgroundColor = '';
      voiceIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3" fill="currentColor"></polygon>`;
      stopVisBars();
    }
  }

  if (voiceToggle) {
    voiceToggle.addEventListener('click', toggleVoicePlay);
  }

  // Voice progress bar updates
  voiceNote.addEventListener('timeupdate', () => {
    if (voiceNote.duration) {
      const percentage = (voiceNote.currentTime / voiceNote.duration) * 100;
      if (voiceProgressBar) voiceProgressBar.style.width = `${percentage}%`;
      
      const curM = Math.floor(voiceNote.currentTime / 60).toString().padStart(2, '0');
      const curS = Math.floor(voiceNote.currentTime % 60).toString().padStart(2, '0');
      const durM = Math.floor(voiceNote.duration / 60).toString().padStart(2, '0');
      const durS = Math.floor(voiceNote.duration % 60).toString().padStart(2, '0');
      
      if (voiceTimer) voiceTimer.textContent = `${curM}:${curS} / ${durM}:${durS}`;
    }
  });

  if (voiceProgress) {
    voiceProgress.addEventListener('click', (e) => {
      const rect = voiceProgress.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      voiceNote.currentTime = (clickX / rect.width) * voiceNote.duration;
    });
  }

  // Visualizer Animation
  function startVisBars() {
    visInterval = setInterval(() => {
      visBars.forEach(bar => {
        // Random golden height bounce
        const randomHeight = Math.floor(Math.random() * 50) + 10;
        bar.style.height = `${randomHeight}px`;
      });
    }, 120);
  }

  function stopVisBars() {
    clearInterval(visInterval);
    visBars.forEach(bar => {
      bar.style.height = '15px'; // default
    });
  }
}

