module.exports = {
  '*.{js,cjs,mjs,jsx,ts,tsx,astro}': 'eslint --max-warnings 0 --no-warn-ignored',
  '*.{astro,css,html,js,cjs,json,jsonc,jsx,md,mdx,mjs,ts,tsx,yaml,yml}': 'prettier --check',
}
