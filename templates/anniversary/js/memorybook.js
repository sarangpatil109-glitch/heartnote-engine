/* JavaScript Memory Book - Interactive 3D Page Flipping Simulation and Depth Control */

function initMemoryBook() {
  const pages = qAll('.book-page');
  const prevBtn = q('#book-prev-btn');
  const nextBtn = q('#book-next-btn');
  
  if (pages.length === 0) return;

  let currentPage = 0;
  const maxPages = pages.length;

  // Initialize page depths (z-index) so stacking is perfect!
  function updatePageStacking() {
    pages.forEach((page, index) => {
      if (index < currentPage) {
        // Already flipped to the left
        page.classList.add('is-flipped');
        page.style.zIndex = index + 1; // Left side stacks from bottom up
      } else {
        // Still on the right
        page.classList.remove('is-flipped');
        page.style.zIndex = maxPages - index; // Right side stacks from top down
      }
    });
    
    // Manage custom navigation buttons active states
    if (prevBtn) {
      if (currentPage === 0) prevBtn.style.opacity = '0.4';
      else prevBtn.style.opacity = '1';
    }
    
    if (nextBtn) {
      if (currentPage === maxPages) nextBtn.style.opacity = '0.4';
      else nextBtn.style.opacity = '1';
    }
  }

  function goNext() {
    if (currentPage < maxPages) {
      currentPage++;
      updatePageStacking();
    }
  }

  function goPrev() {
    if (currentPage > 0) {
      currentPage--;
      updatePageStacking();
    }
  }

  // Handle direct clicking on pages
  pages.forEach((page, index) => {
    page.addEventListener('click', (e) => {
      // Prevent double triggers on links or inner interactives
      if (e.target.closest('a') || e.target.closest('button')) return;
      
      if (index === currentPage) {
        goNext();
      } else if (index === currentPage - 1) {
        goPrev();
      }
    });
  });

  if (nextBtn) nextBtn.addEventListener('click', goNext);
  if (prevBtn) prevBtn.addEventListener('click', goPrev);

  // Initialize Stack
  updatePageStacking();
}

