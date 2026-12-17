// Draws the "Tickets" / "RSVP" box on an event page.
//
// The page itself is built ahead of time, but whether an event is open, sold out or over
// changes by the minute. So this script asks Wix for the event again in the visitor's browser
// and draws the right thing: a ticket picker, the organiser's RSVP form, a link to an outside
// ticket seller, or an honest "closed" message.
//
// All the rules (what Wix needs to reserve tickets or record an RSVP) live in src/wix/events/.
// This file only decides what the box looks like. Styles: `.reg…` in src/styles/global.css.
import { fetchEventBySlug } from "../wix/events/events";
import { createRegistrationStore, type RegistrationState, type RegistrationStore } from "../wix/events/registration-store";
import type { EventDetail, RsvpFormControl, RsvpFormInput, TicketTier } from "../wix/events/types";
import { el, type Child } from "./dom";

export function mountEventRegistration(): void {
  for (const host of document.querySelectorAll<HTMLElement>("[data-event-registration]:not([data-mounted])")) {
    host.dataset.mounted = "true";
    void mount(host);
  }
}

async function mount(host: HTMLElement): Promise<void> {
  const slug = host.dataset.eventRegistration ?? "";
  let event: EventDetail | null = null;
  try {
    event = await fetchEventBySlug(slug);
  } catch {
    host.replaceChildren(message("We couldn't check registration just now", "Please refresh the page to try again.", "warning"));
    return;
  }
  if (!event) {
    host.replaceChildren(message("This event is no longer listed", "It may have been removed or rescheduled. See the calendar for what's on."));
    return;
  }
  const closed = closedMessage(event);
  if (closed) {
    host.replaceChildren(closed);
    return;
  }
  if (event.registrationType === "EXTERNAL") {
    host.replaceChildren(
      el("div", { class: "reg" }, el("p", { class: "small mu" }, "Registration for this event is handled on another site."), el("a", { class: "btn btn--block", href: event.externalUrl, target: "_blank", rel: "noopener" }, "Register on the event site")),
    );
    return;
  }
  if (event.registrationType === "TICKETING" && event.seating) {
    // Seat-map events are sold on Wix's own page for now.
    host.replaceChildren(
      el("div", { class: "reg" }, el("p", { class: "small mu" }, "This event has assigned seating. Choose your seats on our ticketing page."), el("a", { class: "btn btn--block", href: event.eventPageUrl, target: "_blank", rel: "noopener" }, "Choose seats")),
    );
    return;
  }

  const store = createRegistrationStore(event);
  if (event.registrationType === "TICKETING") mountTickets(host, store);
  else mountRsvp(host, event, store);
  store.start();
}

/** A message when nobody can register right now; null when registration is open. */
function closedMessage(event: EventDetail): HTMLElement | null {
  if (event.status === "CANCELED") return message("This event was cancelled", "See the calendar for what's on.");
  if (event.status === "ENDED") return message("This event has ended", "See the calendar for what's coming up.");
  if (event.registrationType === "NONE") return message("No registration needed", "Just come along.");
  if (event.registrationOpensAtLabel && !event.registrationOpen) return message("Registration isn't open yet", `It opens ${event.registrationOpensAtLabel}.`);
  if (event.registrationPaused) return message("Registration is paused", "Please check back soon.");
  if (event.registrationClosed || !event.registrationOpen) return message("Registration is closed", event.soldOut ? "This event is full." : "See the calendar for other events.");
  return null;
}

// ---------- Tickets ----------

function mountTickets(host: HTMLElement, store: RegistrationStore): void {
  let builtFor: TicketTier[] | null | undefined;

  const draw = (state: RegistrationState): void => {
    if (state.tiers !== builtFor) {
      builtFor = state.tiers;
      host.replaceChildren(buildTickets(state, store));
    }
    patchTickets(host, state);
  };
  store.subscribe(draw);
  draw(store.getState());
}

function buildTickets(state: RegistrationState, store: RegistrationStore): Node {
  const { tiers } = state;
  if (tiers === null) return el("div", { class: "skeleton", role: "status", "aria-label": "Loading tickets", style: "min-height: 120px" });
  if (tiers.length === 0) {
    return state.error ? message("We couldn't load tickets just now", "Please refresh the page to try again.", "warning") : message("No tickets on sale", "Tickets for this event aren't available right now.");
  }

  const list = el("div", {});
  for (const tier of tiers) {
    if (tier.options.length) {
      for (const option of tier.options) list.append(tierRow(tier, store, `${tier.name}: ${option.name}`, option.price, [...option.notes], option.id));
    } else {
      list.append(tierRow(tier, store, tier.name, tier.price, tier.notes));
    }
  }

  const button = el("button", { type: "button", class: "btn btn--block", "data-checkout": "" }, "Continue to checkout");
  button.addEventListener("click", () => void store.checkout().catch(() => undefined));

  return el(
    "div",
    { class: "reg" },
    list,
    el("dl", { class: "reg__totals", "data-totals": "", hidden: "" }),
    el("p", { class: "field__error", role: "alert", "data-reg-error": "", hidden: "" }),
    button,
    el("p", { class: "small mu" }, "You'll pay on our secure checkout page and get your tickets by email."),
  );
}

function tierRow(tier: TicketTier, store: RegistrationStore, name: string, price: string, notes: string[], optionId?: string): HTMLElement {
  const key = optionId ? `${tier.id}:${optionId}` : tier.id;
  const status = tier.soldOut ? "Sold out" : tier.saleStatus === "SALE_SCHEDULED" ? tier.saleStartsLabel || "Not on sale yet" : tier.saleStatus === "SALE_ENDED" ? "Sale ended" : "";
  const details = [tier.pricingType === "GUEST" ? "Pay what you want" : price, ...notes].filter(Boolean).join(" · ");
  const info = el(
    "div",
    { class: "stack gap-1" },
    el("strong", {}, name),
    el("span", { class: "small mu" }, details),
    !optionId && tier.description ? el("span", { class: "small mu" }, tier.description) : null,
    tier.saleEndsLabel && tier.available ? el("span", { class: "small mu" }, tier.saleEndsLabel) : null,
  );

  let control: HTMLElement;
  if (!tier.available) {
    control = el("span", { class: "tag tag--grey" }, status || "Unavailable");
  } else {
    const minus = el("button", { type: "button", "aria-label": `One fewer: ${name}`, "data-minus": key }, "−");
    const plus = el("button", { type: "button", "aria-label": `One more: ${name}`, "data-plus": key }, "+");
    const out = el("output", { "data-qty": key, "aria-label": `${name} quantity` }, "0");
    const current = (): number => store.getState().quantities[key] ?? 0;
    minus.addEventListener("click", () => store.setQuantity(tier.id, current() - 1, optionId));
    plus.addEventListener("click", () => store.setQuantity(tier.id, current() + 1, optionId));
    control = el("div", { class: "reg__stepper" }, minus, out, plus);
  }

  const row = el("div", { class: "reg__tier" }, info, control);
  if (tier.pricingType === "GUEST" && tier.available) {
    const id = `guest-price-${tier.id}`;
    const input = el("input", { id, class: "fld", type: "text", inputmode: "decimal", placeholder: tier.minPrice ? `${tier.minPrice} or more` : "Amount" }) as HTMLInputElement;
    input.addEventListener("input", () => store.setGuestPrice(tier.id, input.value));
    row.append(el("div", { class: "field", style: "grid-column: 1 / -1" }, el("label", { class: "label", for: id }, `Your amount (${tier.currency})`), input));
  }
  return row;
}

function patchTickets(host: HTMLElement, state: RegistrationState): void {
  for (const out of host.querySelectorAll<HTMLOutputElement>("[data-qty]")) out.textContent = String(state.quantities[out.dataset.qty ?? ""] ?? 0);
  for (const minus of host.querySelectorAll<HTMLButtonElement>("[data-minus]")) minus.disabled = (state.quantities[minus.dataset.minus ?? ""] ?? 0) <= 0;
  for (const plus of host.querySelectorAll<HTMLButtonElement>("[data-plus]")) plus.disabled = state.ticketCount >= state.ticketLimitPerOrder;

  const totals = host.querySelector<HTMLElement>("[data-totals]");
  if (totals) {
    totals.hidden = !state.totals;
    if (state.totals) {
      const line = (label: string, value: string, strong = false): Child[] => (value ? [el("dt", { class: strong ? "reg__total" : "" }, label), el("dd", { class: strong ? "reg__total" : "" }, value)] : []);
      totals.replaceChildren(...(line("Subtotal", state.totals.subtotal) as Node[]), ...(line("Tax", state.totals.tax) as Node[]), ...(line("Service fee", state.totals.fee) as Node[]), ...(line("Total", state.totals.total, true) as Node[]));
    }
  }
  showError(host, state.error);
  const button = host.querySelector<HTMLButtonElement>("[data-checkout]");
  if (button) {
    button.disabled = !state.canCheckout || state.submitting;
    button.textContent = state.submitting ? "Opening checkout…" : state.totals?.total ? `Continue to checkout · ${state.totals.total}` : "Continue to checkout";
  }
}

// ---------- RSVP ----------

function mountRsvp(host: HTMLElement, event: EventDetail, store: RegistrationStore): void {
  const form = el("form", { novalidate: "" }) as HTMLFormElement;
  const state = store.getState();

  for (const control of state.rsvpForm.controls) {
    if (control.type === "GUEST_CONTROL") continue;
    for (const input of control.inputs) form.append(rsvpField(control, input, store));
  }

  const guest = state.rsvpForm.guestControl;
  const guestNames = el("div", { class: "stack gap-3", "data-guest-names": "" });
  if (guest && guest.maxGuests > 0) {
    const select = el("select", { id: "rsvp-guests", class: "fld" }) as HTMLSelectElement;
    for (let n = 0; n <= guest.maxGuests; n += 1) select.append(el("option", { value: n }, String(n)));
    select.addEventListener("change", () => {
      store.setGuestCount(Number(select.value));
      const count = store.getState().guestCount;
      guestNames.replaceChildren();
      for (let i = 0; i < count; i += 1) {
        const id = `rsvp-guest-${i}`;
        const name = el("input", { id, class: "fld", type: "text", autocomplete: "off" }) as HTMLInputElement;
        name.addEventListener("input", () => store.setGuestName(i, name.value));
        guestNames.append(el("div", { class: "field" }, el("label", { class: "label", for: id }, `${guest.namesLabel || "Guest name"} ${i + 1}`), name));
      }
    });
    form.append(el("div", { class: "field" }, el("label", { class: "label", for: "rsvp-guests" }, guest.label || "Additional guests"), select), guestNames);
  }

  form.append(el("p", { class: "field__error", role: "alert", "data-reg-error": "", hidden: "" }));
  const yes = el("button", { type: "submit", class: "btn btn--block", "data-rsvp": "" }, event.waitlistOnly ? "Join the waitlist" : "RSVP");
  form.append(yes);
  if (event.rsvpResponseType === "YES_AND_NO") {
    const no = el("button", { type: "button", class: "btn btn2 btn--block", "data-rsvp-no": "" }, "I can't make it");
    no.addEventListener("click", () => void store.rsvp(false).catch(() => undefined));
    form.append(no);
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!store.getState().canRsvp) {
      showError(host, "Please fill in every field marked with *.");
      return;
    }
    void store.rsvp(true).catch(() => undefined);
  });

  host.replaceChildren(el("div", { class: "reg" }, event.waitlistOnly ? el("p", { class: "small mu" }, "This event is full. You can join the waitlist.") : null, form));

  store.subscribe((next) => {
    if (next.confirmed?.kind === "rsvpConfirmed") {
      const { status } = next.confirmed;
      const box =
        status === "WAITLIST"
          ? message("You're on the waitlist", "We'll email you if a spot opens up.", "success")
          : status === "NO"
            ? message("Thanks for letting us know", "We've recorded that you can't make it.", "success")
            : message("You're in", `We've saved your spot for ${event.title}. Check your email for the details.`, "success");
      box.tabIndex = -1;
      host.replaceChildren(box);
      box.focus();
      return;
    }
    showError(host, next.error);
    for (const button of host.querySelectorAll<HTMLButtonElement>("[data-rsvp], [data-rsvp-no]")) button.disabled = next.submitting;
  });
}

function rsvpField(control: RsvpFormControl, input: RsvpFormInput, store: RegistrationStore): HTMLElement {
  const id = `rsvp-${input.name}`;
  const label = input.label + (input.mandatory ? " *" : "");
  const required = input.mandatory ? { "aria-required": "true" } : {};

  if (control.type === "CHECKBOX" || input.type === "TEXT_ARRAY") {
    const chosen = new Set<string>();
    const group = el("div", { class: "wix-form__choices" });
    input.options.forEach((option, i) => {
      const box = el("input", { type: "checkbox", id: `${id}-${i}`, name: input.name, value: option }) as HTMLInputElement;
      box.addEventListener("change", () => {
        if (box.checked) chosen.add(option);
        else chosen.delete(option);
        store.setRsvpValue(input.name, input.options.filter((o) => chosen.has(o)));
      });
      group.append(el("label", { class: "check", for: `${id}-${i}` }, box, el("span", {}, option)));
    });
    return el("fieldset", { class: "field" }, el("legend", { class: "label" }, label), group);
  }

  if (control.type === "RADIO") {
    const group = el("div", { class: "wix-form__choices" });
    input.options.forEach((option, i) => {
      const radio = el("input", { type: "radio", id: `${id}-${i}`, name: input.name, value: option }) as HTMLInputElement;
      radio.addEventListener("change", () => store.setRsvpValue(input.name, option));
      group.append(el("label", { class: "check", for: `${id}-${i}` }, radio, el("span", {}, option)));
    });
    return el("fieldset", { class: "field" }, el("legend", { class: "label" }, label), group);
  }

  let field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  if (control.type === "DROPDOWN") {
    field = el("select", { id, name: input.name, class: "fld", ...required }) as HTMLSelectElement;
    field.append(el("option", { value: "" }, "Choose…"));
    for (const option of input.options) field.append(el("option", { value: option }, option));
  } else if (control.type === "TEXTAREA") {
    field = el("textarea", { id, name: input.name, class: "fld", rows: 4, maxlength: input.maxLength || undefined, ...required }) as HTMLTextAreaElement;
  } else {
    const isEmail = /mail/i.test(input.name);
    const type = control.type === "DATE" ? "date" : input.type === "NUMBER" ? "number" : isEmail ? "email" : "text";
    const autocomplete = isEmail ? "email" : input.name === "firstName" ? "given-name" : input.name === "lastName" ? "family-name" : undefined;
    field = el("input", { id, name: input.name, class: "fld", type, autocomplete, maxlength: input.maxLength || undefined, ...required }) as HTMLInputElement;
  }
  const write = (): void => store.setRsvpValue(input.name, field.value);
  field.addEventListener("input", write);
  field.addEventListener("change", write);
  return el("div", { class: "field" }, el("label", { class: "label", for: id }, label), field);
}

// ---------- Shared ----------

function showError(host: HTMLElement, text: string | null): void {
  const slot = host.querySelector<HTMLElement>("[data-reg-error]");
  if (!slot) return;
  slot.textContent = text ?? "";
  slot.hidden = !text;
}

function message(title: string, body: string, kind = ""): HTMLElement {
  return el("div", { class: `notice${kind ? ` notice--${kind}` : ""}`, role: "status" }, el("p", { class: "notice__title" }, title), el("p", {}, body));
}
