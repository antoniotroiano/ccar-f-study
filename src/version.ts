import packageJson from "../package.json";

// package.json is the one place for the version number (raised with tools/bump-version.js)
export const APP_VERSION: string = packageJson.version;
