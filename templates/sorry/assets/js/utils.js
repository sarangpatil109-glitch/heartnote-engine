/* ==========================================================================
   UTILITY MODULE (Premium Apology Template)
   ========================================================================== */

/**
 * Query Selector shorthand
 * @param {string} selector 
 * @param {HTMLElement} [parent=document]
 * @returns {HTMLElement|null}
 */
function qs(selector, parent = document) {
  return parent.querySelector(selector);
}

/**
 * Query Selector All shorthand
 * @param {string} selector 
 * @param {HTMLElement} [parent=document]
 * @returns {NodeList}
 */
function qsa(selector, parent = document) {
  return parent.querySelectorAll(selector);
}

/**
 * Throttle a function to optimize high-frequency events (like scroll or mousemove)
 * @param {Function} func 
 * @param {number} limit 
 * @returns {Function}
 */
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Debounce a function to group consecutive high-frequency calls
 * @param {Function} func 
 * @param {number} delay 
 * @returns {Function}
 */
function debounce(func, delay) {
  let debounceTimer;
  return function(...args) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => func.apply(this, args), delay);
  };
}

/**
 * Custom Scroll Reveal Observer using IntersectionObserver API
 * @param {string} className Target elements selector class
 * @param {string} activeClass Class added on entering viewport
 * @param {number} [threshold=0.15]
 */
function initScrollReveal(className, activeClass = 'visible', threshold = 0.1) {
  const elements = qsa(className);
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add(activeClass);
        // Optionally unobserve after revealing once
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: threshold,
    rootMargin: '0px 0px -50px 0px' // Reveals slightly before fully entering
  });

  elements.forEach(el => observer.observe(el));
}

/**
 * Safely create any DOM element with classes and attributes
 * @param {string} tag 
 * @param {Array<string>} classes 
 * @param {Object} attrs 
 * @returns {HTMLElement}
 */
function createElement(tag, classes = [], attrs = {}) {
  const el = document.createElement(tag);
  classes.forEach(cls => el.classList.add(cls));
  Object.entries(attrs).forEach(([key, val]) => el.setAttribute(key, val));
  return el;
}

