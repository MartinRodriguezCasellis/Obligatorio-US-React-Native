module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#9fe870',
        'on-primary': '#163300',
        ink: '#0e0f0c',
        body: '#454745',
        muted: '#5d7079',
        'muted-soft': '#768e9c',
        hairline: '#c9cbce',
        canvas: '#ffffff',
        mint: '#e2f6d5',
        dark: '#21231d',
        error: '#e74848',
      },
    },
  },
  plugins: [],
};
