const SESSION_KEY = "plantcare.session";
const ACCOUNTS_KEY = "plantcare.accounts";
const encoder = new TextEncoder();

function showStatus(element, message, isError = false) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function readStoredJson(key, fallback, statusElement) {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    showStatus(statusElement, "This browser's storage is unavailable. Enable site storage and try again.", true);
    return null;
  }
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    showStatus(statusElement, "Saved browser data could not be read. Clear this site's storage and try again.", true);
    return null;
  }
}

function currentSession() {
  const session = readStoredJson(SESSION_KEY, null, document.querySelector("#auth-status, #header-status"));
  if (!session || typeof session.id !== "string" || typeof session.name !== "string") return null;
  return session;
}

function persistSession(session, statusElement) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    showStatus(statusElement, "Could not save your demo session. Check this browser's storage settings.", true);
    return false;
  }
}

function historyKey(session) {
  return `plantcare.history.${encodeURIComponent(session.id)}`;
}

function redirectAfterSignIn() {
  const next = new URLSearchParams(window.location.search).get("next");
  let destination = "/";
  if (next) {
    try {
      const url = new URL(next, window.location.origin);
      if (url.origin === window.location.origin) destination = `${url.pathname}${url.search}${url.hash}`;
    } catch {
      destination = "/";
    }
  }
  window.location.assign(destination);
}

function installHeader(session) {
  const signinLink = document.querySelector("#signin-link");
  const signoutButton = document.querySelector("#signout-button");
  const name = document.querySelector("#signed-in-name");
  const status = document.querySelector("#header-status");
  const homeStart = document.querySelector("#home-start");

  if (session) {
    if (signinLink) signinLink.hidden = true;
    if (signoutButton) signoutButton.hidden = false;
    if (name) {
      name.hidden = false;
      name.textContent = session.guest ? "Guest" : session.name;
    }
    if (homeStart) {
      homeStart.href = "/upload";
      homeStart.textContent = "Start a diagnosis →";
    }
  }

  signoutButton?.addEventListener("click", () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      window.location.assign("/");
    } catch {
      showStatus(status, "Could not sign out. Check this browser's storage settings.", true);
    }
  });
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error("Stored password data is invalid.");
  return new Uint8Array(hex.match(/.{2}/g).map((part) => Number.parseInt(part, 16)));
}

async function hashPassword(password, salt) {
  if (!window.crypto?.subtle) throw new Error("Secure password hashing is unavailable in this browser.");
  const key = await window.crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 160000 },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

function installSignIn() {
  const signinForm = document.querySelector("#signin-panel");
  const signupForm = document.querySelector("#signup-panel");
  if (!signinForm || !signupForm) return;

  const status = document.querySelector("#auth-status");
  const tabs = [
    { button: document.querySelector("#signin-tab"), panel: signinForm },
    { button: document.querySelector("#signup-tab"), panel: signupForm },
  ];

  for (const [index, tab] of tabs.entries()) {
    tab.button.addEventListener("click", () => {
      tabs.forEach((item, itemIndex) => {
        const active = itemIndex === index;
        item.button.classList.toggle("is-active", active);
        item.button.setAttribute("aria-selected", String(active));
        item.panel.hidden = !active;
      });
      showStatus(status, "");
    });
  }

  signinForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(signinForm);
    const email = String(form.get("email")).trim().toLowerCase();
    const password = String(form.get("password"));
    const accounts = readStoredJson(ACCOUNTS_KEY, [], status);
    if (!Array.isArray(accounts)) return;
    const account = Array.isArray(accounts) ? accounts.find((item) => item.email === email) : null;
    if (!account) {
      showStatus(status, "We couldn't find an account with that email in this browser.", true);
      return;
    }
    try {
      const actualHash = await hashPassword(password, hexToBytes(account.salt));
      if (actualHash !== account.passwordHash) {
        showStatus(status, "That password doesn't match this browser account.", true);
        return;
      }
      if (!persistSession({ id: account.id, name: account.name, role: account.role }, status)) return;
      redirectAfterSignIn();
    } catch (error) {
      showStatus(status, error instanceof Error ? error.message : "Could not sign in. Try again.", true);
    }
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!signupForm.reportValidity()) return;
    const form = new FormData(signupForm);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim().toLowerCase();
    const role = String(form.get("role"));
    const password = String(form.get("password"));
    if (password.length < 8) {
      showStatus(status, "Choose a password with at least 8 characters.", true);
      return;
    }
    try {
      const accounts = readStoredJson(ACCOUNTS_KEY, [], status);
      if (!Array.isArray(accounts)) return;
      if (accounts.some((account) => account.email === email)) {
        showStatus(status, "An account with that email already exists in this browser.", true);
        return;
      }
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const account = {
        id: window.crypto.randomUUID(),
        name,
        email,
        role,
        salt: bytesToHex(salt),
        passwordHash: await hashPassword(password, salt),
      };
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
      if (!persistSession({ id: account.id, name: account.name, role: account.role }, status)) return;
      redirectAfterSignIn();
    } catch (error) {
      showStatus(status, error instanceof Error ? error.message : "Could not create an account. Try again.", true);
    }
  });

  document.querySelector("#demo-login")?.addEventListener("click", () => {
    if (!persistSession({
      id: "demo-agronomist",
      name: "Demo Agronomist",
      role: "Agronomist",
    }, status)) return;
    redirectAfterSignIn();
  });

  document.querySelector("#guest-login")?.addEventListener("click", () => {
    if (!persistSession({ id: "guest", name: "Guest", guest: true }, status)) return;
    redirectAfterSignIn();
  });
}

function installHistory(session) {
  const list = document.querySelector("#history-list");
  if (!list || !session) return;
  const status = document.querySelector("#history-status");
  const template = document.querySelector("#history-row-template");

  const render = () => {
    const entries = readStoredJson(historyKey(session), [], status);
    list.replaceChildren();
    if (!Array.isArray(entries)) {
      showStatus(status, "Saved history has an invalid format. Clear this browser's PlantCare history and try again.", true);
      return;
    }
    if (entries.some((entry) => !entry || !/^[a-f0-9]{32}$/i.test(entry.id) || typeof entry.diagnosis !== "string")) {
      showStatus(status, "Saved history contains an invalid entry. Clear this browser's PlantCare history and try again.", true);
      return;
    }
    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      const title = document.createElement("strong");
      title.textContent = "No diagnoses yet";
      const message = document.createElement("p");
      message.textContent = "Your completed demo checks will appear here.";
      const link = document.createElement("a");
      link.href = "/upload";
      link.textContent = "Start your first diagnosis →";
      empty.append(title, message, link);
      list.append(empty);
      return;
    }

    for (const entry of entries) {
      const row = template.content.firstElementChild.cloneNode(true);
      row.dataset.scanId = entry.id;
      const image = row.querySelector("img");
      image.src = "/static/sample-leaf.svg";
      if (typeof entry.imageUrl === "string") {
        try {
          const imageUrl = new URL(entry.imageUrl, window.location.origin);
          if (imageUrl.origin === window.location.origin && /^\/(?:uploads|static)\//.test(imageUrl.pathname)) {
            image.src = imageUrl.pathname;
          }
        } catch {
          showStatus(status, "A saved image reference is invalid; the sample image is shown instead.", true);
        }
      }
      image.alt = `Leaf photo for ${entry.diagnosis}`;
      const createdAt = new Date(entry.createdAt);
      row.querySelector(".history-date").textContent = Number.isNaN(createdAt.valueOf()) ? "Date unavailable" : createdAt.toLocaleString();
      row.querySelector("h2").textContent = entry.diagnosis;
      row.querySelector(".history-details p").textContent = entry.risk;
      const open = row.querySelector(".history-open");
      open.href = `/result/${encodeURIComponent(entry.id)}`;
      row.querySelector(".history-delete").addEventListener("click", () => {
        const remaining = entries.filter((item) => item.id !== entry.id);
        try {
          localStorage.setItem(historyKey(session), JSON.stringify(remaining));
          showStatus(status, "Diagnosis removed from this browser's history.");
          render();
        } catch {
          showStatus(status, "Could not update saved history. Check this browser's storage settings.", true);
        }
      });
      list.append(row);
    }
  };

  render();
}

function saveCurrentResult(session) {
  const result = document.querySelector(".result-page[data-scan-id]");
  if (!result || !session) return;
  const status = document.querySelector("#result-save-status");
  const id = result.dataset.scanId;
  const diagnosis = document.querySelector("#result-title")?.textContent?.trim() || "Plant assessment";
  const risk = document.querySelector(".risk-tag")?.textContent?.trim() || "Demo result";
  const imageUrl = document.querySelector(".result-photo img")?.src || "";
  const key = historyKey(session);
  const entries = readStoredJson(key, [], status);
  if (!Array.isArray(entries)) {
    showStatus(status, "Could not save this result because browser history data is invalid.", true);
    return;
  }
  if (entries.some((entry) => entry.id === id)) {
    showStatus(status, "Saved in this browser's diagnosis history.");
    return;
  }
  try {
    entries.unshift({
      id,
      diagnosis,
      risk,
      imageUrl,
      resultUrl: window.location.pathname,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(key, JSON.stringify(entries));
    showStatus(status, "Saved in this browser's diagnosis history.");
  } catch {
    showStatus(status, "Could not save history. Check this browser's storage settings.", true);
  }
}

function installTreatmentTabs() {
  document.querySelectorAll(".treatment-tabs").forEach((tablist) => {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab) => tab.addEventListener("click", () => {
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        document.getElementById(item.getAttribute("aria-controls")).hidden = !active;
      });
    }));
  });
}

try {
  const session = currentSession();
  installHeader(session);
  if (document.body.dataset.requiresAuth === "true" && !session) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`/signin?next=${encodeURIComponent(next)}`);
  }
  installSignIn();
  installHistory(session);
  saveCurrentResult(session);
  installTreatmentTabs();
} catch (error) {
  const status = document.querySelector("#auth-status, #history-status, #result-save-status");
  showStatus(status, error instanceof Error ? error.message : "PlantCare couldn't load saved browser data.", true);
}
