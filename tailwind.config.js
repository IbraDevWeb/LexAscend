    export default {
      content: ["./index.html", "./src/**/*.{html,js}"],
      theme: {
        extend: {
          fontFamily: {
            serif: ['Newsreader Variable', 'Georgia', 'serif'],
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['IBM Plex Mono', 'monospace']
          },
          colors: {
            paper: 'rgb(var(--paper-rgb) / <alpha-value>)',
            surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
            sidebar: 'rgb(var(--sidebar-rgb) / <alpha-value>)',
            ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
            muted: 'rgb(var(--muted-rgb) / <alpha-value>)',
            hairline: 'rgb(var(--hairline-rgb) / <alpha-value>)',
            oxford: 'rgb(var(--accent-rgb) / <alpha-value>)',
            'oxford-hover': 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
            'oxford-pale': 'rgb(var(--accent-pale-rgb) / <alpha-value>)',
            gold: 'rgb(var(--gold-rgb) / <alpha-value>)',
            'gold-pale': 'rgb(var(--gold-pale-rgb) / <alpha-value>)',
            burgundy: 'rgb(var(--burgundy-rgb) / <alpha-value>)',
            'burgundy-pale': 'rgb(var(--burgundy-pale-rgb) / <alpha-value>)',
            slatex: 'rgb(var(--slatex-rgb) / <alpha-value>)',
            'slatex-pale': 'rgb(var(--slatex-pale-rgb) / <alpha-value>)'
          }
        }
      }
    };
