const SITE_LABELS = {
  indeed: "Indeed",
  linkedin: "LinkedIn",
  greenhouse: "Greenhouse",
  ashby: "Ashby",
  ziprecruiter: "ZipRecruiter",
};

/**
 *
 * @param {string} activeTab - the tab that should be active
 * @returns the HTML text of the tabs, with the correct activeTab.
 */
export function renderTabs(activeTab) {
  return `
    <div class="tabs">
      <div class="tab ${activeTab === "snap" ? "active" : ""}"
           data-action="switch-tab" data-tab="snap">
        Snap
      </div>
      <div class="tab ${activeTab === "settings" ? "active" : ""}"
           data-action="switch-tab" data-tab="settings">
        Settings
      </div>
    </div>
  `;
}

export function renderUnsupported() {
  return `
    ${renderTabs("snap")}
    <div class="unsupported">
      <div class="unsupported-icon">🔍</div>
      <h3>Not a supported job site</h3>
      <p>Navigate to a job listing on one of these sites to use Linked, Indeed!:</p>
      <div class="supported-sites">
        ${Object.entries(SITE_LABELS)
          .map(([, label]) => `<span class="site-chip">${label}</span>`)
          .join("")}
      </div>
    </div>
  `;
}

export function renderNotAJobPage() {
  return ` ${renderTabs("snap")}
    <div class="unsupported">
      <h3>Please open a job post directly</h3>
      <p>Happy Job Applying! From a listings page, Ctrl/Cmd-click the job or right-click and open it in a new tab.</p>
    </div>
  `;
}

export function renderUnknownError() {
  return `${renderTabs("snap")}
      <div class="errorunknown">
        <h3>Error please reload extension</h3>
        <div class="supported-sites">
          ${Object.entries(SITE_LABELS)
            .map(([, label]) => `<span class="site-chip">${label}</span>`)
            .join("")}
        </div>
      </div>`;
}
