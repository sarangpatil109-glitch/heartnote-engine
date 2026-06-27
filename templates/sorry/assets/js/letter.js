/* ==========================================================================
   HEARTFELT LETTER MODULE (Premium Apology Template)
   ========================================================================== */


function initLetter() {
  const seal = qs('#wax-seal-trigger');
  const letterBody = qs('#letter-content');
  const signature = qs('.letter-signature');

  if (!seal || !letterBody) return;

  const letterText = `I am writing this not to make excuses, but to open my heart to you completely. 

Lately, I’ve realized how much my silent gaps and misspoken words have hurt you. I let my own stress and ego cloud the simple truth: that you are the most precious person in my life. I am deeply sorry for taking our sweet daily moments for granted.

Every memory we shared is a treasure I protect. I want to build a better tomorrow with you—one filled with patience, genuine communication, and the active warmth you deserve.

Thank you for your infinite grace, and for listening to my confession.`;

  seal.addEventListener('click', () => {
    // Break wax seal with sweet animation
    seal.style.transform = 'scale(0.8) translateY(10px)';
    seal.style.opacity = '0';
    
    setTimeout(() => {
      seal.style.display = 'none';
      letterBody.style.opacity = '1';
      letterBody.style.color = '#2b2b2b';
      letterBody.innerHTML = ''; // Clear placeholder text
      
      // Begin premium typing effect
      typeWriter(letterBody, letterText, 0, () => {
        // Reveal signature smoothly when done
        if (signature) {
          signature.style.transition = 'opacity 2s ease';
          signature.style.opacity = '1';
        }
      });
    }, 600);
  });
}

/**
 * High performance typing writer effect with adaptive speed pauses
 */
function typeWriter(element, text, index, callback) {
  if (index < text.length) {
    const char = text.charAt(index);
    element.innerHTML += char === '\n' ? '<br>' : char;
    
    // Adaptive delay based on character context (pauses at periods to feel human)
    let delay = 25;
    if (char === '.' || char === '!' || char === '?') {
      delay = 600; // Breath pause
    } else if (char === ',') {
      delay = 300;
    }

    setTimeout(() => {
      typeWriter(element, text, index + 1, callback);
    }, delay);
  } else if (callback) {
    callback();
  }
}

