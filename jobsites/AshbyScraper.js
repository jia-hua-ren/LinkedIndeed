// Ashby-specific extraction helpers for the content script.

class AshbyScraper extends JobScraper {
  constructor(document, url) {
    super(document, url);
    this.leftPane = this.document.querySelector(
      ".ashby-job-posting-left-pane",
    );
  }

  cleanURL() {
    const match = this.url.pathname.match(
      /^\/([A-Za-z0-9-]+)\/([A-Za-z0-9-]+)(?:\/.*)?$/,
    );
    return match ? `${this.url.origin}/${match[1]}/${match[2]}` : "";
  }

  getTitle() {
    return (
      this.document
        .querySelector("h1.ashby-job-posting-heading")
        ?.innerText.trim() || ""
    );
  }

  getCompany() {
    return this.extractCompanyFromURL() || "";
  }

  getSalary() {
    if (!this.leftPane) return "";

    for (const heading of this.leftPane.querySelectorAll("h2")) {
      if (heading.innerText.trim().toLowerCase() === "compensation") {
        return heading.parentElement?.querySelector("ul")?.innerText.trim() || "";
      }
    }
    return "";
  }

  getLocation() {
    if (!this.leftPane) return "";

    for (const heading of this.leftPane.querySelectorAll("h2")) {
      if (heading.innerText.trim().toLowerCase() === "location") {
        return heading.parentElement?.querySelector("p")?.innerText.trim() || "";
      }
    }
    return "";
  }

  extractCompanyFromURL() {
    const match = this.url.pathname.match(
      /^\/([A-Za-z0-9-]+)\/([A-Za-z0-9-]+)\/?$/,
    );
    if (!match) return "";

    return decodeURIComponent(match[1]).replace(/-/g, " ");
  }
}
