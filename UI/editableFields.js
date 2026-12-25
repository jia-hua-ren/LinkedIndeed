import { escHTML } from "../utils/utils.js";

export function editableTextField(
  editingField,
  field,
  value,
  placeholder,
  className,
) {
  if (editingField === field) {
    return `
      <div class="editable-field text-editing ${className}">
        <input class="field-input" data-edit-field="${field}" value="${escHTML(value || "")}" placeholder="${escHTML(placeholder)}" />
        ${saveFieldButton(field)}
      </div>
    `;
  }

  return `
    <div class="editable-field ${className}">
      <span class="editable-value">${escHTML(value || placeholder)}</span>
      ${editFieldButton(field)}
    </div>
  `;
}

export function editableMetaField(
  editingField,
  field,
  value,
  placeholder,
  iconHTML,
) {
  if (editingField === field) {
    return `
      <div class="meta-item editable-field meta-editing">
        ${iconHTML}
        <input class="field-input" data-edit-field="${field}" value="${escHTML(value || "")}" placeholder="${escHTML(placeholder)}" />
        ${saveFieldButton(field)}
      </div>
    `;
  }

  return `
    <div class="meta-item editable-field">
      ${iconHTML}
      <span class="editable-value">${escHTML(value || placeholder)}</span>
      ${editFieldButton(field)}
    </div>
  `;
}

export function editFieldButton(field) {
  return `
    <button class="field-edit-btn" type="button" data-action="edit-field" data-field="${field}" aria-label="Edit ${escHTML(field)}">
      Edit
    </button>
  `;
}

export function saveFieldButton(field) {
  return `
    <button class="field-save-btn" type="button" data-action="save-field" data-field="${field}" aria-label="Save ${escHTML(field)}" title="Done">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
    </button>
  `;
}
