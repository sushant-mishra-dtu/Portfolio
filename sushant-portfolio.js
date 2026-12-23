(function () {
    "use strict";

    /* ---------- Hero figure ---------- */
    // hairline/wafer.js ends with hairline({ name, means, range, tour, mount }).
    // This mounts it into the matching [data-figure] stage and lets its tour play:
    // an unseen pointer that sleeps offscreen and gives way to a real one.
    // Defined synchronously so it exists before the deferred figure module runs.
    window.hairline = function (figure) {
        var stage = document.querySelector('[data-figure="' + figure.name + '"]');
        if (!stage || typeof HL === 'undefined' || stage.hasAttribute('data-hairline')) return;
        HL.inject(document);
        stage.setAttribute('data-hairline', figure.name);
        stage.setAttribute('role', 'img');
        stage.setAttribute('aria-label', figure.means);
        var svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
        figure.mount({ stage: stage, svg: svg, read: { textContent: '' } }, figure.range[1]);
        HL.tour(stage, figure.tour || HL.LAP);
    };

    /* ---------- Live GitHub details ---------- */
    // Both are extras: the page reads correctly if GitHub is unreachable or rate-limited.
    (function github() {
        var USER = 'sushant-mishra-dtu';
        var API = 'https://api.github.com/';
        function get(path) {
            return fetch(API + path).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
        }

        function ago(iso) {
            var s = (Date.now() - new Date(iso)) / 1000;
            var units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
            var fmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
            for (var i = 0; i < units.length; i++) {
                if (s >= units[i][1]) return fmt.format(-Math.floor(s / units[i][1]), units[i][0]);
            }
            return 'just now';
        }

        var line = document.getElementById('ghLine');
        if (line) {
            Promise.all([get('users/' + USER), get('users/' + USER + '/repos?per_page=100&sort=pushed')]).then(function (res) {
                var latest = res[1].filter(function (r) { return !r.fork; })[0];
                if (!latest) return;
                line.textContent = res[0].public_repos + ' public repositories. Last push to ' + latest.name + ', ' + ago(latest.pushed_at) + '.';
                line.hidden = false;
            }).catch(function () {});
        }

        var nemo = document.querySelectorAll('[data-nemo]');
        if (nemo.length) {
            get('search/issues?q=author:' + USER + '+type:pr+is:merged+repo:NVIDIA-NeMo/labs-OO-Agents').then(function (r) {
                if (r.total_count) nemo.forEach(function (n) { n.textContent = r.total_count; });
            }).catch(function () {});
        }
    })();

    /* ---------- Section tracker (wide screens) ---------- */
    // Marks the last section to have passed the top third of the window, or the last one at the
    // page's end. (Chromium can do the marking in CSS with :target-current, but aria-current and
    // the other browsers need a script anyway, so there is just this one.)
    (function tracker() {
        var links = Array.prototype.slice.call(document.querySelectorAll('.tracker a'));
        if (!links.length) return;
        var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
        var queued = false;

        function track() {
            queued = false;
            var end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2, at = 0;
            sections.forEach(function (s, i) { if (end || s.getBoundingClientRect().top <= innerHeight / 3) at = i; });
            links.forEach(function (a, i) {
                if (i === at) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
        }
        function queue() { if (!queued) { queued = true; requestAnimationFrame(track); } }
        addEventListener('scroll', queue, { passive: true });
        addEventListener('resize', queue);
        track();
    })();

    /* ---------- Drawing beside the project list (wide screens) ---------- */
    // Shows the project being pointed at, focused or opened. It copies the drawing inside
    // the row, so assistive tech is only given the one in the row.
    (function preview() {
        var section = document.getElementById('projects');
        var rows = section ? section.querySelectorAll('.project') : [];
        if (!rows.length) return;

        var panel = document.createElement('div');
        panel.className = 'preview';
        panel.setAttribute('aria-hidden', 'true');
        section.appendChild(panel);

        function part(cls, text) {
            var e = document.createElement('div');
            e.className = cls;
            if (text) e.textContent = text;
            return e;
        }
        function said(row, selector) {
            var e = row.querySelector(selector);
            return e ? e.textContent.trim() : '';
        }

        var shown = null, wait = 0;
        function show(row) {
            clearTimeout(wait);
            if (row === shown) return;
            if (shown) shown.classList.remove('shown');
            shown = row;
            row.classList.add('shown');

            var figure = part('preview-figure'), drawing = row.querySelector('.p-figure > *');
            if (drawing) {
                var copy = drawing.cloneNode(true), title = copy.querySelector('title');
                if (title) title.remove();              // its id is already on the page
                copy.removeAttribute('role');
                copy.removeAttribute('aria-labelledby');
                if (copy.alt) copy.alt = '';
                figure.appendChild(copy);
            } else {
                figure.appendChild(part('lead', said(row, '.p-line')));
            }
            panel.replaceChildren(part('preview-title', said(row, '.p-title')), figure, part('stack', said(row, '.stack') || said(row, '.p-fact')));
        }

        function rowOf(e) { return e.target.closest('.project'); }
        section.addEventListener('pointerover', function (e) {
            var row = rowOf(e);
            clearTimeout(wait);                         // crossing a row on the way elsewhere doesn't count
            if (row) wait = setTimeout(show, 80, row);
        });
        section.addEventListener('focusin', function (e) { if (rowOf(e)) show(rowOf(e)); });
        section.addEventListener('toggle', function (e) {
            if (e.target.open && e.target.matches('.project')) show(e.target);
        }, true);

        show(rows[0]);
        document.documentElement.classList.add('has-preview');
    })();

    /* ---------- Contact form ---------- */
    var lastSubmitTime = 0;
    var SUBMIT_COOLDOWN_MS = 60000; // 60 second cooldown between submissions

    var form = document.getElementById('contactForm');
    var statusEl = document.getElementById('formStatus');
    var submitBtn = document.getElementById('submitBtn');

    function showFormStatus(msg, type) {
        if (!statusEl) return;
        statusEl.textContent = msg;
        statusEl.className = 'form-status';
        if (type === 'error') statusEl.classList.add('status-error');
        else if (type === 'success') statusEl.classList.add('status-success');
        clearTimeout(showFormStatus._t);
        showFormStatus._t = setTimeout(function () {
            statusEl.textContent = '';
            statusEl.className = 'form-status';
        }, 6000);
    }

    function setFieldInvalid(id, invalid) {
        var wrap = document.getElementById(id);
        if (wrap) wrap.classList.toggle('invalid', invalid);
    }

    // Disposable/throwaway email domain blocklist
    var DISPOSABLE_EMAIL_DOMAINS = new Set([
        'mailinator.com','guerrillamail.com','guerrillamail.de','grr.la','guerrillamailblock.com',
        'tempmail.com','temp-mail.org','throwaway.email','fakeinbox.com','sharklasers.com',
        'guerrillamail.info','guerrillamail.net','yopmail.com','yopmail.fr','cool.fr.nf',
        'jetable.fr.nf','nospam.ze.tc','nomail.xl.cx','mega.zik.dj','speed.1s.fr',
        'courriel.fr.nf','moncourrier.fr.nf','monemail.fr.nf','monmail.fr.nf',
        'dispostable.com','trashmail.com','trashmail.me','trashmail.net','trashmail.org',
        'mailnesia.com','maildrop.cc','discard.email','discardmail.com','discardmail.de',
        'mailcatch.com','mailnull.com','mailscrap.com','mailseal.de','mailtemp.info',
        'tempail.com','tempr.email','tempmailaddress.com','throwawaymail.com',
        'trbvn.com','10minutemail.com','10minutemail.net','minutemail.io',
        'binkmail.com','bobmail.info','chammy.info','devnullmail.com',
        'emailisvalid.com','emailondeck.com','emailsensei.com','fakedemail.com',
        'filzmail.com','gishpuppy.com','harakirimail.com','imstations.com',
        'inboxalias.com','koszmail.pl','mailexpire.com',
        'mailforspam.com','mailimate.com','mailmoat.com','mailnator.com',
        'mailsac.com','mailslurp.com','mailzilla.com','meltmail.com',
        'mintemail.com','mt2015.com','mytemp.email','nobulk.com',
        'noclickemail.com','nogmailspam.info','notsomuch.com','ownmail.net',
        'purcell.email','putthisinyouremail.com','reallymymail.com','recode.me',
        'regbypass.com','rmqkr.net','royal.net','safersignup.de','safetymail.info',
        'sendspamhere.com','sharedmailbox.org','shieldedmail.com',
        'soodonims.com','spambob.net','spamfree24.org','spamgourmet.com',
        'spamhole.com','spamify.com','spaml.de','spamtrap.ro','superrito.com',
        'suremail.info','teleworm.us','tempe4mail.com','tempinbox.com',
        'tempmaildemo.com','tempomail.fr','temporaryemail.net','temporarymail.org',
        'thankyou2010.com','thisisnotmyrealemail.com','trashemail.de','trashymail.com',
        'trashymail.net','wegwerfmail.de','wegwerfmail.net','wetrainbayarea.com',
        'wh4f.org','whyspam.me','wilemail.com','willselfdestruct.com',
        'yep.it','yogamaven.com','zetmail.com','zoemail.org',
        'guerrillamail.biz','spam4.me','maildu.de','trashmail.io',
        'mohmal.com','getnada.com','emailfake.com','crazymailing.com','armyspy.com',
        'dayrep.com','einrot.com','fleckens.hu','gustr.com','jourrapide.com',
        'rhyta.com'
    ]);

    var emailRe = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    function isDisposableEmail(email) {
        var domain = email.split('@')[1];
        return domain ? DISPOSABLE_EMAIL_DOMAINS.has(domain.toLowerCase()) : false;
    }

    function verifyEmailDomain(email) {
        // Check the email domain for valid MX (mail) records via
        // Cloudflare's free DNS-over-HTTPS API. No API key needed.
        var domain = email.split('@')[1];
        if (!domain) return Promise.resolve(false);
        return fetch(
            'https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(domain) + '&type=MX',
            { headers: { 'Accept': 'application/dns-json' } }
        ).then(function (response) {
            return response.json();
        }).then(function (data) {
            return data.Status === 0 && data.Answer && data.Answer.length > 0;
        }).catch(function () {
            return true; // network fallback: allow
        });
    }

    if (form) {
        form.querySelectorAll('input, textarea').forEach(function (el) {
            el.addEventListener('input', function () {
                var field = el.closest('.field');
                if (field) field.classList.remove('invalid');
            });
        });

        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            var originalHtml = submitBtn.innerHTML;

            var now = Date.now();
            if (now - lastSubmitTime < SUBMIT_COOLDOWN_MS) {
                var remaining = Math.ceil((SUBMIT_COOLDOWN_MS - (now - lastSubmitTime)) / 1000);
                showFormStatus('Please wait ' + remaining + 's before sending another message.', 'error');
                return;
            }

            var nameInput = form.querySelector('#name');
            var emailInput = form.querySelector('#email');
            var msgInput = form.querySelector('#message');
            var nameValue = nameInput ? nameInput.value.trim() : '';
            var emailValue = emailInput ? emailInput.value.trim() : '';
            var msgValue = msgInput ? msgInput.value.trim() : '';

            var okName = nameValue.length >= 2;
            var okEmail = emailRe.test(emailValue);
            var okMsg = msgValue.length >= 10;
            setFieldInvalid('f-name', !okName);
            setFieldInvalid('f-email', !okEmail);
            setFieldInvalid('f-message', !okMsg);
            if (!okName || !okEmail || !okMsg) {
                (!okName ? nameInput : !okEmail ? emailInput : msgInput).focus();
                return;
            }

            if (isDisposableEmail(emailValue)) {
                setFieldInvalid('f-email', true);
                showFormStatus('Please use a permanent email address.', 'error');
                emailInput.focus();
                return;
            }

            showFormStatus('Checking email address...');
            var domainValid = await verifyEmailDomain(emailValue);
            if (!domainValid) {
                setFieldInvalid('f-email', true);
                showFormStatus("That email domain doesn't appear to accept mail.", 'error');
                emailInput.focus();
                return;
            }

            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Sending...';
            showFormStatus('');

            try {
                var formData = new FormData(form);
                var response = await fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: { 'Accept': 'application/json' },
                    body: formData
                });
                var result = await response.json();

                if (result.success) {
                    lastSubmitTime = Date.now();
                    showFormStatus("Message sent. I'll get back to you soon.", 'success');
                    form.reset();
                    if (typeof hcaptcha !== 'undefined') hcaptcha.reset();
                } else {
                    showFormStatus("Couldn't send your message. Please try again.", 'error');
                }
            } catch (error) {
                showFormStatus('Network error. Check your connection and try again.', 'error');
            }

            submitBtn.disabled = false;
            submitBtn.innerHTML = originalHtml;
        });
    }
})();
