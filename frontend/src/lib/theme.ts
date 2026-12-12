export const THEME_KEY = "staybnb-theme";

/** Runs before the first paint, so a dark page never flashes white. */
export const THEME_SCRIPT = `try{document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")||"light"}catch{}`;
