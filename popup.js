// popup.js — Linked, Indeed! popup logic
import {
  renderUnsupported,
  renderNotAJobPage,
  renderUnknownError,
  renderTabs,
} from "./UI/renderStatesHTML.js";
import { showToast } from "./UI/toast.js";
import { editableMetaField, editableTextField } from "./UI/editableFields.js";
import { escHTML, formatDate } from "./utils/utils.js";
import { SITE_LABELS } from "./utils/globals.js";

let jobInfo = null;
let excelColumns = [];
let excelColumnsSet = false;
let pageMode = "unknown";
let editingField = null;

let currentTab = null;

const DEFAULT_COLUMNS = ["company", "blank", "title", "salary", "cleanUrl"];

const COLUMN_OPTIONS = [
  { val: "company", label: "Company" },
  { val: "title", label: "Role / Title" },
  { val: "location", label: "Location" },
  { val: "salary", label: "Salary" },
  { val: "date", label: "Date" },
  { val: "cleanUrl", label: "Clean URL" },
  { val: "blank", label: "(Blank)" },
];

let dateFormats = {}; // map column index -> format string

const DATE_FORMAT_OPTIONS = [
  { val: "MM/DD/YYYY", label: "mm/dd/yyyy" },
  { val: "DD/MM/YYYY", label: "dd/mm/yyyy" },
  { val: "YYYY-MM-DD", label: "yyyy-mm-dd" },
];

// Initialize UI and load state when the popup DOM is ready.
document.addEventListener("DOMContentLoaded", async () => {
  bindPanelEvents();
  await loadSettings();
  await loadCurrentJob();
});

async function injectContentScripts(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: [
      "urlUtils.js",
      "jobsites/JobScraper.js",
      "jobsites/IndeedScraper.js",
      "jobsites/LinkedInScraper.js",
      "jobsites/GreenhouseScraper.js",
      "jobsites/AshbyScraper.js",
      "jobsites/ZipRecruiterScraper.js",
      "content.js",
    ],
  });
}

/**
 * Query the active tab, determine whether it's a supported job URL, and
 * either request job info from the content script or render a helpful panel.
 */
async function loadCurrentJob() {
  [currentTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  // catch chrome newtab which would have no URL
  if (!currentTab.url) {
    pageMode = "unsupported-site";
    setPanel(renderUnsupported());
    return;
  }
  const url = new URL(currentTab.url);

  if (!isSupportedJobSite(url)) {
    pageMode = "unsupported-site";
    setPanel(renderUnsupported());
    return;
  }

  if (!detectJobPageSite(url)) {
    pageMode = "supported-site-non-job";
    setPanel(renderNotAJobPage());
    return;
  }

  /**
   * Send a message to content script and check for initialization.
   * If initialized, it will skip re-executing the scripts.
   * If not initialized, it will execute the scripts in the content script context.
   */

  try {
    await chrome.tabs.sendMessage(currentTab.id, {
      action: "getInitialized",
    });
  } catch (e) {
    await injectContentScripts(currentTab.id);
  }

  jobInfo = await chrome.tabs.sendMessage(currentTab.id, {
    action: "getJobInfo",
  });

  pageMode = "job-page";
  renderSnapTab();
}

// ── Render States ─────────────────────────────────────────────────────────────

/**
 * Render the main "Snap" tab with job info and actions, based on the `jobInfo` object
 * retrieved from the content script.
 *
 *
 */
function renderSnapTab() {
  if (!jobInfo) {
    if (pageMode === "unsupported-site") {
      setPanel(renderUnsupported());
      return;
    }

    if (pageMode === "supported-site-non-job") {
      setPanel(renderNotAJobPage());
      return;
    }

    /**
     * This is a rare fallback default case where jobInfo isn't set but
     * there is pageMode that indicates otherwise. Left to catch rare errors
     * if any.
     */

    setPanel(renderUnknownError());
    return;
  }

  const { site, title, company, location, salary, cleanUrl } = jobInfo;
  const label = SITE_LABELS[site] || site;

  // FUTURE TODO: 3 location parameters, can cut it down, maybe make a new type/object
  const locationHTML = editableMetaField(
    editingField,
    "location",
    location,
    "Location",
    `
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>`,
  );

  const salaryHTML = editableMetaField(
    editingField,
    "salary",
    salary,
    "Salary",
    `
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>`,
  );

  const snapHtml = `
    <div id="snapView">
      <div class="job-card">
        <div class="site-badge">${escHTML(label)}</div>
        ${editableTextField(editingField, "title", title, "Job Title Unknown", "job-title")}
        ${editableTextField(editingField, "company", company, "Company Unknown", "job-company")}
        <div class="job-meta">
          ${locationHTML}
          ${salaryHTML}
        </div>
        <div class="url-row">
          <div class="url-text" title="${escHTML(cleanUrl)}">${escHTML(cleanUrl)}</div>
          <button class="copy-btn" id="copyBtn" data-action="copy-current-url">Copy</button>
        </div>
        <div style="margin-top:8px; display:flex; gap:8px;">
          <button class="save-btn" data-action="copy-excel">Copy Excel</button>
        </div>
      </div>
    </div>
  `;

  setPanel(renderTabs("snap") + snapHtml);
}

function renderSettingsTab() {
  const cols = excelColumns.length ? excelColumns : DEFAULT_COLUMNS;

  const rowsHtml = cols
    .map((c, idx) => {
      const isDate = c === "date";
      const currentFormat = dateFormats[idx] || "MM/DD/YYYY";
      const inlineMoreBtnHtml = isDate
        ? `<button class="icon-btn more" data-action="toggle-date-more" data-index="${idx}" style="margin-left:6px;">more...</button>`
        : "";
      const dateOptionsHtml = isDate
        ? `
          <div class="date-options" data-index="${idx}" style="display:none; margin-top:6px;">
            <label style="font-size:12px; color:var(--muted); margin-bottom:6px; display:block;">Date format. This is Today's date.</label>
            <select data-action="date-format-change" data-index="${idx}" style="width:100%; padding:6px; border-radius:6px; background:transparent; border:1px solid var(--border); color:var(--text);">
              ${DATE_FORMAT_OPTIONS.map((o) => `<option value="${o.val}" ${o.val === currentFormat ? "selected" : ""}>${o.label}</option>`).join("")}
            </select>
          </div>
        `
        : "";

      return `
      <div class="setting-row" data-index="${idx}" style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-direction:column; align-items:stretch;">
        <div style="display:flex; gap:8px; align-items:center;">
          <div style="flex:1; min-width:0;">
            <select data-action="col-change" data-index="${idx}" style="width:100%; padding:6px; border-radius:6px; background:transparent; border:1px solid var(--border); color:var(--text);">
              ${COLUMN_OPTIONS.map((o) => `<option value="${o.val}" ${o.val === c ? "selected" : ""}>${o.label}</option>`).join("")}
            </select>
          </div>
          ${inlineMoreBtnHtml}
          <button class="icon-btn del" data-action="remove-col" data-index="${idx}" style="margin-left:4px;">Remove</button>
        </div>
        ${dateOptionsHtml}
      </div>
    `;
    })
    .join("");

  const settingsHtml = `
    <div id="settingsView">
      <div style="margin-bottom:10px; color:var(--muted); font-size:12px;">Configure the columns for Excel/Sheets export. Use "(Blank)" to insert an empty column.</div>
      <div id="colsList">${rowsHtml}</div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button class="icon-btn" data-action="add-col">Add Column</button>
        <button class="save-btn" data-action="save-settings">Save Settings</button>
      </div>
    </div>
  `;

  setPanel(renderTabs("settings") + settingsHtml);
}

// ── Actions ───────────────────────────────────────────────────────────────────

async function copyURL() {
  if (!jobInfo) return;
  const toCopy =
    jobInfo.cleanUrl && jobInfo.cleanUrl.length ? jobInfo.cleanUrl : "";
  try {
    await copyText(toCopy);
    const btn = document.getElementById("copyBtn");
    if (btn) {
      btn.textContent = "Copied!";
      btn.classList.add("copied");
    }
  } catch (error) {
    console.error("Failed to copy job URL:", error);
    const btn = document.getElementById("copyBtn");
    if (btn) {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }
    showToast("Could not copy URL. Please try again.");
  }
}

function copyText(text) {
  return navigator.clipboard.writeText(text);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function setPanel(html) {
  document.getElementById("mainPanel").innerHTML = html;
}

function bindPanelEvents() {
  const panel = document.getElementById("mainPanel");
  if (!panel || panel.dataset.bound === "true") return;

  panel.dataset.bound = "true";
  panel.addEventListener("click", handlePanelClick);
  panel.addEventListener("change", handlePanelChange);
  panel.addEventListener("keydown", handlePanelKeydown);
}

function handlePanelClick(event) {
  const actionEl = event.target.closest("[data-action]");
  if (!actionEl || !document.getElementById("mainPanel").contains(actionEl))
    return;

  const { action } = actionEl.dataset;
  if (actionEl.disabled) return;

  switch (action) {
    case "copy-current-url":
      copyURL();
      break;
    case "copy-excel":
      copyExcel();
      break;
    case "switch-tab":
      if (actionEl.dataset.tab === "settings") {
        renderSettingsTab();
      } else {
        renderSnapTab();
      }
      break;
    case "toggle-date-more":
      const di = parseInt(actionEl.dataset.index, 10);
      if (!isNaN(di)) {
        const optionsEl = document.querySelector(
          `.date-options[data-index="${di}"]`,
        );
        if (optionsEl)
          optionsEl.style.display =
            optionsEl.style.display === "none" ? "block" : "none";
      }
      break;
    case "add-col":
      excelColumns.push("blank");
      renderSettingsTab();
      break;
    case "remove-col":
      const idx = parseInt(actionEl.dataset.index, 10);
      if (!isNaN(idx)) {
        excelColumns.splice(idx, 1);
        renderSettingsTab();
      }
      break;
    case "save-settings":
      saveSettings().then(() => showToast("Settings saved"));
      break;
    case "edit-field":
      editingField = actionEl.dataset.field;
      renderSnapTab();
      // necessary to perform edit and focusing on the field, could consider just not using it
      // but might be clunky. GPT suggested this
      requestAnimationFrame(() => {
        const input = document.querySelector(
          `[data-edit-field="${editingField}"]`,
        );
        if (input) {
          input.focus();
          input.select();
        }
      });
      break;
    case "save-field":
      saveEditedField(actionEl.dataset.field);
      break;
  }
}

function handlePanelKeydown(event) {
  const input = event.target.closest("[data-edit-field]");
  if (!input) return;

  if (event.key === "Enter") {
    event.preventDefault();
    saveEditedField(input.dataset.editField);
  } else if (event.key === "Escape") {
    editingField = null;
    renderSnapTab();
  }
}

function saveEditedField(field) {
  if (!jobInfo) return;
  const input = document.querySelector(`[data-edit-field="${field}"]`);
  if (!input) return;

  jobInfo[field] = input.value.trim();
  editingField = null;

  if (currentTab?.id) {
    chrome.tabs.sendMessage(currentTab.id, {
      action: "updateJobInfo",
      field,
      value: jobInfo[field],
    });
  }

  renderSnapTab();
  showToast("Field updated");
}

// --- Settings / Excel helpers ---

async function copyExcel() {
  if (!excelColumnsSet) {
    showToast("Set Excel columns in Settings first.");
    return;
  }
  if (!jobInfo) return;
  const mapField = (key, idx) => {
    if (!key || key === "blank") return "";
    switch (key) {
      case "company":
        return jobInfo.company || "";
      case "title":
        return jobInfo.title || "";
      case "location":
        return jobInfo.location || "";
      case "salary":
        return jobInfo.salary || "";
      case "cleanUrl":
        return jobInfo.cleanUrl || "";
      case "date": {
        const fmt = dateFormats[idx] || "MM/DD/YYYY";
        return formatDate(new Date(), fmt);
      }
      default:
        return "";
    }
  };

  const row = excelColumns.map((k, i) => mapField(k, i)).join("\t");
  try {
    await copyText(row);
    showToast("Copied Excel row to clipboard!");
  } catch (error) {
    console.error("Failed to copy Excel row:", error);
    showToast("Could not copy Excel row. Please try again.");
  }
}

function handlePanelChange(e) {
  const el = e.target;
  if (!el || !el.dataset) return;
  const action = el.dataset.action;
  if (action === "col-change") {
    const idx = parseInt(el.dataset.index, 10);
    if (!isNaN(idx)) {
      excelColumns[idx] = el.value;
      // Re-render settings so that newly-selected "date" columns show their "more..." UI immediately
      renderSettingsTab();
    }
  }
  if (action === "date-format-change") {
    const idx = parseInt(el.dataset.index, 10);
    if (!isNaN(idx)) {
      dateFormats[idx] = el.value;
    }
  }
}

function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      ["excelColumns", "excelColumnsSet", "dateFormats"],
      (res) => {
        let stored = Array.isArray(res.excelColumns) ? res.excelColumns : [];

        excelColumns = stored.length ? stored : DEFAULT_COLUMNS.slice();
        excelColumnsSet = !!res.excelColumnsSet;
        dateFormats = res.dateFormats || {};
        resolve();
      },
    );
  });
}

function saveSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      { excelColumns, excelColumnsSet: true, dateFormats },
      () => {
        excelColumnsSet = true;
        resolve();
      },
    );
  });
}
