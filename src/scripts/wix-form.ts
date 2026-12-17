// Draws every <WixForm> on the page.
//
// A Wix form is whatever its owner built in the Wix dashboard, so nothing here knows a field by
// name: the form's description is loaded from Wix, each field is drawn by its kind, and the
// state machine in src/wix/forms/form-store.ts does validation, uploads and sending.
//
// To change how forms LOOK, edit the `.wix-form`, `.field` and `.fld` styles in
// src/styles/global.css. To change a form's fields or thank-you message, edit it in Wix.
import { createFormStore, FORM_ERROR, type FormState, type FormStore } from "../wix/forms/form-store";
import type { FormFieldDto } from "../wix/forms/types";
import { phoneCountryOptions } from "../wix/phone-core";
import { el, type Child } from "./dom";

const INPUT_TYPES: Record<string, string> = {
  text: "text",
  email: "email",
  url: "url",
  password: "password",
  number: "number",
  date: "date",
  time: "time",
  datetime: "datetime-local",
};

let counter = 0;

/** Find every form placeholder on the page and bring it to life. Safe to call more than once. */
export function mountWixForms(root: ParentNode = document): void {
  for (const host of root.querySelectorAll<HTMLElement>("[data-wix-form]:not([data-mounted])")) {
    host.dataset.mounted = "true";
    mount(host);
  }
}

function mount(host: HTMLElement): void {
  const formId = host.dataset.wixForm ?? "";
  const submitLabel = host.dataset.submitLabel || "Send";
  const fallbackEmail = host.dataset.fallbackEmail ?? "";
  const uid = `wf${++counter}`;
  const store = createFormStore({ formId });
  let drawn = "";

  const draw = (state: FormState): void => {
    const signature = structureOf(state);
    if (signature !== drawn) {
      drawn = signature;
      const focused = (document.activeElement as HTMLInputElement | null)?.name;
      const hadFocus = host.contains(document.activeElement);
      host.replaceChildren(build(state, store, { uid, submitLabel, fallbackEmail }));
      if (hadFocus && focused) host.querySelector<HTMLElement>(`[name="${CSS.escape(focused)}"]`)?.focus();
    }
    patch(host, state, uid);
  };

  store.subscribe(draw);
  store.start();
  draw(store.getState());
}

/** Everything that changes WHICH controls are on screen. Typing does not change it. */
function structureOf(state: FormState): string {
  const { form } = state;
  if (!form) return state.errors[FORM_ERROR] ? "failed" : "loading";
  if (state.closed) return "closed";
  if (state.outcome) return `done:${state.outcome.submission.id}`;
  const step = form.steps[state.step];
  const fields = fieldsOfStep(state).map((f) =>
    [f.target, f.required, f.choices.map((c) => c.value).join(","), f.addressParts.map((p) => p.sub + (p.choices?.length ?? "")).join(",")].join("~"),
  );
  return `form:${step?.id ?? ""}:${fields.join("|")}`;
}

function fieldsOfStep(state: FormState): FormFieldDto[] {
  const form = state.form;
  if (!form) return [];
  const step = form.steps[state.step];
  if (!step || form.steps.length < 2) return form.fields;
  return form.fields.filter((f) => step.targets.includes(f.target));
}

interface Options {
  uid: string;
  submitLabel: string;
  fallbackEmail: string;
}

function build(state: FormState, store: FormStore, o: Options): Node {
  const { form } = state;

  if (!form) {
    if (!state.errors[FORM_ERROR]) return el("div", { class: "skeleton", role: "status", "aria-label": "Loading form" });
    return notice("danger", "This form couldn't load", emailLine("Please try again in a moment, or email ", o.fallbackEmail));
  }

  if (state.closed) {
    return notice("", "This form is closed", form.disabledMessage ? el("p", {}, form.disabledMessage) : emailLine("For questions, email ", o.fallbackEmail));
  }

  if (state.outcome) {
    const { outcome } = state;
    if (outcome.url && (outcome.action === "REDIRECT" || outcome.action === "CHECKOUT")) {
      if (outcome.newTab) window.open(outcome.url, "_blank", "noopener");
      else window.location.assign(outcome.url);
    }
    const lines = (outcome.message || "Thank you. We've received your submission.").split("\n").filter(Boolean);
    const box = notice("success", "Sent", ...lines.map((line) => el("p", {}, line)));
    box.setAttribute("role", "status");
    box.tabIndex = -1;
    queueMicrotask(() => box.focus());
    return box;
  }

  const multi = form.steps.length > 1;
  const last = state.step >= form.steps.length - 1;
  const formEl = el("form", { novalidate: "" }) as HTMLFormElement;

  if (multi) {
    const step = form.steps[state.step];
    formEl.append(el("p", { class: "eb eb--sm mu" }, `Step ${state.step + 1} of ${form.steps.length}${step?.name ? ` · ${step.name}` : ""}`));
  }

  for (const field of fieldsOfStep(state)) formEl.append(drawField(field, state, store, o.uid, form.requiredIndicator));

  const actions = el("div", { class: "row gap-2" });
  if (multi && state.step > 0) {
    const back = el("button", { type: "button", class: "btn btn2" }, form.previousText || "Back");
    back.addEventListener("click", () => store.previous());
    actions.append(back);
  }
  actions.append(el("button", { type: "submit", class: "btn", "data-submit": "" }, multi && !last ? form.nextText || "Next" : form.submitText || o.submitLabel));
  formEl.append(actions);
  formEl.append(el("p", { class: "field__error wix-form__errors", role: "alert", "data-form-error": "", hidden: "" }));

  formEl.addEventListener("submit", (event) => {
    if (multi && !last) store.next(event);
    else void store.submit(event);
  });
  return formEl;
}

function drawField(field: FormFieldDto, state: FormState, store: FormStore, uid: string, indicator: string): HTMLElement {
  const id = `${uid}-${field.target}`;
  const errId = `err-${id}`;
  const value = state.values[field.target];
  const mark = field.required ? (indicator === "TEXT" ? " (required)" : indicator === "NONE" ? "" : " *") : "";
  const labelText = field.label + mark;
  const describedBy = field.description ? `${errId} hint-${id}` : errId;
  const common = { id, name: field.target, "aria-describedby": describedBy, ...(field.required ? { "aria-required": "true" } : {}), ...(field.readOnly ? { disabled: "" } : {}) };
  const hint = field.description ? el("p", { class: "field__hint", id: `hint-${id}` }, field.description) : null;
  const error = el("p", { class: "field__error", id: errId, "data-error-for": field.target, hidden: "" });
  const check = (): void => void store.validate(field.target);

  const wrap = (control: Child, grouped = false): HTMLElement => {
    if (grouped) {
      return el("fieldset", { class: "field" }, el("legend", { class: field.showLabel ? "label" : "sr-only" }, labelText), control, hint, error);
    }
    return el("div", { class: "field" }, el("label", { class: field.showLabel ? "label" : "sr-only", for: id }, labelText), control, hint, error);
  };

  switch (field.control) {
    case "text":
    case "email":
    case "url":
    case "password":
    case "number":
    case "date":
    case "time":
    case "datetime": {
      const v = field.validation;
      const input = el("input", {
        ...common,
        class: "fld",
        type: INPUT_TYPES[field.control],
        placeholder: field.placeholder,
        maxlength: v.maxLength,
        min: field.control === "number" ? v.minimum : v.minDate,
        max: field.control === "number" ? v.maximum : v.maxDate,
        step: field.control === "number" ? v.multipleOf : undefined,
        autocomplete: field.control === "email" ? "email" : undefined,
      }) as HTMLInputElement;
      input.value = value == null ? "" : String(value);
      input.addEventListener("input", () => store.setValue(field.target, input.value));
      input.addEventListener("blur", () => {
        check();
        // The store tidies some values on blur (a bare domain gets https://) — show what it holds.
        const held = store.getState().values[field.target];
        if (typeof held === "string" && held !== input.value) input.value = held;
      });
      return wrap(input);
    }

    case "textarea": {
      const area = el("textarea", { ...common, class: "fld", rows: 5, placeholder: field.placeholder, maxlength: field.validation.maxLength }) as HTMLTextAreaElement;
      area.value = value == null ? "" : String(value);
      area.addEventListener("input", () => store.setValue(field.target, area.value));
      area.addEventListener("blur", check);
      return wrap(area);
    }

    case "phone": {
      const picker = el("select", { class: "fld", "aria-label": `${field.label}: country code`, ...(field.readOnly ? { disabled: "" } : {}) }) as HTMLSelectElement;
      for (const c of phoneCountryOptions(field.validation.allowedCountryCodes)) picker.append(el("option", { value: c.iso2 }, `${c.name} +${c.dial}`));
      picker.value = state.phoneCountries[field.target] ?? "US";
      picker.addEventListener("change", () => store.setPhoneCountry(field.target, picker.value));
      const input = el("input", { ...common, class: "fld", type: "tel", placeholder: field.placeholder, autocomplete: "tel-national" }) as HTMLInputElement;
      input.value = value == null ? "" : String(value);
      input.addEventListener("input", () => store.setValue(field.target, input.value));
      input.addEventListener("blur", check);
      return wrap(el("div", { class: "wix-form__phone" }, picker, input));
    }

    case "select": {
      const select = el("select", { ...common, class: "fld" }) as HTMLSelectElement;
      select.append(el("option", { value: "" }, field.placeholder || "Choose…"));
      for (const c of field.choices) select.append(el("option", { value: c.value }, c.label));
      select.value = value == null ? "" : String(value);
      select.addEventListener("change", () => {
        store.setValue(field.target, select.value);
        check();
      });
      return wrap(select);
    }

    case "radio":
    case "rating": {
      const choices = field.control === "rating" ? [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) })) : field.choices;
      const group = el("div", { class: field.control === "rating" ? "row gap-4" : "wix-form__choices" });
      choices.forEach((c, i) => {
        const input = el("input", { type: "radio", name: field.target, id: `${id}-${i}`, value: c.value, "aria-describedby": describedBy, ...(field.readOnly ? { disabled: "" } : {}) }) as HTMLInputElement;
        input.checked = String(value ?? "") === c.value;
        input.addEventListener("change", () => store.setValue(field.target, field.control === "rating" ? Number(c.value) : c.value));
        group.append(el("label", { class: "check", for: `${id}-${i}` }, input, el("span", {}, c.label)));
      });
      return wrap(group, true);
    }

    case "checkbox": {
      const input = el("input", { ...common, type: "checkbox" }) as HTMLInputElement;
      input.checked = value === true;
      input.addEventListener("change", () => store.setValue(field.target, input.checked));
      return el("div", { class: "field" }, el("label", { class: "check", for: id }, input, el("span", {}, labelText)), hint, error);
    }

    case "checkboxGroup":
    case "tags": {
      const chosen = new Set(Array.isArray(value) ? (value as string[]) : []);
      const group = el("div", { class: "wix-form__choices" });
      field.choices.forEach((c, i) => {
        const input = el("input", { type: "checkbox", name: field.target, id: `${id}-${i}`, value: c.value, "aria-describedby": describedBy, ...(field.readOnly ? { disabled: "" } : {}) }) as HTMLInputElement;
        input.checked = chosen.has(c.value);
        input.addEventListener("change", () => {
          if (input.checked) chosen.add(c.value);
          else chosen.delete(c.value);
          store.setValue(field.target, field.choices.map((x) => x.value).filter((x) => chosen.has(x)));
        });
        const picture = c.imageUrl ? el("img", { src: c.imageUrl, alt: "", width: 72, height: 72, loading: "lazy" }) : null;
        group.append(el("label", { class: "check", for: `${id}-${i}` }, input, picture, el("span", {}, c.label)));
      });
      return wrap(group, true);
    }

    case "address": {
      const current = (): Record<string, string> => ({ ...((store.getState().values[field.target] as Record<string, string>) ?? {}) });
      const group = el("div", { class: "stack gap-3" });
      for (const part of field.addressParts) {
        const key = `${field.target}/${part.sub}`;
        const partId = `${id}-${part.sub}`;
        const partErr = el("p", { class: "field__error", id: `err-${partId}`, "data-error-for": key, hidden: "" });
        const attrs = { id: partId, name: key, class: "fld", "aria-describedby": `err-${partId}`, ...(part.required ? { "aria-required": "true" } : {}) };
        let control: HTMLInputElement | HTMLSelectElement;
        if (part.choices?.length) {
          control = el("select", attrs) as HTMLSelectElement;
          control.append(el("option", { value: "" }, "Choose…"));
          for (const c of part.choices) control.append(el("option", { value: c.value }, c.label));
        } else {
          control = el("input", { ...attrs, type: "text" }) as HTMLInputElement;
        }
        control.value = current()[part.sub] ?? "";
        const write = (): void => store.setValue(field.target, { ...current(), [part.sub]: control.value });
        control.addEventListener(part.choices?.length ? "change" : "input", write);
        control.addEventListener("blur", () => void store.validate(key));
        group.append(el("div", { class: "field" }, el("label", { class: "label", for: partId }, part.label + (part.required ? " *" : "")), control, partErr));
      }
      return wrap(group, true);
    }

    case "file":
    case "signature": {
      const many = (field.validation.fileLimit ?? 1) > 1;
      const input = el("input", { ...common, type: "file", accept: field.validation.accept || undefined, ...(many ? { multiple: "" } : {}) }) as HTMLInputElement;
      input.addEventListener("change", () => store.setValue(field.target, Array.from(input.files ?? [])));
      const extra = field.explanationText || field.buttonText;
      return wrap(el("div", { class: "stack gap-1" }, input, extra ? el("span", { class: "small mu" }, extra) : null));
    }

    default:
      // Payment and appointment questions need their own Wix flows; say so rather than draw a
      // box that would send the wrong thing.
      return el("div", { class: "field" }, el("p", { class: "label" }, field.label), el("p", { class: "small mu" }, "This question can't be answered on this page yet. Please email us instead."));
  }
}

/** The parts that change while typing: messages and the busy state. No control is redrawn. */
function patch(host: HTMLElement, state: FormState, uid: string): void {
  for (const slot of host.querySelectorAll<HTMLElement>("[data-error-for]")) {
    const key = slot.dataset.errorFor ?? "";
    const message = state.errors[key] ?? "";
    slot.textContent = message;
    slot.hidden = !message;
    const control = host.querySelector<HTMLElement>(`[name="${CSS.escape(key)}"]`);
    if (message) control?.setAttribute("aria-invalid", "true");
    else control?.removeAttribute("aria-invalid");
  }
  const formError = host.querySelector<HTMLElement>("[data-form-error]");
  if (formError) {
    const message = state.form ? (state.errors[FORM_ERROR] ?? "") : "";
    formError.textContent = message;
    formError.hidden = !message;
  }
  const submit = host.querySelector<HTMLButtonElement>("[data-submit]");
  if (submit) {
    submit.disabled = state.loading;
    if (state.loading) submit.setAttribute("aria-busy", "true");
    else submit.removeAttribute("aria-busy");
  }
  void uid;
}

function notice(kind: string, title: string, ...body: Child[]): HTMLElement {
  return el("div", { class: `notice${kind ? ` notice--${kind}` : ""}` }, el("p", { class: "notice__title" }, title), ...body);
}

function emailLine(before: string, email: string): HTMLElement {
  if (!email) return el("p", {}, before.replace(/, or email $| email $/, "."));
  return el("p", {}, before, el("a", { href: `mailto:${email}` }, email), ".");
}
