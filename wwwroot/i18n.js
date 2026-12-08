import { messages } from "./messages.js";

const storageKey = "mpc-language";
const languages = ["en", "zh-TW"];
const fields = { copy: "textContent", copyLabel: "aria-label", copyTitle: "title" };
const bindings = new WeakMap();
const listeners = new Set();
let language = "zh-TW";

export function getLanguage() {
  return language;
}

export function t(message, values = {}) {
  const pair = typeof message === "string" ? messages[message] : message;
  return pair[language === "en" ? 1 : 0].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}

function renderCopy(element, field) {
  const { message = element.dataset[field], values } = bindings.get(element)?.[field] ?? {};
  const text = t(message, typeof values === "function" ? values() : values);
  const property = fields[field];
  if (property === "textContent") {
    if (element.textContent !== text) element.textContent = text;
  } else if (element.getAttribute(property) !== text) {
    element.setAttribute(property, text);
  }
}

export function setCopy(element, message, values, field = "copy") {
  const bound = bindings.get(element) ?? {};
  bound[field] = { message, values };
  bindings.set(element, bound);
  if (element.dataset[field] === undefined) element.dataset[field] = "";
  renderCopy(element, field);
}

export function refreshCopy(root = document) {
  for (const element of root.querySelectorAll("[data-copy], [data-copy-label], [data-copy-title]")) {
    for (const field of Object.keys(fields)) {
      if (element.dataset[field] !== undefined) renderCopy(element, field);
    }
  }
}

export function onLanguageChange(callback) {
  listeners.add(callback);
}

function applyLanguage() {
  document.documentElement.lang = language;
  for (const button of document.querySelectorAll("[data-language]")) {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  }
  refreshCopy();
  listeners.forEach((callback) => callback());
}

export function initLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (languages.includes(saved)) language = saved;
  } catch {
    // 儲存不可用時，當前頁仍可切換。
  }
  for (const group of document.querySelectorAll("[data-language-switch]")) {
    group.setAttribute("role", "group");
    group.dataset.copyLabel = "language";
    for (const code of languages) {
      const button = document.createElement("button");
      button.type = "button";
      button.lang = code;
      button.dataset.language = code;
      const label = document.createElement("span");
      label.textContent = code === "en" ? "EN" : "繁";
      button.append(label);
      button.setAttribute("aria-label", code === "en" ? "English" : "繁體中文");
      button.addEventListener("click", () => {
        if (language === code) return;
        language = code;
        try {
          localStorage.setItem(storageKey, language);
        } catch {
          // 儲存不可用時，當前頁仍保留選擇。
        }
        applyLanguage();
      });
      group.append(button);
    }
  }
  applyLanguage();
  window.addEventListener("storage", (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    const next = languages.includes(event.newValue) ? event.newValue : "zh-TW";
    if (next === language) return;
    language = next;
    applyLanguage();
  });
}
