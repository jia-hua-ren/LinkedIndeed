// Popup entry point: owns state and coordinates views, events, and services.
import {
  renderUnsupported,
  renderNotAJobPage,
  renderUnknownError,
  renderTabs,
} from "./UI/renderStatesHTML.js";
import { showToast } from "./UI/toast.js";
import { escHTML, formatDate } from "./utils/utils.js";
import { SITE_LABELS } from "./utils/globals.js";

import { state, DEFAULT_COLUMNS } from "./state.js";
import { renderSnapView } from "./views/snapView.js";
import { renderSettingsView } from "./views/settingsView.js";
import { bindPanelEvents } from "./eventHandlers.js";
import { loadSettings, saveSettings } from "./services/storage.js";
import { copyText } from "./services/clipboard.js";
import { loadCurrentJob } from "./services/tabService.js";

const panel = document.getElementById("mainPanel");

document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {
  bindEvents();

  try {
    await Promise.all([loadSettings(state), loadJob()]);
  } catch (error) {
    console.error("Failed to initialize popup:", error);
    showToast("Something went wrong while loading the popup.");
    setPanel(renderUnknownError());
  }
}

function bindEvents() {
  bindPanelEvents(panel, {
    onAction: handleAction,
    onChange: handleChange,
    onKeydown: handleKeydown,
  });
}

async function loadJob() {
  const result = await loadCurrentJob({
    isSupportedJobSite,
    detectJobPageSite,
  });

  state.currentTab = result.currentTab;
  state.pageMode = result.pageMode;
  state.jobInfo = result.jobInfo;

  if (state.pageMode === "unsupported-site") {
    setPanel(renderUnsupported());
  } else if (state.pageMode === "supported-site-non-job") {
    setPanel(renderNotAJobPage());
  } else {
    renderSnapTab();
  }
}

function setPanel(html) {
  if (panel) panel.innerHTML = html;
}

function renderSnapTab() {
  if (!state.jobInfo) {
    if (state.pageMode === "unsupported-site") {
      setPanel(renderUnsupported());
    } else if (state.pageMode === "supported-site-non-job") {
      setPanel(renderNotAJobPage());
    } else {
      setPanel(renderUnknownError());
    }
    return;
  }

  setPanel(
    renderTabs("snap") +
      renderSnapView({
        jobInfo: state.jobInfo,
        editingField: state.editingField,
        siteLabels: SITE_LABELS,
        escHTML,
      }),
  );
}

function renderSettingsTab() {
  setPanel(
    renderTabs("settings") +
      renderSettingsView({
        excelColumns: state.excelColumns,
        defaultColumns: DEFAULT_COLUMNS,
        columnOptions: state.columnOptions,
        dateFormatOptions: state.dateFormatOptions,
      }),
  );
}

async function handleAction(action, actionEl) {
  switch (action) {
    case "copy-current-url":
      await copyURL();
      break;

    case "copy-excel":
      await copyExcel();
      break;

    case "switch-tab":
      if (actionEl.dataset.tab === "settings") renderSettingsTab();
      else renderSnapTab();
      break;

    case "toggle-date-more": {
      const index = Number.parseInt(actionEl.dataset.index, 10);
      if (Number.isNaN(index)) return;

      const optionsEl = panel.querySelector(
        `.date-options[data-index="${index}"]`,
      );
      if (optionsEl) {
        optionsEl.style.display =
          optionsEl.style.display === "none" ? "block" : "none";
      }
      break;
    }

    case "add-col":
      state.excelColumns.push({ type: "blank" });
      renderSettingsTab();
      break;

    case "remove-col": {
      const index = Number.parseInt(actionEl.dataset.index, 10);
      if (Number.isNaN(index)) return;
      state.excelColumns.splice(index, 1);
      renderSettingsTab();
      break;
    }

    case "save-settings":
      try {
        await saveSettings(state);
        showToast("Settings saved");
      } catch (error) {
        console.error("Failed to save settings:", error);
        showToast("Could not save settings. Please try again.");
      }
      break;

    case "edit-field":
      state.editingField = actionEl.dataset.field;
      renderSnapTab();
      requestAnimationFrame(() => {
        const input = panel.querySelector(
          `[data-edit-field="${state.editingField}"]`,
        );
        if (input) {
          input.focus();
          input.select();
        }
      });
      break;

    case "save-field":
      await saveEditedField(actionEl.dataset.field);
      break;
  }
}

function handleChange(event) {
  const element = event.target;
  const action = element?.dataset?.action;
  if (!action) return;

  if (action === "col-change") {
    const index = Number.parseInt(element.dataset.index, 10);
    if (Number.isNaN(index)) return;

    const column = state.excelColumns[index];
    if (!column) return;
    column.type = element.value;
    if (column.type === "date" && !column.format) {
      column.format = "MM/DD/YYYY";
    }
    // Re-render so selecting "date" immediately displays its format controls.
    renderSettingsTab();
  } else if (action === "date-format-change") {
    const index = Number.parseInt(element.dataset.index, 10);
    if (!Number.isNaN(index)) {
      const column = state.excelColumns[index];
      if (column?.type === "date") {
        column.format = element.value;
      }
    }
  }
}

async function handleKeydown(event) {
  const input = event.target.closest("[data-edit-field]");
  if (!input) return;

  if (event.key === "Enter") {
    event.preventDefault();
    await saveEditedField(input.dataset.editField);
  } else if (event.key === "Escape") {
    state.editingField = null;
    renderSnapTab();
  }
}

async function copyURL() {
  if (!state.jobInfo) return;

  const toCopy = state.jobInfo.cleanUrl || "";
  const button = panel.querySelector("#copyBtn");

  try {
    await copyText(toCopy);
    if (button) {
      button.textContent = "Copied!";
      button.classList.add("copied");
    }
  } catch (error) {
    console.error("Failed to copy job URL:", error);
    if (button) {
      button.textContent = "Copy";
      button.classList.remove("copied");
    }
    showToast("Could not copy URL. Please try again.");
  }
}

async function copyExcel() {
  if (!state.excelColumnsSet) {
    showToast("Set Excel columns in Settings first.");
    return;
  }
  if (!state.jobInfo) return;

  const row = state.excelColumns
    .map((column) => {
      const key = column.type;
      if (!key || key === "blank") return "";
      if (key === "date") {
        const format = column.format || "MM/DD/YYYY";
        return formatDate(new Date(), format);
      }
      return state.jobInfo[key] || "";
    })
    .join("\t");

  try {
    await copyText(row);
    showToast("Copied Excel row to clipboard!");
  } catch (error) {
    console.error("Failed to copy Excel row:", error);
    showToast("Could not copy Excel row. Please try again.");
  }
}

async function saveEditedField(field) {
  if (!state.jobInfo || !field) return;

  const input = panel.querySelector(`[data-edit-field="${field}"]`);
  if (!input) return;

  state.jobInfo[field] = input.value.trim();
  state.editingField = null;

  if (state.currentTab?.id) {
    try {
      await chrome.tabs.sendMessage(state.currentTab.id, {
        action: "updateJobInfo",
        field,
        value: state.jobInfo[field],
      });
    } catch (error) {
      // Keep the popup's local value, but report that the page update failed.
      console.error("Could not update the content script:", error);
    }
  }

  renderSnapTab();
  showToast("Field updated");
}
