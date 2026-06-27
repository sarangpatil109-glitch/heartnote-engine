/**
 * studio.js
 * HeartNote Studio SPA Controller
 */

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // ─── Admin Auth Helper ────────────────────────────────────────────────────
  // Reads x-admin-key from localStorage; prompts once if not set.
  function getAdminKey() {
    let key = localStorage.getItem("hn_admin_key");
    if (!key) {
      key = prompt("Enter Admin API Key (set ADMIN_API_KEY in .env):");
      if (key) localStorage.setItem("hn_admin_key", key.trim());
    }
    return key || "";
  }

  // Drop-in replacement for fetch() on /api/admin/* routes.
  async function adminFetch(url, options = {}) {
    const key = getAdminKey();
    return fetch(url, {
      ...options,
      headers: {
        "x-admin-key": key,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  }

  // Tab Routing
  const navItems = document.querySelectorAll(".nav-item");
  const tabPanels = document.querySelectorAll(".tab-panel");

  navItems.forEach(item => {
    item.addEventListener("click", () => {
      const tabId = item.getAttribute("data-tab");
      
      navItems.forEach(nav => nav.classList.remove("active"));
      tabPanels.forEach(panel => panel.classList.remove("active"));

      item.classList.add("active");
      const targetPanel = document.getElementById(`tab-${tabId}`);
      if (targetPanel) targetPanel.classList.add("active");

      // Load specific tab data
      if (tabId === "dashboard") loadDashboardStats();
      if (tabId === "orders") loadOrders();
      if (tabId === "templates") loadTemplates();
      if (tabId === "marketplace") loadMarketplace();
      if (tabId === "generated") loadGeneratedWebsites();
    });
  });

  // Load initial stats
  loadDashboardStats();

  // ─── DASHBOARD PORT ────────────────────────────────────────────────────────
  async function loadDashboardStats() {
    try {
      const res = await adminFetch("/api/admin/stats");
      const stats = await res.json();

      document.getElementById("stat-total-orders").textContent = stats.totalOrders;
      document.getElementById("stat-today-orders").textContent = stats.todayOrders;
      document.getElementById("stat-revenue").textContent = `₹${stats.revenue.toLocaleString()}`;
      document.getElementById("stat-websites").textContent = stats.websites;

      // Render recent activity logs
      const logBox = document.getElementById("recent-logs");
      logBox.innerHTML = "";
      if (stats.recentActivity && stats.recentActivity.length > 0) {
        stats.recentActivity.forEach(activity => {
          const item = document.createElement("div");
          item.className = "log-item";
          item.innerHTML = `
            <span>${activity.description}</span>
            <span>${new Date(activity.timestamp).toLocaleTimeString()}</span>
          `;
          logBox.appendChild(item);
        });
      } else {
        logBox.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem;">No recent activities logged.</p>`;
      }
    } catch (err) {
      console.error("Failed to load dashboard stats:", err);
    }
  }

  // ─── ORDERS PORT ───────────────────────────────────────────────────────────
  async function loadOrders() {
    try {
      const res = await adminFetch("/api/admin/orders");
      const orders = await res.json();

      const list = document.getElementById("orders-list");
      list.innerHTML = "";

      orders.forEach(order => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td><code>${order.id.slice(0, 8)}</code></td>
          <td>${new Date(order.created_at).toLocaleDateString()}</td>
          <td><strong>${order.to_name}</strong><br><small style="color: var(--text-muted)">From: ${order.from_name}</small></td>
          <td><span class="badge warning">${order.product_type}</span></td>
          <td><span class="badge success">${order.payment_status}</span></td>
          <td><span class="badge ${order.status === 'live' ? 'success' : 'warning'}">${order.status}</span></td>
          <td>
            <button class="btn-icon btn-regenerate" data-id="${order.id}" title="Compile & Generate Site">
              <i data-lucide="refresh-cw"></i>
            </button>
            <button class="btn-icon btn-delete-order" data-id="${order.id}" title="Delete Order">
              <i data-lucide="trash-2"></i>
            </button>
          </td>
        `;
        list.appendChild(row);
      });

      lucide.createIcons();

      // Bind actions
      document.querySelectorAll(".btn-regenerate").forEach(btn => {
        btn.addEventListener("click", async () => {
          const orderId = btn.getAttribute("data-id");
          btn.classList.add("spin");
          try {
            const r = await adminFetch(`/api/admin/regenerate/${orderId}`, { method: "POST", headers: {} });
            const data = await r.json();
            alert(`Website compiled successfully!\nLive at: ${data.publicUrl}`);
            loadOrders();
          } catch (err) {
            alert(`Compilation failed: ${err.message}`);
          } finally {
            btn.classList.remove("spin");
          }
        });
      });

      document.querySelectorAll(".btn-delete-order").forEach(btn => {
        btn.addEventListener("click", async () => {
          const orderId = btn.getAttribute("data-id");
          if (confirm("Are you sure you want to delete this order?")) {
            await adminFetch(`/api/admin/orders/${orderId}`, { method: "DELETE", headers: {} });
            loadOrders();
          }
        });
      });

    } catch (err) {
      console.error("Failed to load orders:", err);
    }
  }

  // ─── TEMPLATES PORT ────────────────────────────────────────────────────────
  let availableTemplates = [];

  async function loadTemplates() {
    try {
      const res = await adminFetch("/api/admin/templates");
      availableTemplates = await res.json();

      const grid = document.getElementById("templates-list-grid");
      grid.innerHTML = "";

      availableTemplates.forEach(tmpl => {
        const card = document.createElement("div");
        card.className = "glass-card tmpl-card";
        card.innerHTML = `
          <div class="tmpl-cover">
            <i data-lucide="layers" style="width: 48px; height: 48px; color: var(--accent)"></i>
          </div>
          <div class="tmpl-info">
            <h3>${tmpl.name}</h3>
            <span>ID: <code>${tmpl.id}</code> | Version ${tmpl.version}</span>
            <p>${tmpl.schema?.category || 'No Category'} Customization fields drive this layout. Mobile optimized.</p>
          </div>
        `;
        grid.appendChild(card);
      });

      lucide.createIcons();
    } catch (err) {
      console.error("Failed to load templates:", err);
    }
  }

  // ─── STUDIO BUILDER PORT ───────────────────────────────────────────────────
  const studioCategory = document.getElementById("studio-category");
  const step2 = document.getElementById("studio-step-2");
  const step3 = document.getElementById("studio-step-3");
  const step4 = document.getElementById("studio-step-4");
  const step5 = document.getElementById("studio-step-5");

  const templateCardsGrid = document.getElementById("studio-template-cards");
  const detailsForm = document.getElementById("studio-details-form");
  const previewIframe = document.getElementById("preview-iframe");

  let selectedTemplate = null;
  let uploadedPhotos = [];
  let uploadedVideo = null;

  // Step 1: Occasion selection
  studioCategory.addEventListener("change", async () => {
    const category = studioCategory.value;
    if (!category) {
      step2.classList.add("hide");
      step3.classList.add("hide");
      step4.classList.add("hide");
      step5.classList.add("hide");
      return;
    }

    // Load templates & cross-reference with marketplace enabled states
    const marketRes = await adminFetch("/api/admin/marketplace");
    const market = await marketRes.json();
    const enabledIds = market.filter(t => t.enabled !== false).map(t => t.id);

    const res = await adminFetch("/api/admin/templates");
    const templates = await res.json();
    const filtered = templates.filter(t => t.category === category && enabledIds.includes(t.id));

    templateCardsGrid.innerHTML = "";
    filtered.forEach(tmpl => {
      const card = document.createElement("div");
      card.className = "tmpl-select-card";
      card.innerHTML = `
        <h4>${tmpl.name}</h4>
        <span>Version ${tmpl.version}</span>
      `;
      card.addEventListener("click", () => selectTemplate(tmpl, card));
      templateCardsGrid.appendChild(card);
    });

    step2.classList.remove("hide");
  });

  // Step 2: Template selection
  function selectTemplate(tmpl, cardEl) {
    document.querySelectorAll(".tmpl-select-card").forEach(c => c.classList.remove("selected"));
    cardEl.classList.add("selected");

    selectedTemplate = tmpl;

    // Load Preview file
    previewIframe.src = `/templates/${tmpl.id}/index.html`;

    // Step 3: Draw forms dynamically based on schema.json fields
    detailsForm.innerHTML = "";
    if (tmpl.schema && tmpl.schema.fields) {
      tmpl.schema.fields.forEach(field => {
        const group = document.createElement("div");
        group.className = "form-group";
        
        let inputHtml = "";
        if (field.type === "textarea") {
          inputHtml = `<textarea class="form-control studio-input" id="input-${field.name}" name="${field.name}" placeholder="Enter ${field.label}..."></textarea>`;
        } else if (field.type === "date") {
          inputHtml = `<input type="date" class="form-control studio-input" id="input-${field.name}" name="${field.name}">`;
        } else {
          inputHtml = `<input type="text" class="form-control studio-input" id="input-${field.name}" name="${field.name}" placeholder="Enter ${field.label}...">`;
        }

        group.innerHTML = `
          <label>${field.label} ${field.required ? '<span style="color: var(--accent)">*</span>' : ""}</label>
          ${inputHtml}
        `;
        detailsForm.appendChild(group);
      });
    }

    // Bind instant preview update on input keyup/change
    detailsForm.addEventListener("input", updatePreview);
    previewIframe.addEventListener("load", updatePreview);

    step3.classList.remove("hide");
    step4.classList.remove("hide");
    step5.classList.remove("hide");
  }

  // Live Iframe DOM synchronizer
  function updatePreview() {
    const doc = previewIframe.contentDocument || previewIframe.contentWindow.document;
    if (!doc) return;

    // Fetch form fields
    const inputs = detailsForm.querySelectorAll(".studio-input");
    inputs.forEach(input => {
      const name = input.name;
      const val = input.value;

      // Map dynamic targets
      if (name === "from_name") {
        const els = doc.querySelectorAll(".from-name, .sender-name, #sender, .val-from");
        els.forEach(el => el.textContent = val || "Sender Name");
      }
      if (name === "to_name") {
        const els = doc.querySelectorAll(".to-name, .recipient-name, #recipient, .val-to");
        els.forEach(el => el.textContent = val || "Recipient Name");
      }
      if (name === "message") {
        const els = doc.querySelectorAll(".message-text, .letter-text, #message, .val-message");
        els.forEach(el => el.textContent = val || "Personal wishes message...");
      }
      if (name === "event_date") {
        const els = doc.querySelectorAll(".event-date, .countdown-date, #date, .val-date");
        els.forEach(el => el.textContent = val || "Date");
      }
    });
  }

  // Layout switcher
  document.querySelectorAll(".layout-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".layout-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const layout = btn.getAttribute("data-layout");
      const viewport = document.getElementById("preview-frame-wrap");
      viewport.className = `preview-viewport ${layout}`;
    });
  });

  // Step 4: Media drag & drop uploader
  const dragZone = document.getElementById("drag-zone");
  const mediaInput = document.getElementById("media-file-input");
  const previewsBox = document.getElementById("media-previews");

  dragZone.addEventListener("click", () => mediaInput.click());

  dragZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dragZone.style.borderColor = "var(--accent)";
  });

  dragZone.addEventListener("dragleave", () => {
    dragZone.style.borderColor = "var(--border-light)";
  });

  dragZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dragZone.style.borderColor = "var(--border-light)";
    handleFiles(e.dataTransfer.files);
  });

  mediaInput.addEventListener("change", () => {
    handleFiles(mediaInput.files);
  });

  function handleFiles(files) {
    Array.from(files).forEach(file => {
      if (file.type.startsWith("image/")) {
        uploadedPhotos.push(file);
        renderPreview(file, "photo");
      } else if (file.type.startsWith("video/")) {
        uploadedVideo = file;
        renderPreview(file, "video");
      }
    });
  }

  function renderPreview(file, type) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const item = document.createElement("div");
      item.className = "media-preview-item";
      item.style.backgroundImage = `url(${e.target.result})`;
      
      const remove = document.createElement("button");
      remove.className = "remove-btn";
      remove.innerHTML = "&times;";
      remove.addEventListener("click", (ev) => {
        ev.stopPropagation();
        item.remove();
        if (type === "photo") {
          uploadedPhotos = uploadedPhotos.filter(f => f !== file);
        } else {
          uploadedVideo = null;
        }
      });

      item.appendChild(remove);
      previewsBox.appendChild(item);
    };
    reader.readAsDataURL(file);
  }

  // Step 5: Studio Generation trigger
  const btnGenerate = document.getElementById("btn-studio-generate");
  const statusBox = document.getElementById("studio-status-box");
  const logsBox = document.getElementById("studio-logs");
  const progressBar = document.getElementById("studio-progress-bar");
  const timerText = document.getElementById("studio-timer");
  const statusText = document.getElementById("studio-status-text");

  btnGenerate.addEventListener("click", async () => {
    if (!selectedTemplate) {
      alert("Please select a template first.");
      return;
    }

    btnGenerate.disabled = true;
    statusBox.classList.remove("hide");
    logsBox.innerHTML = "";
    progressBar.style.width = "10%";

    const log = (msg) => {
      const line = document.createElement("div");
      line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
      logsBox.appendChild(line);
      logsBox.scrollTop = logsBox.scrollHeight;
    };

    log("Initializing AI Website compiler...");
    log(`Selected template: ${selectedTemplate.id}`);

    // Start timer counter
    let seconds = 0;
    const interval = setInterval(() => {
      seconds += 0.1;
      timerText.textContent = `${seconds.toFixed(1)}s`;
    }, 100);

    try {
      const form = new FormData();
      
      // Dynamic fields
      const inputs = detailsForm.querySelectorAll(".studio-input");
      inputs.forEach(input => {
        form.append(input.name, input.value);
      });

      form.append("product_type", selectedTemplate.category);
      form.append("template_id", selectedTemplate.id);

      // Photos
      uploadedPhotos.forEach(photo => {
        form.append("photos", photo);
      });

      // Video
      if (uploadedVideo) {
        form.append("videos", uploadedVideo);
      }

      log("Uploading media files and generating database record...");
      progressBar.style.width = "40%";

      const res = await adminFetch("/api/admin/generate", {
        method: "POST",
        headers: {},  // Let browser set multipart boundary
        body: form
      });

      progressBar.style.width = "80%";
      const result = await res.json();

      clearInterval(interval);

      if (result.success) {
        log("✓ Website compiled and assets uploaded successfully.");
        progressBar.style.width = "100%";
        statusText.textContent = "Website live!";
        
        log(`Live site URL: ${result.publicUrl}`);

        const linkLine = document.createElement("div");
        linkLine.innerHTML = `<a href="${result.publicUrl}" target="_blank" style="color: #d4af37; font-weight: bold;">Open Website →</a>`;
        logsBox.appendChild(linkLine);
      } else {
        throw new Error(result.message || "Generation error.");
      }

    } catch (err) {
      clearInterval(interval);
      log(`Error: ${err.message}`);
      progressBar.style.width = "100%";
      progressBar.style.backgroundColor = "#ff6384";
      statusText.textContent = "Compilation failed.";
    } finally {
      btnGenerate.disabled = false;
    }
  });

  // ─── GENERATED WEBSITES PORT ───────────────────────────────────────────────
  async function loadGeneratedWebsites() {
    try {
      const res = await adminFetch("/api/admin/websites");
      const websites = await res.json();

      const list = document.getElementById("sites-list");
      list.innerHTML = "";

      websites.forEach(site => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td><code>${site.website_id}</code></td>
          <td><code>${site.order_id.slice(0, 8)}</code></td>
          <td><a href="${site.public_url}" target="_blank">${site.public_url}</a></td>
          <td>${new Date(site.generated_at).toLocaleString()}</td>
          <td>
            <button class="btn-icon btn-delete-site" data-id="${site.order_id}" title="Delete site record">
              <i data-lucide="trash-2"></i>
            </button>
          </td>
        `;
        list.appendChild(row);
      });

      lucide.createIcons();

      document.querySelectorAll(".btn-delete-site").forEach(btn => {
        btn.addEventListener("click", async () => {
          const orderId = btn.getAttribute("data-id");
          if (confirm("Are you sure you want to delete this website record?")) {
            await adminFetch(`/api/admin/orders/${orderId}`, { method: "DELETE", headers: {} });
            loadGeneratedWebsites();
          }
        });
      });

    } catch (err) {
      console.error("Failed to load generated websites:", err);
    }
  }

  // ─── TEMPLATE MARKETPLACE PORT ──────────────────────────────────────────────
  let marketplaceTemplates = [];

  async function loadMarketplace() {
    try {
      const res = await adminFetch("/api/admin/marketplace");
      marketplaceTemplates = await res.json();
      renderMarketplace();
    } catch (err) {
      console.error("Failed to load marketplace templates:", err);
    }
  }

  function renderMarketplace() {
    const grid = document.getElementById("marketplace-grid");
    grid.innerHTML = "";

    const searchQuery = document.getElementById("market-search").value.toLowerCase();
    const categoryFilter = document.getElementById("market-filter-category").value;
    const premiumFilter = document.getElementById("market-filter-premium").value;

    const filtered = marketplaceTemplates.filter(tmpl => {
      const m = tmpl.manifest;
      
      // Search
      const matchesSearch = !searchQuery || 
        m.name.toLowerCase().includes(searchQuery) ||
        m.id.toLowerCase().includes(searchQuery) ||
        m.category.toLowerCase().includes(searchQuery) ||
        (m.tags && m.tags.some(t => t.toLowerCase().includes(searchQuery)));

      // Category
      const matchesCategory = !categoryFilter || m.category === categoryFilter;

      // Premium
      const matchesPremium = !premiumFilter || 
        (premiumFilter === "premium" && m.premium) ||
        (premiumFilter === "free" && !m.premium);

      return matchesSearch && matchesCategory && matchesPremium;
    });

    filtered.forEach(tmpl => {
      const m = tmpl.manifest;
      const card = document.createElement("div");
      card.className = `glass-card tmpl-card ${tmpl.enabled === false ? 'disabled' : ''}`;
      
      const badgeClass = m.premium ? 'premium' : 'free';
      const badgeText = m.premium ? 'Premium' : 'Free';

      card.innerHTML = `
        <div class="tmpl-cover" style="position: relative;">
          <span class="badge-tier ${badgeClass}">${badgeText}</span>
          <span class="tmpl-status-overlay">${tmpl.enabled !== false ? 'Enabled' : 'Disabled'}</span>
          <i data-lucide="layers" style="width: 48px; height: 48px; color: var(--accent)"></i>
        </div>
        <div class="tmpl-info" style="flex: 1;">
          <h3>${m.name}</h3>
          <span>ID: <code>${m.id}</code> | Version ${m.version}</span>
          <p>${m.description || 'No description provided.'}</p>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.5rem;">
            Author: <strong>${m.author || 'Unknown'}</strong><br>
            Tags: <em>${(m.tags || []).join(", ")}</em>
          </div>
        </div>
        <div class="tmpl-card-footer">
          <button class="btn-luxury-action btn-toggle-state" data-id="${tmpl.id}" data-enabled="${tmpl.enabled !== false}">
            <i data-lucide="${tmpl.enabled !== false ? 'eye-off' : 'eye'}"></i> ${tmpl.enabled !== false ? 'Disable' : 'Enable'}
          </button>
          <button class="btn-luxury-action btn-export-tmpl" data-id="${tmpl.id}" title="Export ZIP">
            <i data-lucide="download"></i> Export
          </button>
          <button class="btn-luxury-action btn-duplicate-tmpl" data-id="${tmpl.id}" title="Duplicate / Clone">
            <i data-lucide="copy"></i> Duplicate
          </button>
          <button class="btn-luxury-action btn-delete-tmpl" data-id="${tmpl.id}" style="color: #ff6384;" title="Uninstall Template">
            <i data-lucide="trash-2"></i> Delete
          </button>
        </div>
      `;
      grid.appendChild(card);
    });

    lucide.createIcons();

    // Bind Marketplace actions
    document.querySelectorAll(".btn-toggle-state").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const currentEnabled = btn.getAttribute("data-enabled") === "true";
        await adminFetch(`/api/admin/marketplace/toggle/${id}`, {
          method: "POST",
          headers: {},
          body: JSON.stringify({ enabled: !currentEnabled })
        });
        loadMarketplace();
      });
    });

    document.querySelectorAll(".btn-export-tmpl").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        window.location.href = `/api/admin/marketplace/export/${id}?admin_key=${encodeURIComponent(localStorage.getItem("hn_admin_key") || "")}`;
      });
    });

    document.querySelectorAll(".btn-duplicate-tmpl").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const newId = prompt("Enter a new ID for the duplicated template (e.g. sorry-copy):");
        if (newId) {
          const res = await adminFetch(`/api/admin/marketplace/duplicate/${id}`, {
            method: "POST",
            headers: {},
            body: JSON.stringify({ newId })
          });
          const result = await res.json();
          if (result.success) {
            loadMarketplace();
          } else {
            alert(`Duplication failed: ${result.message}`);
          }
        }
      });
    });

    document.querySelectorAll(".btn-delete-tmpl").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        if (confirm(`Are you sure you want to delete template "${id}"? This will permanently delete the folder.`)) {
          await adminFetch(`/api/admin/marketplace/${id}`, { method: "DELETE", headers: {} });
          loadMarketplace();
        }
      });
    });
  }

  // Bind Search & Filters
  document.getElementById("market-search").addEventListener("input", renderMarketplace);
  document.getElementById("market-filter-category").addEventListener("change", renderMarketplace);
  document.getElementById("market-filter-premium").addEventListener("change", renderMarketplace);

  // ZIP Importer file input change listener
  const zipInput = document.getElementById("zip-import-input");
  zipInput.addEventListener("change", async () => {
    const file = zipInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("template_zip", file);

    try {
      const res = await adminFetch("/api/admin/marketplace/import", {
        method: "POST",
        headers: {},  // Let browser set multipart boundary
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        alert("Template ZIP imported and validated successfully!");
        loadMarketplace();
      } else {
        alert(`Import failed: ${result.message}`);
      }
    } catch (err) {
      alert(`Import error: ${err.message}`);
    } finally {
      zipInput.value = ""; // Reset
    }
  });

});
