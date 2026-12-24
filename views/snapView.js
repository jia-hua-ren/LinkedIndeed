import {
  editableMetaField,
  editableTextField,
} from "../UI/editableFields.js";

export function renderSnapView({ jobInfo, editingField, siteLabels, escHTML }) {
  const { site, title, company, location, salary, cleanUrl } = jobInfo;
  const label = siteLabels[site] || site;

  const locationHTML = editableMetaField(
    editingField,
    "location",
    location,
    "Location",
    `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>`,
  );

  const salaryHTML = editableMetaField(
    editingField,
    "salary",
    salary,
    "Salary",
    `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>`,
  );

  return `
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
}
