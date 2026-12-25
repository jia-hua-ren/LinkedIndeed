// LinkedIn-specific extraction helpers for the content script.

/**
 * LinkedIn is a mystery when it comes to class names. They are not human-readable.
 * I basically looked at many LinkedIn job pages and found common patterns like
 * what divs contain what.
 */

class LinkedInScraper extends JobScraper {
  constructor(document, url) {
    super(document, url);
    this.titleAndCompany = null;
  }

  cleanURL() {
    const match = this.url.pathname.match(/\/jobs\/view\/(\d+)/);
    if (match) return `https://www.linkedin.com/jobs/view/${match[1]}/`;

    const jobId = this.url.searchParams.get("currentJobId");
    if (jobId) return `https://www.linkedin.com/jobs/view/${jobId}/`;

    return "";
  }

  getTitle() {
    return this.extractTitleAndCompanyFromTitleTag().title || "";
  }

  getCompany() {
    return (
      this.extractTitleAndCompanyFromTitleTag().company ||
      this.extractCompanyFromJobPage() ||
      ""
    );
  }

  /**
   * The salary of the job is not always present, but if it is present, it is in a <a> element that has
   * an href that directs to the current, same URL to the current job post (weird). So this finds all <a>'s
   * that match the criteria and looks for one whose innerText contains a number.
   *
   * also checks for aria-disabled="false" because there are other a tags with
   * the same href property but they are company photos, just a waste of time to process through when they definitely
   * don't contain the salary.
   */
  getSalary() {
    const currentRawUrl = this.url.href;
    for (const link of this.document.querySelectorAll(
      'a[aria-disabled="false"][href]',
    )) {
      const href = link.getAttribute("href");
      if (
        (href === currentRawUrl || href === this.url.pathname) &&
        /\d/.test(link.innerText?.trim() || "")
      ) {
        return link.innerText.trim();
      }
    }
    return "";
  }

  /** after doing light testing, the p that matches the description is the 5th one,
   * so I am cutting the result array so it doesn't get too big. If there is a bug
   * this can be removed so it can search all.
   */
  getLocation() {
    let checked = 0;
    for (const paragraph of this.document.querySelectorAll("p")) {
      if (checked++ >= 10) break;

      if (
        paragraph.children.length > 0 &&
        [...paragraph.children].every((child) => child.tagName === "SPAN")
      ) {
        return paragraph.querySelector("span")?.innerText.trim() || "";
      }
    }
    return "";
  }

  /** The specific job site's title will always be a form of Job Title | Company Name | LinkedIn.
   * Therefore, we can extract both from the webpage title tag.
   */

  extractTitleAndCompanyFromTitleTag() {
    if (this.titleAndCompany) return this.titleAndCompany;

    const parts = (this.document.title || "")
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length < 3) {
      this.titleAndCompany = { title: "", company: "" };
      return this.titleAndCompany;
    }

    const lastPart = parts[parts.length - 1];
    if (lastPart !== "LinkedIn") {
      this.titleAndCompany = { title: "", company: "" };
      return this.titleAndCompany;
    }

    this.titleAndCompany = {
      title: parts[0] || "",
      company: parts[1] || "",
    };
    return this.titleAndCompany;
  }

  /** Fallback in case webpage <title> is not present or doesn't match the format,
   * which will almost never happen. But good to remember that the company name is also available
   * in an aria-label attribute. */
  extractCompanyFromJobPage() {
    const companyEl = this.document.querySelector(
      'div[aria-label^="Company, "]',
    );
    if (!companyEl) return "";

    const label = companyEl.getAttribute("aria-label") || "";
    const name = label
      .replace(/^Company,\s*/, "")
      .trim()
      .replace(/\.$/, "");

    return name || "";
  }
}
