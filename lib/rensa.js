// Rensar data från Pages CMS: tar bort mellanslag före och efter text,
// så att t.ex. "info@example.se " inte ger en trasig mejllänk.
export function rensa(varde) {
  if (typeof varde === "string") return varde.trim();
  if (Array.isArray(varde)) return varde.map(rensa);
  if (varde && typeof varde === "object") {
    return Object.fromEntries(Object.entries(varde).map(([k, v]) => [k, rensa(v)]));
  }
  return varde;
}

// Slår ihop radbrytningar och dubbla mellanslag till ett mellanslag (för title och meta description).
export function enRad(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}
