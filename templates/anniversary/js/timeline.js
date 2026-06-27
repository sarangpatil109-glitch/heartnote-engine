/* JavaScript Timeline - Scroll Activated Milestone Nodes and Parallax Entrance Effects */

function initTimeline() {
  const items = qAll('.timeline-item');
  
  if (items.length === 0) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        
        // Stagger visual entrance depending on left/right side
        const isOdd = entry.target.getBoundingClientRect().left < window.innerWidth / 2;
        entry.target.style.transform = `translateX(0) translateY(0)`;
        
        // Active pulse glow to node badge
        const badge = entry.target.querySelector('.timeline-badge');
        if (badge) {
          badge.classList.add('pulse-gold');
        }
        
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -100px 0px'
  });

  items.forEach((item) => {
    // Initial hidden states depending on side
    item.style.opacity = '0';
    const isOdd = item.classList.contains('timeline-item') && item.style.left === '0px';
    
    item.style.transform = 'translateY(50px)';
    item.style.transition = 'opacity 1.2s cubic-bezier(0.16, 1, 0.3, 1), transform 1.2s cubic-bezier(0.16, 1, 0.3, 1)';
    
    observer.observe(item);
  });
}

