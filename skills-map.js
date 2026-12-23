/**
 * Skills map: draws the nested list in #skillTree as a radial fan-out. The root is
 * a die, each branch leaves it as a trace, and every trace runs out, sweeps across
 * and runs out again, the way a board is routed. The list stays the single source:
 * add a skill there, with the projects that used it in data-in, and it is drawn here.
 */
(function () {
    "use strict";

    var tree = document.getElementById('skillTree');
    var holder = document.getElementById('skillMap');
    var read = document.getElementById('skillRead');
    if (!tree || !holder) return;

    var FONT = '"Instrument Sans", ui-sans-serif, system-ui, sans-serif';
    var DIE = 34;                                     // half the die's side
    var RING = [0, 64, 202, 338];                     // radius of each level's nodes
    var KIND = ['root', 'top', 'sub', 'leaf'];
    var TYPE = { top: '600 15px ', sub: '500 13px ', leaf: '400 13px ' };
    var BRANCH_GAP = 1.5, GROUP_GAP = 0.45;           // in leaf slots
    var START = -90;                                  // degrees; the first branch begins at the top

    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-project]'));
    var label = {};
    chips.forEach(function (c) { label[c.dataset.project] = c.textContent.trim(); });

    /* ---------- Read the list ---------- */

    var nodes = [];
    function readItem(li, parent, depth, hue) {
        var ul = li.querySelector(':scope > ul');
        var node = {
            li: li, parent: parent, kids: [], hue: hue,
            name: (ul ? li.querySelector(':scope > span') : li).textContent.trim(),
            kind: ul ? KIND[depth] : 'leaf', depth: depth,
            used: (li.dataset.in || '').split(' ').filter(Boolean)
        };
        nodes.push(node);
        if (ul) {
            Array.prototype.forEach.call(ul.children, function (kid) { node.kids.push(readItem(kid, node, depth + 1, hue)); });
            node.kids.forEach(function (k) {
                k.used.forEach(function (p) { if (node.used.indexOf(p) < 0) node.used.push(p); });
            });
        } else {
            li.setAttribute('data-leaf', '');
        }
        return node;
    }
    var branches = Array.prototype.map.call(tree.children, function (li) { return readItem(li, null, 1, li.dataset.hue); });

    /* ---------- Lay it out ---------- */

    function layout() {
        var slot = 0;
        branches.forEach(function (b) {
            b.kids.forEach(function (k, i) {
                if (i) slot += GROUP_GAP;
                (k.kids.length ? k.kids : [k]).forEach(function (l) { l.slot = slot; slot += 1; });
            });
            slot += BRANCH_GAP;
        });
        var step = 360 / slot;
        var pen = document.createElement('canvas').getContext('2d');
        function middle(n) {
            if (n.kids.length) {
                n.kids.forEach(middle);
                n.angle = (n.kids[0].angle + n.kids[n.kids.length - 1].angle) / 2;
            } else {
                n.angle = START + (n.slot + BRANCH_GAP / 2) * step;
            }
            n.r = RING[n.depth];
            pen.font = TYPE[n.kind] + FONT;
            n.width = pen.measureText(n.name).width;
            n.end = n.r + 10 + n.width;               // where the label stops and its fan-out starts
        }
        branches.forEach(middle);
    }

    function at(angle, r) {
        var a = angle * Math.PI / 180;
        return [r * Math.cos(a), r * Math.sin(a)];
    }
    // From (a0, r0) to (a1, r1), sweeping round the die instead of cutting across towards it.
    function sweep(a0, r0, a1, r1) {
        var steps = Math.max(1, Math.round(Math.abs(a1 - a0) / 5)), out = [];
        for (var i = 0; i <= steps; i++) out.push(at(a0 + (a1 - a0) * i / steps, r0 + (r1 - r0) * i / steps));
        return out;
    }
    function path(points) {
        return 'M' + points.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    }

    /* ---------- Draw it ---------- */

    var NS = 'http://www.w3.org/2000/svg';
    function el(name, attrs, parent, text) {
        var e = document.createElementNS(NS, name);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        if (text != null) e.textContent = text;
        if (parent) parent.appendChild(e);
        return e;
    }

    function draw() {
        layout();
        var svg = el('svg', {});
        var traces = el('g', {}, svg), marks = el('g', {}, svg);
        var box = [0, 0, 0, 0];

        nodes.forEach(function (n) {
            var p = n.parent, a = n.angle, tip = n.r - (n.kind === 'leaf' ? 0 : 5);
            var route = p
                ? [at(p.angle, p.end + 5)].concat(sweep(p.angle, p.end + 12, a, n.r - 16), [at(a, tip)])
                : [at(a, DIE / Math.max(Math.abs(Math.cos(a * Math.PI / 180)), Math.abs(Math.sin(a * Math.PI / 180)))), at(a, tip)];
            n.trace = el('path', { d: path(route), 'class': 'trace', pathLength: 1, 'data-hue': n.hue, style: '--wait:' + (n.depth - 1) * 0.3 + 's' }, traces);

            var g = n.mark = el('g', { 'class': 'node ' + n.kind, 'data-hue': n.hue, transform: 'rotate(' + a.toFixed(2) + ')' }, marks);
            el('rect', { 'class': 'hit', x: n.r - 8, y: -10, width: n.width + 24, height: 20 }, g);
            el('circle', n.kind === 'leaf' ? { 'class': 'pad', cx: n.r, r: 3 } : { 'class': 'via', cx: n.r, r: n.kind === 'top' ? 5 : 4 }, g);
            // keep every label the right way up
            var turn = ((a % 360) + 360) % 360, flip = turn > 90 && turn < 270;
            el('text', {
                transform: 'translate(' + (n.r + 10) + ')' + (flip ? ' rotate(180)' : ''),
                'text-anchor': flip ? 'end' : 'start', dy: '0.34em'
            }, g, n.name);
            g.__node = n;

            var far = at(a, n.end);
            box = [Math.min(box[0], far[0]), Math.min(box[1], far[1]), Math.max(box[2], far[0]), Math.max(box[3], far[1])];
        });

        // the die, with a row of pins on each side
        var die = el('g', {}, marks), pins = '';
        [-20, -10, 0, 10, 20].forEach(function (o) {
            pins += 'M' + o + ' ' + -DIE + 'v-5M' + o + ' ' + DIE + 'v5M' + -DIE + ' ' + o + 'h-5M' + DIE + ' ' + o + 'h5';
        });
        el('path', { 'class': 'pins', d: pins }, die);
        el('rect', { 'class': 'die', x: -DIE, y: -DIE, width: DIE * 2, height: DIE * 2, rx: 4 }, die);
        el('text', { 'class': 'die-name', 'text-anchor': 'middle', dy: '0.34em' }, die, tree.dataset.root);

        var pad = 12;
        svg.setAttribute('viewBox', [box[0] - pad, box[1] - pad, box[2] - box[0] + 2 * pad, box[3] - box[1] + 2 * pad].map(Math.round).join(' '));
        svg.style.maxWidth = Math.round(box[2] - box[0] + 2 * pad) + 'px';
        svg.style.marginInline = 'auto';

        svg.addEventListener('pointerover', function (e) {
            var g = e.target.closest('.node');
            hover = g ? g.__node : null;
            show();
        });
        svg.addEventListener('pointerleave', function () { hover = null; show(); });

        holder.replaceChildren(svg);
        document.documentElement.classList.add('has-map');
        routeIn();
        show();
    }

    // The labels are already on the page; the traces route in the first time the map is seen.
    function routeIn() {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
        holder.classList.add('routing');
        var seen = new IntersectionObserver(function (entries) {
            if (!entries[0].isIntersecting) return;
            seen.disconnect();
            holder.classList.add('routed');
            setTimeout(function () { holder.classList.remove('routing', 'routed'); }, 1600);
        }, { threshold: 0.25 });
        seen.observe(holder);
    }

    /* ---------- Light up skills and projects ---------- */

    var hover = null, picked = null, resting = read ? read.innerHTML : '';

    function show() {
        var on = null;
        if (hover) {
            on = nodes.filter(function (n) {
                for (var up = n; up; up = up.parent) if (up === hover) return true;
                for (var h = hover; h; h = h.parent) if (h === n) return true;
                return false;
            });
        } else if (picked) {
            on = nodes.filter(function (n) { return n.used.indexOf(picked) >= 0; });
        }

        holder.classList.toggle('filtering', !!on);
        tree.classList.toggle('filtering', !!on);
        nodes.forEach(function (n) {
            var lit = !!on && on.indexOf(n) >= 0;
            n.li.classList.toggle('on', lit);
            if (n.mark) { n.mark.classList.toggle('on', lit); n.trace.classList.toggle('on', lit); }
        });
        chips.forEach(function (c) {
            c.setAttribute('aria-pressed', String(c.dataset.project === picked));
            c.classList.toggle('used', !!hover && hover.used.indexOf(c.dataset.project) >= 0);
        });
        if (!read) return;
        if (hover) say(hover.name, hover.used.length
            ? hover.used.map(function (p) { return label[p]; }).join(', ')
            : 'not used in a project on this page');
        else if (picked) say(label[picked], on.filter(function (n) { return n.kind === 'leaf'; }).map(function (n) { return n.name; }).join(', '));
        else read.innerHTML = resting;
    }

    function say(what, detail) {
        var b = document.createElement('b');
        b.textContent = what;
        read.replaceChildren(b, ': ' + detail + '.');
    }

    chips.forEach(function (c) {
        c.addEventListener('click', function () {
            picked = picked === c.dataset.project ? null : c.dataset.project;
            show();
        });
    });

    // Label widths decide where traces start, so wait for the typeface, but not for long.
    Promise.race([
        document.fonts ? Promise.all(Object.keys(TYPE).map(function (k) { return document.fonts.load(TYPE[k] + '"Instrument Sans"'); })) : 0,
        new Promise(function (done) { setTimeout(done, 2500); })
    ]).then(draw, draw);
})();
