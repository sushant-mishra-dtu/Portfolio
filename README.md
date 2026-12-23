# Sushant Mishra: portfolio

A single-page portfolio for an electrical engineering student building hardware accelerators and edge-AI systems. It shares its colours and type with [NoSlack Labs](https://noslacklabs.com): a graphite panel, pale legends and one signal yellow. Other hues appear only in the skills map.

**Live:** [sushant-mishra-dtu.github.io/Portfolio](https://sushant-mishra-dtu.github.io/Portfolio/)

## What's on the page
- **Hero** with a line-drawn wafer that lifts the die under the pointer, built on the [Hairline](https://lucasmarkes.com/lab/hairline) kernel.
- **Work:** projects as a plain list, with the smaller ones folded behind a last row. Each opens to a short write-up, most with an inline SVG schematic of the actual architecture.
- **Skills:** a radial map fanned out from a die like board traces. Pick a project to light up the skills it used, or point at a skill to see which projects used it. Narrow screens get the same data as a list.
- **Wide screens** (1760 px and up) add a section tracker in the left margin, a few current facts beside About, and a panel beside the project list with the drawing of whichever project you point at. The panel copies the drawings already in the rows, so there is nothing extra to maintain.
- **Contact:** a Web3Forms pipeline with client-side validation, disposable-email and MX checks, a submission cooldown and hCaptcha.

## Editing the skills map
The map is drawn from the nested list `#skillTree` in `index.html`, so there is nothing else to update. Add a skill with the projects that used it:

```html
<li data-in="fpga hvgp crtl burn">RTL design</li>
```

The keys match the `data-project` values on the filter buttons just above the list. Each top-level branch takes its colour from `data-hue`.

## Stack
Semantic HTML, vanilla CSS and vanilla JavaScript. No build step and no runtime dependencies. Type is [Archivo](https://fonts.google.com/specimen/Archivo), with [Chivo Mono](https://fonts.google.com/specimen/Chivo+Mono) for labels, dates and facts.

## Files
- `index.html`: structure and content
- `sushant-portfolio.css`: all styling, with the design tokens at the top
- `sushant-portfolio.js`: hero figure mount, live GitHub details, section tracker, project drawing panel, contact form
- `skills-map.js`: draws and filters the skills map
- `hairline/`: the line-drawn figures and the unmodified Hairline `kernel.js`. The page uses `wafer.js`; `fabric.js` and `bitstream.js` are kept but not loaded.
- `404.html`, `robots.txt`, `sitemap.xml`
- `CV_Sushant.pdf`, with its LaTeX source in `main.tex`

Run it locally with `python -m http.server 8123`.
