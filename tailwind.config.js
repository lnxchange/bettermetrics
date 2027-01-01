const { fontFamily } = require('tailwindcss/defaultTheme')

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'lib/glossary-markup.ts',
    'lib/testing-chip.ts'
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', ...fontFamily.sans],
        heading: ['var(--font-heading)', ...fontFamily.sans],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'Courier New', 'monospace']
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        // AIM Visual Style Guide 01. Each ramp is set in app/globals.css, for
        // light and dark. Red, green and blue belong to A, I and M alone.
        gray: {
          50: 'rgb(var(--gray-50) / <alpha-value>)',
          100: 'rgb(var(--gray-100) / <alpha-value>)',
          200: 'rgb(var(--gray-200) / <alpha-value>)',
          300: 'rgb(var(--gray-300) / <alpha-value>)',
          400: 'rgb(var(--gray-400) / <alpha-value>)',
          500: 'rgb(var(--gray-500) / <alpha-value>)',
          600: 'rgb(var(--gray-600) / <alpha-value>)',
          700: 'rgb(var(--gray-700) / <alpha-value>)',
          800: 'rgb(var(--gray-800) / <alpha-value>)',
          900: 'rgb(var(--gray-900) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          50: 'rgb(var(--primary-50) / <alpha-value>)',
          100: 'rgb(var(--primary-100) / <alpha-value>)',
          200: 'rgb(var(--primary-200) / <alpha-value>)',
          300: 'rgb(var(--primary-300) / <alpha-value>)',
          400: 'rgb(var(--primary-400) / <alpha-value>)',
          500: 'rgb(var(--primary-500) / <alpha-value>)',
          600: 'rgb(var(--primary-600) / <alpha-value>)',
          700: 'rgb(var(--primary-700) / <alpha-value>)',
          800: 'rgb(var(--primary-800) / <alpha-value>)',
          900: 'rgb(var(--primary-900) / <alpha-value>)',
        },
        note: {
          50: 'rgb(var(--note-50) / <alpha-value>)',
          200: 'rgb(var(--note-200) / <alpha-value>)',
          400: 'rgb(var(--note-400) / <alpha-value>)',
          800: 'rgb(var(--note-800) / <alpha-value>)',
        },
        surface: 'rgb(var(--surface) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        control: {
          DEFAULT: 'rgb(var(--control) / <alpha-value>)',
          hover: 'rgb(var(--control-hover) / <alpha-value>)'
        },
        action: {
          DEFAULT: 'rgb(var(--action) / <alpha-value>)',
          hover: 'rgb(var(--action-hover) / <alpha-value>)',
          foreground: 'rgb(var(--action-foreground) / <alpha-value>)'
        },
        // The same in light and dark: the hero band and its one orange button.
        band: {
          DEFAULT: '#33172D',
          soft: '#F3E3E4',
          ink: '#1F1420',
          highlight: '#F39A4A',
          'highlight-hover': '#F7B25A'
        },
        appetites: {
          DEFAULT: 'rgb(var(--appetites) / <alpha-value>)',
          soft: 'rgb(var(--appetites-soft) / <alpha-value>)',
          lamp: 'rgb(var(--appetites-lamp) / <alpha-value>)'
        },
        intrinsic: {
          DEFAULT: 'rgb(var(--intrinsic) / <alpha-value>)',
          soft: 'rgb(var(--intrinsic-soft) / <alpha-value>)',
          lamp: 'rgb(var(--intrinsic-lamp) / <alpha-value>)'
        },
        mimetic: {
          DEFAULT: 'rgb(var(--mimetic) / <alpha-value>)',
          soft: 'rgb(var(--mimetic-soft) / <alpha-value>)',
          lamp: 'rgb(var(--mimetic-lamp) / <alpha-value>)'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        }
      },
      // Proza Libre is drawn with its own spacing and needs no tightening.
      letterSpacing: {
        tight: '0'
      },
      typography: {
        DEFAULT: {
          css: {
            '--tw-prose-body': 'rgb(var(--gray-700))',
            '--tw-prose-invert-body': 'rgb(var(--gray-700))',
            '--tw-prose-headings': 'rgb(var(--gray-900))',
            '--tw-prose-invert-headings': 'rgb(var(--gray-900))',
            '--tw-prose-lead': 'rgb(var(--gray-600))',
            '--tw-prose-invert-lead': 'rgb(var(--gray-600))',
            '--tw-prose-links': 'rgb(var(--gray-900))',
            '--tw-prose-invert-links': 'rgb(var(--gray-900))',
            '--tw-prose-bold': 'rgb(var(--gray-900))',
            '--tw-prose-invert-bold': 'rgb(var(--gray-900))',
            '--tw-prose-counters': 'rgb(var(--gray-500))',
            '--tw-prose-invert-counters': 'rgb(var(--gray-500))',
            '--tw-prose-bullets': 'rgb(var(--gray-400))',
            '--tw-prose-invert-bullets': 'rgb(var(--gray-400))',
            '--tw-prose-hr': 'rgb(var(--gray-200))',
            '--tw-prose-invert-hr': 'rgb(var(--gray-200))',
            '--tw-prose-quotes': 'rgb(var(--gray-900))',
            '--tw-prose-invert-quotes': 'rgb(var(--gray-900))',
            '--tw-prose-captions': 'rgb(var(--gray-500))',
            '--tw-prose-invert-captions': 'rgb(var(--gray-500))',
            '--tw-prose-code': 'rgb(var(--gray-900))',
            '--tw-prose-invert-code': 'rgb(var(--gray-900))',
            '--tw-prose-quote-borders': 'rgb(var(--gray-200))',
            '--tw-prose-invert-quote-borders': 'rgb(var(--gray-200))',
            '--tw-prose-th-borders': 'rgb(var(--gray-300))',
            '--tw-prose-invert-th-borders': 'rgb(var(--gray-300))',
            '--tw-prose-td-borders': 'rgb(var(--gray-200))',
            '--tw-prose-invert-td-borders': 'rgb(var(--gray-200))',
          }
        }
      },
      borderRadius: {
        lg: `var(--radius)`,
        md: `calc(var(--radius) - 2px)`,
        sm: 'calc(var(--radius) - 4px)'
      },
      keyframes: {
        'accordion-down': {
          from: { height: 0 },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: 0 }
        },
        'slide-from-left': {
          '0%': {
            transform: 'translateX(-100%)'
          },
          '100%': {
            transform: 'translateX(0)'
          }
        },
        'slide-to-left': {
          '0%': {
            transform: 'translateX(0)'
          },
          '100%': {
            transform: 'translateX(-100%)'
          }
        }
      },
      animation: {
        'slide-from-left':
          'slide-from-left 0.3s cubic-bezier(0.82, 0.085, 0.395, 0.895)',
        'slide-to-left':
          'slide-to-left 0.25s cubic-bezier(0.82, 0.085, 0.395, 0.895)',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [require('tailwindcss-animate'), require('@tailwindcss/typography')]
}
