/* JavaScript Countdown - High-precision Dual Count-up & Count-down Engines */

function initCountdown(anniversaryDateString = '2018-10-14T18:30:00') {
  const anniversaryDate = new Date(anniversaryDateString);
  
  function updateCounters() {
    const now = new Date();
    
    // --- 1. COUNT UP: Time Since We Met ---
    let years = now.getFullYear() - anniversaryDate.getFullYear();
    let months = now.getMonth() - anniversaryDate.getMonth();
    let days = now.getDate() - anniversaryDate.getDate();
    
    if (days < 0) {
      months--;
      // get days in previous month
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    
    if (months < 0) {
      years--;
      months += 12;
    }
    
    const countUpYearsEl = q('#countup-years');
    const countUpMonthsEl = q('#countup-months');
    const countUpDaysEl = q('#countup-days');
    
    if (countUpYearsEl) countUpYearsEl.innerText = String(years).padStart(2, '0');
    if (countUpMonthsEl) countUpMonthsEl.innerText = String(months).padStart(2, '0');
    if (countUpDaysEl) countUpDaysEl.innerText = String(days).padStart(2, '0');
    
    // --- 2. COUNT DOWN: Time Until Next Anniversary ---
    const currentYear = now.getFullYear();
    let nextAnniversary = new Date(anniversaryDate);
    nextAnniversary.setFullYear(currentYear);
    
    // If anniversary has already passed this year, set to next year
    if (now > nextAnniversary) {
      nextAnniversary.setFullYear(currentYear + 1);
    }
    
    const diffMs = nextAnniversary - now;
    
    const countdownDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const countdownHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const countdownMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const countdownSeconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    const cdDaysEl = q('#countdown-days');
    const cdHoursEl = q('#countdown-hours');
    const cdMinsEl = q('#countdown-mins');
    const cdSecsEl = q('#countdown-secs');
    
    if (cdDaysEl) cdDaysEl.innerText = String(countdownDays).padStart(2, '0');
    if (cdHoursEl) cdHoursEl.innerText = String(countdownHours).padStart(2, '0');
    if (cdMinsEl) cdMinsEl.innerText = String(countdownMinutes).padStart(2, '0');
    if (cdSecsEl) cdSecsEl.innerText = String(countdownSeconds).padStart(2, '0');
  }
  
  // Update instantly and loop
  updateCounters();
  setInterval(updateCounters, 1000);
}

