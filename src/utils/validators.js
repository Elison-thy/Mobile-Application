export const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const isValidPhone = (p) => /^07\d{8}$/.test(p);
export const minLength = (s, n) => typeof s === "string" && s.length >= n;
export const isRequired = (v) => {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
};
