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
        const legacyDateFormats =
          result.dateFormats && typeof result.dateFormats === "object"
            ? result.dateFormats
            : {};
        const validColumnTypes = new Set(
          state.columnOptions.map((option) => option.val),
        );
        const validDateFormats = new Set(
          state.dateFormatOptions.map((option) => option.val),
        );

        state.excelColumns = (
          storedColumns.length ? storedColumns : DEFAULT_COLUMNS
        ).map((column, index) => {
          const type = typeof column === "string" ? column : column?.type;
          const normalizedType = validColumnTypes.has(type) ? type : "blank";
          if (normalizedType !== "date") return { type: normalizedType };

          const format =
            typeof column === "object" && column !== null
              ? column.format
              : legacyDateFormats[index];
          return {
            type: normalizedType,
            format: validDateFormats.has(format) ? format : "MM/DD/YYYY",
          };
        });
        state.excelColumnsSet = Boolean(result.excelColumnsSet);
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
        dateFormats: {},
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
