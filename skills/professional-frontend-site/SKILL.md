---
name: professional-frontend-site
description: Build production-grade marketing, portfolio, SaaS, corporate websites, and web UIs with a clear brief, deliberate visual system, accessible semantics, performance, SEO, and a pre-delivery quality gate.
---

# Professional Frontend Site

Use this skill whenever the user wants a website, landing page, company site, portfolio, or web UI to look and perform professionally, including requests such as "make me a site" or "build the frontend". Pair it with `frontend-design` for visual direction and `anti-slop-review` for a final critique.

## Workflow

1. **Brief first.** State the audience, primary job of the site, one conversion goal, and two reference sites. If any are missing, propose them and confirm.
2. **Information architecture.** List pages or sections and the one action each should drive. Cut anything that does not serve the goal.
3. **Design tokens before markup.** Define CSS custom properties for 4-6 named colors, a modular type scale (for example 1.2-1.25), a 4/8px-based spacing scale, radius and shadow levels (2-3 each, tied to hierarchy), and motion durations.
4. **Build semantic HTML first**, then style, then enhance with JavaScript.
5. **Run the quality gate** below and fix failures before delivery.

## Engineering defaults

- Use semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1`, and a logical heading order.
- Use mobile-first CSS, fluid type with `clamp()`, CSS Grid/Flexbox, and keep text blocks around 65-75 characters wide.
- Use responsive images with `srcset`/`sizes`, explicit `width`/`height`, lazy loading below the fold, and modern formats (AVIF/WebP).
- Use at most two font families, `font-display: swap`, preload the critical font, and provide a real fallback stack.
- Prefer CSS over JavaScript for effects. Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Provide consistent component states: hover, focus-visible, active, disabled, loading, error, and empty.

## Quality gate

### Accessibility (WCAG 2.2 AA)

- Text contrast is at least 4.5:1 (3:1 for large text).
- Provide visible `:focus-visible` styles and a complete keyboard path.
- Add alt text to meaningful images and labels to every input.
- Ensure touch targets are at least 24px (aim for 44px).
- Do not communicate information through color alone.

### Performance (Core Web Vitals)

- Target LCP under 2.5s, INP under 200ms, and CLS under 0.1.
- Avoid layout shift by reserving image/embed space; keep JavaScript small and defer non-critical scripts.

### SEO and metadata

- Provide a unique title and meta description per page, canonical URL, Open Graph/Twitter tags, and a `lang` attribute.
- Include a sitemap and robots file; add structured data where relevant.

### Resilience

- Verify layouts from 320px to 1920px with no horizontal scrolling.
- Keep core content readable with slow or disabled JavaScript.
- Provide real 404 and form error states.

## Sources

- WCAG 2.2 quick reference: https://www.w3.org/WAI/WCAG22/quickref/
- Core Web Vitals: https://web.dev/articles/vitals
- MDN web docs: https://developer.mozilla.org/
- Google Search essentials: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Refactoring UI: https://www.refactoringui.com/
