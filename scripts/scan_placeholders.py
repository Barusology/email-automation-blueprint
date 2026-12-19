#!/usr/bin/env python3
"""Scan live emailpro.website pages for leftover placeholder text.

Usage: python scripts/scan_placeholders.py
Requires Python 3 and an internet connection.
"""

import re
import urllib.request

URLS = [
    "https://emailpro.website/",
    "https://emailpro.website/about-us",
    "https://emailpro.website/contact",
    "https://emailpro.website/privacy-policy",
    "https://emailpro.website/terms-of-service",
    "https://emailpro.website/disclaimer",
    "https://emailpro.website/blog",
    "https://emailpro.website/blog/spf-dkim-dmarc-explained",
    "https://emailpro.website/welcome-email-automation-guide",
    "https://emailpro.website/welcome-email-automation-planner",
    "https://emailpro.website/welcome-email-automation-testing-checklist",
    "https://emailpro.website/tools/dmarc-record-generator",
]
PATTERNS = [
    r"\[[A-Z][A-Z \-—“”\"'.,/]{6,}\]",
    r"\[(?:Add|Describe) [^\]]+\]",
    r"\[(?:CONFIRM|DESCRIBE|SET|INSERT|YOUR|LEGAL)[^\]]*\]",
    r"lorem ipsum",
    r"TODO",
    r"YOUR[_ ]NAME",
]

problems = 0
for url in URLS:
    try:
        html = urllib.request.urlopen(url, timeout=20).read().decode("utf-8", "ignore")
    except Exception as exc:
        print(f"{url}  FETCH ERROR: {exc}")
        problems += 1
        continue
    text = re.sub(r"<script.*?</script>|<style.*?</style>", "", html, flags=re.S)
    text = re.sub(r"<[^>]+>", " ", text)
    hits = [m.group(0) for p in PATTERNS for m in re.finditer(p, text, flags=re.I)]
    words = len(text.split())
    if hits:
        problems += 1
    print(f"{url}  words={words}  placeholders={hits or 'none'}")

if problems:
    print(f"\n{problems} page(s) need attention.")
    raise SystemExit(1)
print("\nAll pages clean.")
