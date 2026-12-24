import { DEFAULT_COLUMNS } from "../state.js";

export function loadSettings(state) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(
      ["excelColumns", "excelColumnsSet", "dateFormats"],
      (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        const storedColumns = Array.isArray(result.excelColumns)
          ? result.excelColumns
          : [];

        state.excelColumns = storedColumns.length
          ? storedColumns
          : DEFAULT_COLUMNS.slice();
        state.excelColumnsSet = Boolean(result.excelColumnsSet);
        state.dateFormats = result.dateFormats || {};
        resolve();
      },
    );
  });
}

export function saveSettings(state) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(
      {
        excelColumns: state.excelColumns,
        excelColumnsSet: true,
        dateFormats: state.dateFormats,
      },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        state.excelColumnsSet = true;
        resolve();
      },
    );
  });
}
