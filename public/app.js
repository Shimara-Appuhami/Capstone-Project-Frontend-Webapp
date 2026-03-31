const gatewayBaseUrl = window.RUNTIME_CONFIG.gatewayBaseUrl.replace(/\/$/, "");
const gatewayUrlElement = document.getElementById("gateway-url");
const userListElement = document.getElementById("user-list");
const catalogListElement = document.getElementById("catalog-list");
const mediaListElement = document.getElementById("media-list");
const activityLogElement = document.getElementById("activity-log");

gatewayUrlElement.textContent = gatewayBaseUrl;

const log = (message) => {
  const timestamp = new Date().toLocaleTimeString();
  activityLogElement.textContent = `[${timestamp}] ${message}\n` + activityLogElement.textContent;
};

const renderCards = (element, items, formatter) => {
  if (!items.length) {
    element.innerHTML = '<div class="card">No records yet.</div>';
    return;
  }
  element.innerHTML = items.map(formatter).join("");
};

async function requestJson(path, options = {}) {
  const response = await fetch(`${gatewayBaseUrl}${path}`, options);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `${response.status} ${response.statusText}`);
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

async function loadUsers() {
  const users = await requestJson("/api/students");
  renderCards(userListElement, users, (user) => `
    <article class="card">
      <strong>${user.fullName}</strong>
      <div>${user.email}</div>
      <div>${user.role}</div>
    </article>
  `);
  log(`Loaded ${users.length} user records from Student Service.`);
}

async function loadCatalog() {
  const items = await requestJson("/api/subjects");
  renderCards(catalogListElement, items, (item) => `
    <article class="card">
      <strong>${item.title}</strong>
      <div>${item.category}</div>
      <div>${item.description}</div>
      <div>LKR ${Number(item.price).toFixed(2)}</div>
    </article>
  `);
  log(`Loaded ${items.length} catalog records from Subject Service.`);
}

async function loadMedia() {
  const items = await requestJson("/api/documents");
  renderCards(mediaListElement, items, (item) => `
    <article class="card">
      <strong>${item.fileName}</strong>
      <div>${item.contentType}</div>
      <div><a href="${gatewayBaseUrl}/api/documents/${item.id}/download" target="_blank" rel="noreferrer">Download</a></div>
      <div><a href="${item.accessUrl}" target="_blank" rel="noreferrer">Storage URL</a></div>
    </article>
  `);
  log(`Loaded ${items.length} media records from Document Service.`);
}

async function refreshAll() {
  try {
    await Promise.all([loadUsers(), loadCatalog(), loadMedia()]);
  } catch (error) {
    log(`Refresh failed: ${error.message}`);
  }
}

document.getElementById("refresh-all").addEventListener("click", refreshAll);

document.getElementById("user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  try {
    await requestJson("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    event.currentTarget.reset();
    log(`Created user ${payload.fullName}.`);
    await loadUsers();
  } catch (error) {
    log(`User creation failed: ${error.message}`);
  }
});

document.getElementById("catalog-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.price = Number(payload.price);
  try {
    await requestJson("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    event.currentTarget.reset();
    log(`Created catalog item ${payload.title}.`);
    await loadCatalog();
  } catch (error) {
    log(`Catalog item creation failed: ${error.message}`);
  }
});

document.getElementById("media-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData();
  const fileInput = event.currentTarget.elements.namedItem("file");
  if (!fileInput.files.length) {
    return;
  }
  formData.append("file", fileInput.files[0]);
  try {
    const response = await fetch(`${gatewayBaseUrl}/api/documents`, {
      method: "POST",
      body: formData
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    event.currentTarget.reset();
    log(`Uploaded media file ${fileInput.files[0].name}.`);
    await loadMedia();
  } catch (error) {
    log(`Media upload failed: ${error.message}`);
  }
});

refreshAll();

