// Run in <head> before paint, so the page never flashes the wrong look.
// These live outside the "use client" components: a string exported from a
// client module reaches the server as a reference, not as text.

/** Light and dark follow the system until the visitor picks one. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

/** instabox or boat, whichever the visitor last picked; instabox by default. */
export const PROVIDER_THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("provider");document.documentElement.setAttribute("data-theme",p==="boat"?"boat":"instabox")}catch(e){}})()`;
