(() => {
  "use strict";

  const { t } = window.UniPathI18n;
  const currencies = { ...window.UniPathWorld?.money, US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", HK: "HKD", SG: "SGD" };
  const amountLabels = {
    tuition: "Tuition and required fees",
    living: "Housing, food and other costs",
    grants: "Grants and scholarships",
    budget: "My annual budget",
  };
  const limit = 999999999;

  function readAmount(value) {
    if (typeof value === "string" && !/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) return null;
    if (typeof value !== "number" && typeof value !== "string") return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= limit ? Math.round(number * 100) / 100 : null;
  }

  function normalize(value, validDate) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const plan = {
      program: typeof value.program === "string" ? value.program.trim().slice(0, 160) : "",
      due: validDate(value.due) ? value.due : "",
      note: typeof value.note === "string" ? value.note.trim().slice(0, 600) : "",
    };
    for (const key of Object.keys(amountLabels)) plan[key] = readAmount(value[key]);
    return Object.values(plan).some(field => field !== null && field !== "") ? plan : null;
  }

  function estimates(plan) {
    if (plan?.tuition == null || plan.living == null) return null;
    const cents = amount => Math.round(amount * 100);
    const total = Math.max(0, cents(plan.tuition) + cents(plan.living) - cents(plan.grants ?? 0));
    const balance = plan.budget == null ? null : (cents(plan.budget) - total) / 100;
    return { total: total / 100, balance };
  }

  function describeCost(school, plan) {
    const estimate = estimates(plan);
    if (!estimate) return "";
    const format = amount => currencies[school.country] + " " + window.UniPathI18n.number(amount);
    const amount = format(estimate.total);
    const cost = t("Net cost per year · {amount}", { amount });
    if (estimate.balance == null) return cost;
    if (estimate.balance === 0) return cost + " · " + t("At budget");
    const status = estimate.balance < 0 ? "{amount} over budget" : "{amount} under budget";
    return cost + " · " + t(status, { amount: format(Math.abs(estimate.balance)) });
  }

  function fields(school, plan, escape) {
    const currency = currencies[school.country];
    const inputFields = Object.entries(amountLabels).map(([key, label]) =>
      `<label class="field"><span>${escape(t(label))}</span>
        <input name="${key}" type="number" min="0" max="${limit}" step="0.01" inputmode="decimal"
          value="${plan?.[key] ?? ""}" placeholder="${key === "grants" ? "0" : currency}">
      </label>`
    ).join("");
    return `<div class="form-grid plan-fields">
        <label class="field"><span>${escape(t("Target program"))}</span>
          <input name="program" maxlength="160" value="${escape(plan?.program)}">
        </label>
        <label class="field"><span>${escape(t("My submission deadline"))}</span>
          <input name="due" type="date" min="0001-01-01" max="9999-12-31" value="${plan?.due || ""}">
        </label>
      </div>
      <fieldset class="cost-fields">
        <legend>${escape(t("Annual costs in {currency}", { currency }))}</legend>
        <p class="note">${escape(t("Use one academic year. Include books, travel and insurance. Only subtract grants and scholarships you expect to receive."))}</p>
        <div class="form-grid">${inputFields}</div>
        <output id="cost-estimate" class="cost-estimate" aria-live="polite">${escape(describeCost(school, plan) || t("Enter tuition and living costs to estimate your annual cost."))}</output>
      </fieldset>
      <label class="field"><span>${escape(t("Questions and notes"))}</span>
        <textarea name="note" maxlength="600" rows="3" placeholder="${escape(t("What do you still need to confirm?"))}">${escape(plan?.note)}</textarea>
      </label>`;
  }

  window.UniPathSchoolPlans = { normalize, estimates, describeCost, fields, currency: school => currencies[school.country] };
})();
