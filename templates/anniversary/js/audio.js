/* JavaScript Audio - Premium Background Music Suite and Interactive Equalizer Coordinator */

let bgMusicAudio = null;
let currentTrackIndex = 0;
let isPlaying = false;

const playlist = [
  {
    title: "Melody of Us",
    artist: "Ambient Piano",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    title: "Gentle Breeze",
    artist: "Acoustic Serenade",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  },
  {
    title: "Forever Yours",
    artist: "Romantic Orchestral",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3"
  }
];

function initMusicPlayer() {
  bgMusicAudio = new Audio(playlist[currentTrackIndex].url);
  bgMusicAudio.loop = false; // We handle loop via nextTrack
  bgMusicAudio.volume = 0.45;

  const floatingPlayer = q('#floating-music-player');
  const vinyl = q('.vinyl-disc');
  const songTitle = q('.player-song-title');
  const songArtist = q('.player-song-artist');
  const playBtn = q('#player-play-btn');
  const playlistBtn = q('#player-list-btn');
  const playlistPanel = q('.playlist-panel');
  const tracksListContainer = q('.playlist-tracks-list');

  if (!floatingPlayer) return;

  // Render Playlist Tracks
  tracksListContainer.innerHTML = '';
  playlist.forEach((track, idx) => {
    const trackItem = document.createElement('div');
    trackItem.className = `playlist-track-item ${idx === currentTrackIndex ? 'active' : ''}`;
    trackItem.innerHTML = `
      <span>${track.title}</span>
      <span style="opacity: 0.6; font-size: 0.7rem;">${track.artist}</span>
    `;
    trackItem.addEventListener('click', () => {
      changeTrack(idx);
      playlistPanel.classList.remove('active');
    });
    tracksListContainer.appendChild(trackItem);
  });

  // Track ended auto-advance
  bgMusicAudio.addEventListener('ended', () => {
    nextTrack();
  });

  // Update UI metadata
  function updateMetadata() {
    songTitle.innerText = playlist[currentTrackIndex].title;
    songArtist.innerText = playlist[currentTrackIndex].artist;
    
    qAll('.playlist-track-item').forEach((el, idx) => {
      if (idx === currentTrackIndex) el.classList.add('active');
      else el.classList.remove('active');
    });
  }

  // Play function
  window.playBackgroundMusic = function() {
    bgMusicAudio.play().then(() => {
      isPlaying = true;
      floatingPlayer.classList.add('active');
      vinyl.classList.remove('paused');
      vinyl.classList.add('rotate-vinyl');
      playBtn.innerHTML = '<i data-lucide="pause" style="width: 16px; height: 16px;"></i>';
      lucide.createIcons();
    }).catch(err => console.log('Autoplay deferred until interaction:', err));
  };

  // Pause function
  window.pauseBackgroundMusic = function() {
    bgMusicAudio.pause();
    isPlaying = false;
    vinyl.classList.add('paused');
    playBtn.innerHTML = '<i data-lucide="play" style="width: 16px; height: 16px;"></i>';
    lucide.createIcons();
  };

  function changeTrack(index) {
    const wasPlaying = isPlaying;
    bgMusicAudio.pause();
    currentTrackIndex = index;
    bgMusicAudio = new Audio(playlist[currentTrackIndex].url);
    bgMusicAudio.volume = 0.45;
    bgMusicAudio.addEventListener('ended', nextTrack);
    updateMetadata();
    
    if (wasPlaying) {
      window.playBackgroundMusic();
    }
  }

  function nextTrack() {
    let nextIdx = currentTrackIndex + 1;
    if (nextIdx >= playlist.length) nextIdx = 0;
    changeTrack(nextIdx);
  }

  // Bind controls
  playBtn.addEventListener('click', () => {
    if (isPlaying) {
      window.pauseBackgroundMusic();
    } else {
      window.playBackgroundMusic();
    }
  });

  q('#player-next-btn').addEventListener('click', nextTrack);

  playlistBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playlistPanel.classList.toggle('active');
  });

  document.addEventListener('click', () => {
    playlistPanel.classList.remove('active');
  });

  playlistPanel.addEventListener('click', (e) => e.stopPropagation());

  updateMetadata();
  initVoiceMessagePlayer();
}

// 2. High-Fidelity Voice Message Player
function initVoiceMessagePlayer() {
  const voiceBtn = q('#voice-play-btn');
  const waveBars = qAll('.voice-wave-bar');
  const voiceTime = q('#voice-duration');
  
  if (!voiceBtn) return;
  
  // Custom high-quality mock recording (gorgeous piano loop playing gently)
  const voiceAudio = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3');
  voiceAudio.volume = 0.65;
  let isVoicePlaying = false;

  // Format time
  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  voiceAudio.addEventListener('loadedmetadata', () => {
    voiceTime.innerText = formatTime(voiceAudio.duration);
  });

  voiceAudio.addEventListener('timeupdate', () => {
    voiceTime.innerText = `${formatTime(voiceAudio.currentTime)} / ${formatTime(voiceAudio.duration)}`;
    
    // Animate wavebars to voice volume/time
    if (isVoicePlaying) {
      waveBars.forEach((bar) => {
        const heightPercent = Math.random() * 85 + 15;
        bar.style.transform = `scaleY(${heightPercent / 100})`;
      });
    }
  });

  voiceAudio.addEventListener('ended', () => {
    isVoicePlaying = false;
    voiceBtn.innerHTML = '<i data-lucide="play" style="width: 24px; height: 24px;"></i>';
    waveBars.forEach(bar => bar.style.transform = 'scaleY(0.15)');
    lucide.createIcons();
    
    // Restore background music
    if (bgMusicAudio && isPlaying) {
      bgMusicAudio.volume = 0.45;
    }
  });

  voiceBtn.addEventListener('click', () => {
    if (isVoicePlaying) {
      voiceAudio.pause();
      isVoicePlaying = false;
      voiceBtn.innerHTML = '<i data-lucide="play" style="width: 24px; height: 24px;"></i>';
      waveBars.forEach(bar => bar.style.transform = 'scaleY(0.15)');
      
      // Restore background music
      if (bgMusicAudio && isPlaying) {
        bgMusicAudio.volume = 0.45;
      }
    } else {
      // Pause background music or fade it
      if (bgMusicAudio) {
        bgMusicAudio.volume = 0.08;
      }
      
      voiceAudio.play().then(() => {
        isVoicePlaying = true;
        voiceBtn.innerHTML = '<i data-lucide="pause" style="width: 24px; height: 24px;"></i>';
        waveBars.forEach(bar => {
          bar.style.animation = 'barGrow 0.8s ease-in-out infinite';
          bar.style.setProperty('--anim-duration', `${Math.random() * 0.5 + 0.5}s`);
          bar.style.setProperty('--anim-delay', `${Math.random() * 0.4}s`);
        });
      }).catch(err => console.log(err));
    }
    lucide.createIcons();
  });
}

