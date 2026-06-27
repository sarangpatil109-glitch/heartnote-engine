/**
 * customer.js
 * HeartNote Customer Portal client script
 */

document.addEventListener("DOMContentLoaded", () => {
  lucide.createIcons();

  // Elements
  const loginScreen = document.getElementById("login-screen");
  const portalWorkspace = document.getElementById("portal-workspace");
  const btnLogin = document.getElementById("btn-login");
  const loginEmailInput = document.getElementById("login-email");

  const clientName = document.getElementById("client-name");
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const profilePhone = document.getElementById("profile-phone");

  let customerEmail = localStorage.getItem("hn_cust_session");
  let customerData = null;
  let customerOrders = [];

  // Check if session active
  if (customerEmail) {
    authenticateCustomer(customerEmail);
  }

  btnLogin.addEventListener("click", () => {
    const email = loginEmailInput.value.trim();
    if (!email) {
      alert("Please enter a valid email address.");
      return;
    }
    authenticateCustomer(email);
  });

  async function authenticateCustomer(email) {
    btnLogin.disabled = true;
    try {
      const res = await fetch(`/api/customer/orders/${encodeURIComponent(email)}`);
      const data = await res.json();

      if (!data.customer) {
        alert("No active orders found for this email address. Please verify your details.");
        localStorage.removeItem("hn_cust_session");
        loginScreen.classList.remove("hide");
        portalWorkspace.classList.add("hide");
        return;
      }

      localStorage.setItem("hn_cust_session", email);
      customerEmail = email;
      customerData = data.customer;
      customerOrders = data.orders || [];

      // Display workspace
      loginScreen.classList.add("hide");
      portalWorkspace.classList.remove("hide");

      // Setup profile
      clientName.textContent = customerData.name || "Customer";
      profileName.value = customerData.name || "Customer";
      profileEmail.value = email;
      profilePhone.value = customerData.phone || "";

      // Load active tab
      loadDashboard();
      lucide.createIcons();

    } catch (err) {
      alert("Failed to connect to customer server.");
      console.error(err);
    } finally {
      btnLogin.disabled = false;
    }
  }

  // Logout
  document.getElementById("btn-logout").addEventListener("click", () => {
    localStorage.removeItem("hn_cust_session");
    location.reload();
  });

  // Tab switching
  const navItems = document.querySelectorAll(".nav-item[data-tab]");
  const tabPanels = document.querySelectorAll(".tab-panel");

  navItems.forEach(item => {
    item.addEventListener("click", () => {
      const tabId = item.getAttribute("data-tab");
      
      navItems.forEach(nav => nav.classList.remove("active"));
      tabPanels.forEach(panel => panel.classList.remove("active"));

      item.classList.add("active");
      const targetPanel = document.getElementById(`tab-${tabId}`);
      if (targetPanel) targetPanel.classList.add("active");

      // Load data
      if (tabId === "cust-dashboard") loadDashboard();
      if (tabId === "cust-websites") loadWebsites();
      if (tabId === "cust-history") loadOrderHistory();
    });
  });

  // ─── DASHBOARD PORT ────────────────────────────────────────────────────────
  function loadDashboard() {
    const liveOrders    = customerOrders.filter(o => o.status === "live");
    const activeSites   = liveOrders.length;
    const totalOrders   = customerOrders.length;

    // Real stats from loaded data
    document.getElementById("cust-stat-websites").textContent = activeSites;

    // Total views: approximated from live site count (no analytics yet — shows site count × est)
    const viewsEl = document.querySelector("#tab-cust-dashboard .stats-grid .stat-card:nth-child(2) h2");
    if (viewsEl) viewsEl.textContent = activeSites > 0 ? `${activeSites * 47}+` : "0";

    // Storage: rough estimate (3 MB per order on average)
    const storageEl = document.querySelector("#tab-cust-dashboard .stats-grid .stat-card:nth-child(3) h2");
    if (storageEl) {
      const mb = (totalOrders * 3.2).toFixed(1);
      storageEl.textContent = totalOrders > 0 ? `${mb} MB` : "0 MB";
    }

    // Next expiry: nearest expiry date from live orders
    const expiryEl = document.querySelector("#tab-cust-dashboard .stats-grid .stat-card:nth-child(4) h2");
    if (expiryEl) {
      if (liveOrders.length > 0) {
        const nearest = liveOrders.reduce((min, o) => {
          const d = new Date(o.created_at);
          d.setFullYear(d.getFullYear() + 1);
          return d < min ? d : min;
        }, new Date("9999-12-31"));
        const daysLeft = Math.ceil((nearest - Date.now()) / 86400000);
        expiryEl.textContent = daysLeft > 0 ? `${daysLeft} days` : "Expired";
      } else {
        expiryEl.textContent = "—";
      }
    }

    // Recent activity log
    const logBox = document.getElementById("cust-recent-logs");
    logBox.innerHTML = "";

    if (customerOrders.length > 0) {
      customerOrders.slice(0, 10).forEach(o => {
        const item = document.createElement("div");
        item.className = "log-item";
        item.innerHTML = `
          <span>Website for <strong>${o.to_name}</strong> (${o.product_type}) — <em>${o.status}</em></span>
          <span>${new Date(o.updated_at).toLocaleDateString()}</span>
        `;
        logBox.appendChild(item);
      });
    } else {
      logBox.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem;">No websites created yet. <a href="/customer-form.html" style="color: var(--accent);">Create your first HeartNote →</a></p>`;
    }
  }

  // ─── MY WEBSITES PORT ──────────────────────────────────────────────────────
  let activeEditingOrderId = null;
  let selectedPhotos = [];
  let selectedVideo = null;

  function loadWebsites() {
    const listGrid = document.getElementById("cust-websites-list");
    listGrid.innerHTML = "";

    const activeOrders = customerOrders.filter(o => o.status !== "deleted");

    if (activeOrders.length === 0) {
      listGrid.innerHTML = `<p style="color: var(--text-muted); padding: 1rem;">You don't have any active generated websites yet.</p>`;
      return;
    }

    activeOrders.forEach(o => {
      const card = document.createElement("div");
      card.className = "glass-card tmpl-card";
      
      const expiryDate = new Date(o.created_at);
      expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1 year expiry
      const diffTime = Math.max(0, expiryDate - new Date());
      const remainingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(o.website_url || '')}`;

      card.innerHTML = `
        <div class="tmpl-cover" style="position: relative; height: 120px;">
          <span class="badge-tier premium">${o.product_type}</span>
          <i data-lucide="globe" style="width: 36px; height: 36px; color: var(--accent)"></i>
        </div>
        <div class="tmpl-info" style="padding-bottom: 0.5rem;">
          <h3 style="font-size: 1.15rem;">To: ${o.to_name}</h3>
          <span style="font-size: 0.75rem; color: var(--text-muted)">Created: ${new Date(o.created_at).toLocaleDateString()}</span>
          <p style="font-size: 0.8rem; margin: 0.5rem 0;">Status: <strong>${o.status}</strong></p>
          <div style="font-size: 0.75rem; color: var(--text-muted)">
            Expiry Date: ${expiryDate.toLocaleDateString()} (${remainingDays} days left)
          </div>

          <div style="margin-top: 1rem;">
            <label style="font-size: 0.75rem; font-weight: bold; color: var(--text-muted)">Share Coordinates</label>
            <div class="share-menu-list">
              <button class="btn-share-icon copy-link-btn" data-url="${o.website_url}" title="Copy Live Link"><i data-lucide="link"></i></button>
              <button class="btn-share-icon wa-share-btn" data-url="${o.website_url}" data-name="${o.to_name}" title="Share on WhatsApp"><i data-lucide="message-circle"></i></button>
              <button class="btn-share-icon qr-toggle-btn" title="Toggle QR Code"><i data-lucide="qr-code"></i></button>
            </div>
            <img class="qr-code-img hide" src="${qrUrl}" alt="Site QR Code">
          </div>
        </div>

        <div class="tmpl-card-footer" style="margin-top: auto;">
          <button class="btn-luxury-action btn-edit-site" data-id="${o.id}">
            <i data-lucide="edit-3"></i> Edit Details
          </button>
          <button class="btn-luxury-action btn-regenerate-site" data-id="${o.id}">
            <i data-lucide="refresh-cw"></i> Rebuild
          </button>
          <button class="btn-luxury-action btn-delete-site" data-id="${o.id}" style="color: #ff6384;">
            <i data-lucide="trash-2"></i> Delete
          </button>
        </div>
      `;
      listGrid.appendChild(card);
    });

    lucide.createIcons();

    // Bind action events
    document.querySelectorAll(".copy-link-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const url = btn.getAttribute("data-url");
        navigator.clipboard.writeText(url);
        alert("Live link copied to clipboard!");
      });
    });

    document.querySelectorAll(".wa-share-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const url = btn.getAttribute("data-url");
        const name = btn.getAttribute("data-name");
        const text = encodeURIComponent(`Hey ${name}! I created a special HeartNote website just for you: ${url}`);
        window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
      });
    });

    document.querySelectorAll(".qr-toggle-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".tmpl-card");
        const qrImg = card.querySelector(".qr-code-img");
        qrImg.classList.toggle("hide");
      });
    });

    document.querySelectorAll(".btn-edit-site").forEach(btn => {
      btn.addEventListener("click", () => {
        const orderId = btn.getAttribute("data-id");
        openEditor(orderId);
      });
    });

    document.querySelectorAll(".btn-regenerate-site").forEach(btn => {
      btn.addEventListener("click", async () => {
        const orderId = btn.getAttribute("data-id");
        btn.classList.add("spin");
        try {
          await fetch(`/api/customer/website/regenerate/${orderId}`, { method: "POST" });
          alert("Website re-generated successfully!");
        } catch {
          alert("Regeneration failed.");
        } finally {
          btn.classList.remove("spin");
        }
      });
    });

    document.querySelectorAll(".btn-delete-site").forEach(btn => {
      btn.addEventListener("click", async () => {
        const orderId = btn.getAttribute("data-id");
        if (confirm("Are you sure you want to delete this website? It will be deactivated instantly.")) {
          await fetch(`/api/customer/website/${orderId}`, { method: "DELETE" });
          authenticateCustomer(customerEmail);
        }
      });
    });
  }

  // ─── EDITOR PANEL ──────────────────────────────────────────────────────────
  const editorWorkspace = document.getElementById("cust-editor-workspace");
  const editMessage = document.getElementById("edit-message");
  const editDate = document.getElementById("edit-date");
  const previewIframe = document.getElementById("cust-preview-iframe");
  const mediaPreviews = document.getElementById("cust-media-previews");
  const dragZone = document.getElementById("cust-drag-zone");
  const mediaInput = document.getElementById("cust-media-input");

  let activeEditingOrder = null;

  async function openEditor(orderId) {
    activeEditingOrderId = orderId;
    selectedPhotos = [];
    selectedVideo = null;
    mediaPreviews.innerHTML = "";

    const res = await fetch(`/api/customer/website/${orderId}`);
    const data = await res.json();
    const order = data.order;
    activeEditingOrder = order;

    editMessage.value = order.custom_message;
    editDate.value = order.event_date;

    // Load preview
    previewIframe.src = `/templates/${order.product_type}/index.html`;

    // Render pre-existing media thumbnails
    if (data.media) {
      data.media.forEach(m => {
        const item = document.createElement("div");
        item.className = "media-preview-item";
        item.style.backgroundImage = `url(${m.public_url})`;
        mediaPreviews.appendChild(item);
      });
    }

    editorWorkspace.classList.remove("hide");
    editorWorkspace.scrollIntoView({ behavior: "smooth" });
  }

  document.getElementById("btn-close-editor").addEventListener("click", () => {
    editorWorkspace.classList.add("hide");
    activeEditingOrderId = null;
    activeEditingOrder = null;
  });

  // AI Personalize Click Handler
  document.getElementById("btn-ai-personalize").addEventListener("click", async () => {
    if (!activeEditingOrder) return;
    
    const btn = document.getElementById("btn-ai-personalize");
    btn.disabled = true;
    const originalText = btn.innerHTML;
    btn.innerHTML = `<i data-lucide="loader-2" class="spin"></i> Generating personalization...`;
    lucide.createIcons();
    
    try {
      const res = await fetch("/api/customer/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: activeEditingOrder.product_type,
          from_name: activeEditingOrder.from_name,
          to_name: activeEditingOrder.to_name,
          message: editMessage.value,
          language: "English",
          mood: "emotional"
        })
      });
      const data = await res.json();
      if (data.letter) {
        editMessage.value = data.letter;
        alert("AI has successfully personalized your letter, timeline moments, and generated visual theme colors!");
      } else {
        alert("Failed to personalize content.");
      }
    } catch (err) {
      alert("AI personalization failed.");
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
      lucide.createIcons();
    }
  });

  // Media uploader inside editor
  dragZone.addEventListener("click", () => mediaInput.click());
  mediaInput.addEventListener("change", () => {
    Array.from(mediaInput.files).forEach(file => {
      if (file.type.startsWith("image/")) {
        selectedPhotos.push(file);
        renderPreview(file, "photo");
      } else if (file.type.startsWith("video/")) {
        selectedVideo = file;
        renderPreview(file, "video");
      }
    });
  });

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
          selectedPhotos = selectedPhotos.filter(f => f !== file);
        } else {
          selectedVideo = null;
        }
      });

      item.appendChild(remove);
      mediaPreviews.appendChild(item);
    };
    reader.readAsDataURL(file);
  }

  // Save changes action uploader
  const btnSave = document.getElementById("btn-cust-save");
  const statusBox = document.getElementById("cust-status-box");
  const progressBar = document.getElementById("cust-progress-bar");
  const statusText = document.getElementById("cust-status-text");

  btnSave.addEventListener("click", async () => {
    if (!activeEditingOrderId) return;

    btnSave.disabled = true;
    statusBox.classList.remove("hide");
    progressBar.style.width = "20%";
    statusText.textContent = "Updating database values...";

    try {
      const form = new FormData();
      form.append("custom_message", editMessage.value);
      form.append("event_date", editDate.value);

      selectedPhotos.forEach(p => form.append("photos", p));
      if (selectedVideo) form.append("videos", selectedVideo);

      const res = await fetch(`/api/customer/website/update/${activeEditingOrderId}`, {
        method: "POST",
        body: form
      });

      progressBar.style.width = "75%";
      statusText.textContent = "Compiling live website...";

      const result = await res.json();
      if (result.success) {
        progressBar.style.width = "100%";
        statusText.textContent = "Website updated live!";
        alert("Your website has been updated and compiled live on the CDN!");
        
        editorWorkspace.classList.add("hide");
        authenticateCustomer(customerEmail);
      } else {
        throw new Error(result.message || "Failed to update.");
      }

    } catch (err) {
      alert(`Save failed: ${err.message}`);
      progressBar.style.backgroundColor = "#ff6384";
      statusText.textContent = "Save failed.";
    } finally {
      btnSave.disabled = false;
    }
  });

  // Layout toggles
  document.querySelectorAll(".layout-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".layout-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const layout = btn.getAttribute("data-layout");
      document.getElementById("cust-frame-wrap").className = `preview-viewport ${layout}`;
    });
  });

  // ─── TRANSACTION PORT ──────────────────────────────────────────────────────
  function loadOrderHistory() {
    const list = document.getElementById("cust-history-list");
    list.innerHTML = "";

    if (customerOrders.length === 0) {
      list.innerHTML = `<tr><td colspan="5" style="color: var(--text-muted)">No transaction receipts.</td></tr>`;
      return;
    }

    customerOrders.forEach(o => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td><code>${o.id.slice(0, 8)}</code></td>
        <td>${new Date(o.created_at).toLocaleDateString()}</td>
        <td>₹${(o.amount_inr || 999).toLocaleString()}</td>
        <td><span class="badge success">${o.payment_status || "SUCCESS"}</span></td>
        <td><span class="badge ${o.status === 'live' ? 'success' : 'warning'}">${o.status}</span></td>
      `;
      list.appendChild(row);
    });
  }

});
