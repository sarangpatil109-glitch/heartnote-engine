/* JavaScript Utilities - Core Helper Functions, Animators, and State Managers */

const q = (sel, parent = document) => parent.querySelector(sel);
const qAll = (sel, parent = document) => parent.querySelectorAll(sel);

// Local Storage Manager
const db = {
  get: (key, fallback = null) => {
    try {
      const val = localStorage.getItem(`anniversary_${key}`);
      return val ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  },
  set: (key, val) => {
    try {
      localStorage.setItem(`anniversary_${key}`, JSON.stringify(val));
    } catch (e) {
      console.error(e);
    }
  }
};

// Smooth Typing Animation Helper
function typeText(element, text, speed = 40, callback = null) {
  element.innerHTML = '';
  element.classList.add('typing-cursor');
  let i = 0;
  
  function step() {
    if (i < text.length) {
      const char = text.charAt(i);
      if (char === '\n') {
        element.innerHTML += '<br>';
      } else {
        element.innerHTML += char;
      }
      i++;
      setTimeout(step, speed);
    } else {
      element.classList.remove('typing-cursor');
      if (typeof callback === 'function') callback();
    }
  }
  step();
}

// Click Ripple Effect
function createClickRipple(e, color = 'rgba(214, 175, 55, 0.45)') {
  const el = e.currentTarget;
  const ripple = document.createElement('span');
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top - size / 2;
  
  ripple.style.position = 'absolute';
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.style.background = color;
  ripple.style.borderRadius = '50%';
  ripple.style.transform = 'scale(0)';
  ripple.style.pointerEvents = 'none';
  ripple.style.transition = 'transform 0.6s ease, opacity 0.6s ease';
  ripple.style.opacity = '1';
  ripple.style.zIndex = '0';
  
  el.appendChild(ripple);
  
  // Force reflow
  ripple.getBoundingClientRect();
  
  ripple.style.transform = 'scale(3)';
  ripple.style.opacity = '0';
  
  setTimeout(() => {
    ripple.remove();
  }, 600);
}

// Global Luxury Scroll Reveal Setup
function initScrollReveals() {
  const elements = qAll('.reveal-hidden');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -50px 0px'
  });
  
  elements.forEach((el) => observer.observe(el));
}

