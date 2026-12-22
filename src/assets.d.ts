// The build inlines these as text (esbuild's text loader); see scripts/build.mjs.
declare module '*.css' {
  const css: string;
  export default css;
}
