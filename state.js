// Shared popup state. Keep mutable UI state in one place.
export const DEFAULT_COLUMNS = ["company", "blank", "title", "salary", "cleanUrl"];

export const state = {
  jobInfo: null,
  excelColumns: [],
  excelColumnsSet: false,
  pageMode: "unknown",
  editingField: null,
  currentTab: null,
  dateFormats: {},

  columnOptions: [
    { val: "company", label: "Company" },
    { val: "title", label: "Role / Title" },
    { val: "location", label: "Location" },
    { val: "salary", label: "Salary" },
    { val: "date", label: "Date" },
    { val: "cleanUrl", label: "Clean URL" },
    { val: "blank", label: "(Blank)" },
  ],

  dateFormatOptions: [
    { val: "MM/DD/YYYY", label: "mm/dd/yyyy" },
    { val: "DD/MM/YYYY", label: "dd/mm/yyyy" },
    { val: "YYYY-MM-DD", label: "yyyy-mm-dd" },
  ],
};
