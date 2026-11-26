// Stands in for src/names.js in the web build (see vite.config.js). The names check is only
// needed where role names are typed, in Roles setup, and the web build hides Roles setup
// (sample.css). The shipped roles (data/roles.json) are fixed data: the Mac app and the saved
// tests still check them with the real src/names.js.
export function peoplesNamesIn() {
  return [];
}
