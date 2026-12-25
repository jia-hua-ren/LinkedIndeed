export function renderSettingsView({
  excelColumns,
  defaultColumns,
  columnOptions,
  dateFormatOptions,
}) {
  const columns = excelColumns.length ? excelColumns : defaultColumns;

  const rowsHTML = columns
    .map((column, index) => {
      const type =
        typeof column === "string" ? column : column?.type || "blank";
      const isDate = type === "date";
      const currentFormat =
        (typeof column === "object" && column !== null && column.format) ||
        "MM/DD/YYYY";

      const moreButtonHTML = isDate
        ? `<button class="icon-btn more" data-action="toggle-date-more" data-index="${index}" style="margin-left:6px;">more...</button>`
        : "";

      const dateOptionsHTML = isDate
        ? `
          <div class="date-options" data-index="${index}" style="display:none; margin-top:6px;">
            <label style="font-size:12px; color:var(--muted); margin-bottom:6px; display:block;">Date format. This is Today's date.</label>
            <select data-action="date-format-change" data-index="${index}" style="width:100%; padding:6px; border-radius:6px; background:transparent; border:1px solid var(--border); color:var(--text);">
              ${dateFormatOptions
                .map(
                  (option) =>
                    `<option value="${option.val}" ${option.val === currentFormat ? "selected" : ""}>${option.label}</option>`,
                )
                .join("")}
            </select>
          </div>
        `
        : "";

      return `
        <div class="setting-row" data-index="${index}" style="display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-direction:column; align-items:stretch;">
          <div style="display:flex; gap:8px; align-items:center;">
            <div style="flex:1; min-width:0;">
              <select data-action="col-change" data-index="${index}" style="width:100%; padding:6px; border-radius:6px; background:transparent; border:1px solid var(--border); color:var(--text);">
                ${columnOptions
                  .map(
                    (option) =>
                      `<option value="${option.val}" ${option.val === type ? "selected" : ""}>${option.label}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            ${moreButtonHTML}
            <button class="icon-btn del" data-action="remove-col" data-index="${index}" style="margin-left:4px;">Remove</button>
          </div>
          ${dateOptionsHTML}
        </div>
      `;
    })
    .join("");

  return `
    <div id="settingsView">
      <div style="margin-bottom:10px; color:var(--muted); font-size:12px;">Configure the columns for Excel/Sheets export. Use "(Blank)" to insert an empty column.</div>
      <div id="colsList">${rowsHTML}</div>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button class="icon-btn" data-action="add-col">Add Column</button>
        <button class="save-btn" data-action="save-settings">Save Settings</button>
      </div>
    </div>
  `;
}
