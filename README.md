# Sushant Mishra: portfolio

A single-page portfolio for an electrical engineering student building hardware accelerators and edge-AI systems. It shares its colours, type and layout habits with [NoSlack Labs](https://noslacklabs.com): a graphite panel, pale legends, one signal yellow, and space instead of boxes. Other hues appear only in the skills map.

**Live:** [sushant-mishra-dtu.github.io/Portfolio](https://sushant-mishra-dtu.github.io/Portfolio/)

## What's on the page
- **Hero** with four project pictures side by side. Each opens its project, and on phones the strip swipes.
- **Work:** projects grouped by kind, with the smaller ones folded behind a last row. Each opens to a short write-up and a real picture: a screenshot, a photo, or a plot made from the project's own output. A link to `#p-<name>` opens that project.
- **Skills:** a radial map fanned out from a die like board traces. Pick a project to light up the skills it used, or point at a skill to see which projects used it. Narrow screens get the same data as a list.
- **Wide screens** (1760 px and up) add a section tracker in the left margin, a few current facts beside About, and a panel beside the project list with the picture of whichever project you point at. The panel copies the pictures already in the rows, so there is nothing extra to maintain.
- **Contact:** a Web3Forms pipeline with client-side validation, disposable-email and MX checks, a submission cooldown and hCaptcha.

## Adding a project picture
Save it in `images/` as a 1280 &times; 800 WebP and put it in the project's `.p-figure`, with alt text and a caption that says what it shows. Say so in the caption when it comes from a simulation, a test run or sample data.

## Editing the skills map
The map is drawn from the nested list `#skillTree` in `index.html`, so there is nothing else to update. Add a skill with the projects that used it:

```html
<li data-in="fpga hvgp crtl burn">RTL design</li>
```

The keys match the `data-project` values on the filter buttons just above the list. Each top-level branch takes its colour from `data-hue`.

## Stack
Semantic HTML, vanilla CSS and vanilla JavaScript. No build step and no runtime dependencies. Type is [Archivo](https://fonts.google.com/specimen/Archivo).

## Files
- `index.html`: structure and content
- `sushant-portfolio.css`: all styling, with the design tokens at the top
- `sushant-portfolio.js`: live GitHub details, section markers, header menu, project picture panel, contact form
- `skills-map.js`: draws and filters the skills map
- `images/`: one picture per project
- `hairline/`: line-drawn figures from an earlier design, kept but not loaded
- `404.html`, `robots.txt`, `sitemap.xml`
- `CV_Sushant.pdf`, with its LaTeX source in `main.tex`

Run it locally with `python -m http.server 8123`.
