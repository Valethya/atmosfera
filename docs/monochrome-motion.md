# Atmósfera Studio — Monochrome / Motion

Experimental design direction based on design/typographic-parallax; do not merge automatically.

- A grayscale editorial foundation, black and off-white; project imagery keeps its own colour.
- Hero: dominant name, one apparent spark, three overlapping four-point sparks rotate to form twelve points, pause, reverse while the wordmark disappears, then separate into Servicios / Proyectos / Contacto. Only after separation are labels revealed. Hover/focus rotates the relevant spark.
- Intro plays once per page load; anchor links, skip control, reduced-motion/static mode.
- Services: real website screenshots, horizontal text and subtle independent vertical movement; native details disclosures with existing price pages and menu demo.
- DAM: three horizontal frames currently use separate crops of the existing web screenshot (not video). Replace with three authorized screen recordings, muted/inline, with individual poster images, WebM plus MP4 fallback. Do not use original DAM film files or extract footage. Suggested captures: initial entry, gallery navigation, and interaction/detail; optimize and play only in viewport. Case study URL: /proyectos/dam/.
- Existing process, manifesto, FAQ and contact remain functional; monochrome surfaces and accents.
- Build via npm ci / npm run build; existing unit suite via node --test tests/*.test.js. Check responsive layout and the animation on physical/mobile browsers, including accelerated motion reduced and keyboard navigation.
