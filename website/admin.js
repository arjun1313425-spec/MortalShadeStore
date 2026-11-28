(() => {
  const gate = document.getElementById("admin-gate");
  const workspace = document.getElementById("admin-workspace");
  const status = document.getElementById("admin-status");
  const login = document.getElementById("admin-login");
  const userLabel = document.getElementById("admin-user");
  const editor = document.getElementById("products-json");
  const saveState = document.getElementById("save-state");
  const saveButton = document.getElementById("save-products");
  const reloadButton = document.getElementById("reload-products");
  let savedProducts = [];

  function showGate(message, needsLogin = false) {
    status.textContent = message;
    if (login) login.hidden = !needsLogin;
  }
  function setEditor(products) {
    savedProducts = products;
    editor.value = JSON.stringify(products, null, 2);
    saveState.textContent = "Loaded";
  }
  async function loadAdmin() {
    try {
      const response = await fetch("/api/admin/config", { credentials: "same-origin", cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        showGate("Sign in with your Discord account on the main website, then return here.", true);
        return;
      }
      if (response.status === 403) {
        showGate("Access denied. This panel is reserved for the configured MortalShade owner Discord ID.");
        return;
      }
      if (!response.ok) {
        showGate(data.error || "Admin service is not ready. Check the database setup guide.");
        return;
      }
      userLabel.textContent = "Discord ID: 1227425503384698967";
      gate.hidden = true;
      workspace.hidden = false;
      const products = Array.isArray(data.products) ? data.products : (Array.isArray(window.MORTALSHADE_PRODUCTS) ? window.MORTALSHADE_PRODUCTS : []);
      setEditor(products);
      if (!data.products) saveState.textContent = "Using current website catalogue";
    } catch (_) {
      showGate("Could not connect to the admin service. Check that the latest Cloudflare Pages deployment is active.");
    }
  }
  async function saveProducts() {
    let products;
    try {
      products = JSON.parse(editor.value);
    } catch (_) {
      saveState.textContent = "Invalid JSON — fix the syntax";
      return;
    }
    if (!Array.isArray(products)) {
      saveState.textContent = "The top-level value must be an array";
      return;
    }
    saveButton.disabled = true;
    saveState.textContent = "Saving…";
    try {
      const response = await fetch("/api/admin/config", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ products })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Save failed");
      setEditor(products);
      saveState.textContent = "Saved successfully";
    } catch (error) {
      saveState.textContent = error.message || "Could not save";
    } finally {
      saveButton.disabled = false;
    }
  }
  document.querySelectorAll("[data-panel]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-panel]").forEach(tab => tab.classList.toggle("active", tab === button));
      document.querySelectorAll(".admin-panel").forEach(panel => { panel.hidden = panel.id !== "panel-" + button.dataset.panel; });
    });
  });
  if (saveButton) saveButton.addEventListener("click", saveProducts);
  if (reloadButton) reloadButton.addEventListener("click", loadAdmin);
  if (editor) editor.addEventListener("input", () => { saveState.textContent = "Unsaved changes"; });
  loadAdmin();
})();
