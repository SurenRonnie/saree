/** Shared by the admin editor, the API schema and the storefront. */
export const BANNER_PLACEMENTS = ["home_hero", "home_promo"];
export const BANNER_LAYOUTS = ["pedestal", "framed"];
export const BANNER_THEMES = ["maroon", "emerald", "gold", "ivory", "ink"];

/** Promo band styling per theme (storefront + admin preview). */
export const PROMO_THEME = {
  maroon: { bg: "#500f24", fg: "#f8f2e6", accent: "#c5a059" },
  emerald: { bg: "#123d32", fg: "#f8f2e6", accent: "#c5a059" },
  gold: { bg: "#c5a059", fg: "#2a0a15", accent: "#500f24" },
  ivory: { bg: "#f8f2e6", fg: "#500f24", accent: "#a9843f" },
  ink: { bg: "#171411", fg: "#f8f2e6", accent: "#c5a059" },
};
