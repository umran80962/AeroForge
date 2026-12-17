---
name: anti-slop-review
description: Audit and improve generic, templated, or AI-generated-looking websites, UI, copy, and designs. Run before delivering frontend, landing page, deck, or UI work, and when users ask for more original or human design.
---

# Anti-Slop Review

Use this as a final critique after building, alongside `frontend-design`, which guides the initial visual direction.

## Step 1: Brief check

Write down the specific subject, audience, and one concrete, subject-specific idea the design is built around. If the idea could fit any other site, it is not specific enough; revise it.

## Step 2: Tell scan

Flag each item that appears without a brief-driven reason.

### Visual

- Default gradient washes (purple-blue, pink-orange) used as decoration; glassmorphism everywhere.
- The same soft shadow and border radius on every element; content chopped into identical cards.
- Cream background + serif + terracotta accent, or near-black + single neon accent, used by default.
- Emoji or stock-icon grids standing in for real imagery or iconography.
- Fade-up animation on every section or hover lift on every card.

### Typographic / chrome

- Tracked-out ALL-CAPS eyebrow above every heading.
- One word of a headline in italics or an accent color.
- Numbered 01/02/03 markers on non-sequential content.
- Middle-dot metadata strings, "WORD - fragment" labels, or arrows appended to every link.
- Inter, Roboto, or the system stack chosen by default.

### Content

- Lorem ipsum, "Acme", "John Doe", round fake stats ("10x faster", "99.9%"), invented testimonials, or logos.
- Vague copy such as "Elevate your workflow", "seamless", "unlock", "revolutionize", or "all-in-one".
- A three-feature-blocks + pricing + FAQ structure regardless of what the product needs.
- CTAs such as "Get started" or "Learn more" without a specific outcome.

### Code

- Unused dependencies, dead CSS, inconsistent naming, magic numbers instead of tokens, div soup, or missing alt text/labels.

## Step 3: Fix rules

- Replace flagged choices with decisions derived from the subject: its materials, vocabulary, real data, and real imagery.
- Spend boldness in one place; keep the rest quiet. Remove one decorative element.
- Vary radius, shadow, and spacing by hierarchy, not uniformly.
- Use real or clearly marked placeholder content; never invent facts, metrics, quotes, or customers. Mark placeholders explicitly.
- Write copy that says what it is, who it is for, and what happens when clicked. Use plain verbs and active voice.
- Use one orchestrated motion moment plus responses to user actions.

## Step 4: Report

Return a short list of what was flagged, what changed, and what remains a deliberate default (with the reason). Do not claim originality you have not verified.

## Sources

- Nielsen Norman Group: https://www.nngroup.com/
- Material Design: https://m3.material.io/
- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/
- Plain language guidelines: https://www.plainlanguage.gov/guidelines/
- Practical Typography: https://practicaltypography.com/
