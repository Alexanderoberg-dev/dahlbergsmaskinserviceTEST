// Sanering av HTML från Pages CMS (rich-text, format: html) med DOMPurify.
// Körs vid bygget, så att bara säker HTML hamnar på den publicerade sidan.
import { JSDOM } from "jsdom";
import createDOMPurify from "dompurify";
import { bildMatt } from "./bilder.js";

const { window } = new JSDOM("");
const DOMPurify = createDOMPurify(window);

// Tillåtna länkmål: http(s), mailto, tel, interna sökvägar och ankare.
const TILLATEN_URL = /^(?:https?:|mailto:|tel:|\/(?!\/)|#)/i;

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    const href = node.getAttribute("href");
    if (href && !TILLATEN_URL.test(href.trim())) node.removeAttribute("href");
    if (node.getAttribute("target") === "_blank") node.setAttribute("rel", "noopener noreferrer");
    else node.removeAttribute("target");
  }
  if (node.tagName === "IMG") {
    const src = (node.getAttribute("src") || "").trim();
    if (!/^(?:https:|\/(?!\/))/i.test(src)) {
      node.remove();
      return;
    }
    if (!node.hasAttribute("alt")) node.setAttribute("alt", "");
    node.setAttribute("loading", "lazy");
    node.setAttribute("decoding", "async");
    const dim = bildMatt(src);
    if (dim) {
      node.setAttribute("width", String(dim.width));
      node.setAttribute("height", String(dim.height));
    }
  }
});

const CONFIG = {
  USE_PROFILES: { html: true },
  ADD_ATTR: ["target"],
  // Rubriknivå 1 är reserverad för sidans titel (en h1 per sida).
  FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe", "object", "embed"],
  FORBID_ATTR: ["style"],
};

/** Sanerar HTML och gör om eventuella <h1> till <h2>. */
export function saneraHtml(html) {
  const ren = DOMPurify.sanitize(String(html ?? ""), CONFIG);
  return ren.replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2");
}

/** Gör om HTML till ren text (för ingresser och meta description). */
export function tillText(html) {
  const div = window.document.createElement("div");
  // Mellanslag efter blockelement, så att "<li>a</li><li>b</li>" blir "a b" och inte "ab"
  const html2 = String(html ?? "").replace(/<\/(p|li|h[1-6]|div|blockquote|tr|td|th)>|<br\s*\/?>/gi, "$& ");
  div.innerHTML = DOMPurify.sanitize(html2);
  return (div.textContent || "").replace(/\s+/g, " ").trim();
}
