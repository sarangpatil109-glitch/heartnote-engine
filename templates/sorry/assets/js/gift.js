/* ==========================================================================
   SURPRISE GIFT BOX MODULE (Premium Apology Template)
   ========================================================================== */


function initGift() {
  const boxTrigger = qs('#gift-box-trigger');
  const revealContent = qs('#gift-inner-content');

  if (!boxTrigger || !revealContent) return;

  boxTrigger.addEventListener('click', () => {
    // Open Box
    boxTrigger.classList.add('open');

    // Reveal custom coupon / hidden letter
    setTimeout(() => {
      revealContent.classList.add('show');
    }, 450);
  });
}

