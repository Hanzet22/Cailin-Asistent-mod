export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"Monaspace Argon"', 'monospace'],
      },
      boxShadow: {
        neo: '6px 6px 0px 0px #000000',
      },
    },
  },
  plugins: [],
};
