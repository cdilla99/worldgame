# Compact mobile country facts — 24 November 2026

Published to https://earthlinggame.com in deploy `6b05bb026a4d54f8270464eb`.
Direct local build deployment; no Git commit or push.

Mobile Explore cards now show the capital to the right of the flag and country
name, plus the existing population-size symbol. The actual population remains
inside expanded details. The capital stays bold and long names wrap. The
population indicator has an accessible size label and reuses the original
four-tier symbol; unknown population tiers hide it.

The peek price row pairs cola with Big Mac when a Big Mac price exists, retaining
USD and the modeled-price prefix. Null or no-market Big Mac values do not appear
in the peek. Expanded economics retain their original values and no-market
explanations. Territories do not borrow parent-country economics. Desktop
retains its original facts and economics layout.

Validation: typecheck, 256 automated tests, coverage and build passed. Twenty-four
Chromium/WebKit layout and interaction checks passed, covering 320/390/430px
portrait, landscape, desktop resizing, long names, population disclosure, and
missing/modeled prices. Six read-only live browser checks passed. External
services were blocked in the checks; no accounts or scores were changed.
