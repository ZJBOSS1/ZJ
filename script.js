/* ZJ OS — complete application script (single file). Original execution order kept:
   1) inline classic scripts, 2) main app module, 3) feature modules. */

/* ===== inline script #1 ===== */
(() => {
    const status = document.getElementById('zj-network-status');
    const installButton = document.getElementById('zj-install-button');
    let installPrompt = null;
    const updateNetworkStatus = () => {
        if (status) status.style.display = navigator.onLine ? 'none' : 'block';
        document.documentElement.dataset.connection = navigator.onLine ? 'online' : 'offline';
    };
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    updateNetworkStatus();
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault(); installPrompt = event; if (installButton) installButton.style.display = 'block';
    });
    if (installButton) {
        installButton.addEventListener('click', async () => {
            if (!installPrompt) return;
            installPrompt.prompt();
            try { await installPrompt.userChoice; } catch (_) {}
            installPrompt = null; installButton.style.display = 'none';
        });
    }
    window.addEventListener('appinstalled', () => {
        if (installButton) installButton.style.display = 'none'; installPrompt = null;
        if (typeof toast === 'function') toast('ZJ OS installed successfully.', 'success');
    });
    if ('serviceWorker' in navigator && window.isSecureContext) {
        window.addEventListener('load', async () => {
            try {
                const swUrl = new URL('./sw.js', location.href);
                const check = await fetch(swUrl.href, { cache: 'no-store' });
                const mime = (check.headers.get('content-type') || '').toLowerCase();
                const isJavaScript = /(?:text|application)\/(?:java|ecma)script/.test(mime);
                if (!check.ok || !isJavaScript) {
                    console.info('zj-os: offline caching is unavailable here because ./sw.js is missing or is not served as JavaScript.');
                    return;
                }
                await navigator.serviceWorker.register(swUrl.href);
            } catch (error) {
                console.info('zj-os: service worker was not registered; the app can still run online.', error);
            }
        }, { once: true });
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.documentElement.dataset.reducedMotion = 'true';
    }
})();

/* ===== inline script #2 ===== */
(function missedBindings() {
    document.addEventListener('keydown', (event) => {
        const t = event.target;
        const typing = t && (t.matches?.('input, textarea, select') || t.isContentEditable);
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j' && !typing) {
            event.preventDefault();
            window.openAssistant?.();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== '?') return;
        const t = event.target;
        if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return;
        window.toast?.('Ctrl+K: Search · Ctrl+J: Assistant · G then T/N/W/C/H/P: Tabs · ?: Help', 'info');
    });

    document.addEventListener('keydown', (event) => {
        const onCalc = document.getElementById('tab-calculator')?.classList.contains('active')
            || document.getElementById('tab-dashboard')?.classList.contains('active');
        if (!onCalc) return;
        const t = event.target;
        if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return;
        if (/^[0-9.+\-*/()]$/.test(event.key)) { event.preventDefault(); window.calcInput?.(event.key); }
        else if (event.key === 'Enter') { event.preventDefault(); window.calcInput?.('='); }
        else if (event.key === 'Backspace') { event.preventDefault(); window.calcInput?.('DEL'); }
        else if (event.key === 'Escape') { event.preventDefault(); window.calcInput?.('AC'); }
    });

    document.addEventListener('DOMContentLoaded', () => {
        const A = window.__zj_app;
        const S = window.__zj_save;
        const sound = document.getElementById('toggle-sound');
        if (sound && A && S) {
            sound.checked = !!A.sound;
            sound.addEventListener('change', (e) => { A.sound = e.target.checked; S(); });
        }
        ['timer-h', 'timer-m', 'timer-s'].forEach((id) => {
            document.getElementById(id)?.addEventListener('input', () => { if (!A?.timerRunning) window.updateTimerDisplay?.(); });
        });
        ['pwd-length', 'pwd-upper', 'pwd-lower', 'pwd-num', 'pwd-sym', 'pwd-ambiguous', 'pwd-no-repeat'].forEach((id) => {
            document.getElementById(id)?.addEventListener('input', () => {
                const out = document.getElementById('pwd-output');
                const text = out?.textContent || '';
                if (text && text !== 'Click "Generate"' && text !== 'Select options') window.generatePassword?.();
            });
        });
    });

    (function battery() {
        function update() {
            if (!navigator.getBattery) return;
            navigator.getBattery().then((b) => {
                const el = document.getElementById('sys-battery');
                if (el) el.textContent = Math.round(b.level * 100) + '%';
            }).catch(() => {});
        }
        update();
        setInterval(update, 5000);
    })();
})();

/* ===== inline script #3 ===== */
(function () {
    'use strict';
    const root = document.documentElement;
    // Do not hardcode theme here; it should be read from state.
    // root.setAttribute('data-theme', 'gold');
    // root.setAttribute('data-mode', 'dark');

    const finePointer = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (finePointer && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.addEventListener('pointermove', function (event) {
            const area = document.querySelector('.content-area');
            if (!area) return;
            area.style.setProperty('--pointer-x', (event.clientX / Math.max(innerWidth, 1) * 100) + '%');
            area.style.setProperty('--pointer-y', (event.clientY / Math.max(innerHeight, 1) * 100) + '%');
        }, { passive: true });
    }

    document.addEventListener('click', function (event) {
        const target = event.target.closest('.btn,.btn-icon,.dashboard-action,.nav-item,.calc-btn');
        if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const rect = target.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'zj-ui-ripple';
        ripple.style.left = (event.clientX - rect.left) + 'px';
        ripple.style.top = (event.clientY - rect.top) + 'px';
        target.appendChild(ripple);
        window.setTimeout(function () { ripple.remove(); }, 650);
    }, { passive: true });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    function syncMotion() { root.classList.toggle('zj-reduced-motion', motionQuery.matches); }
    syncMotion();
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', syncMotion);
})();

/* ===== inline script #4 id=zj-dashboard-live-data ===== */
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id);
    const setText = (id, value) => { const el = $(id); if (el) el.textContent = String(value); };
    const setWidth = (id, value) => { const el = $(id); if (el) el.style.width = Math.max(0, Math.min(100, Number(value) || 0)) + '%'; };
    const setStatWidth = (id, value) => {
        const fill = $(id);
        if (!fill) return;
        const width = Math.max(0, Math.min(100, Number(value) || 0));
        const card = fill.closest('.zj-stat-card');
        const track = fill.closest('.zj-stat-track');
        const glow = card ? (getComputedStyle(card).getPropertyValue('--stat-glow').trim() || 'rgba(14,165,233,.45)') : 'rgba(14,165,233,.45)';
        fill.style.setProperty('display', 'block', 'important');
        fill.style.setProperty('height', '100%', 'important');
        fill.style.setProperty('width', width + '%', 'important');
        fill.style.setProperty('min-width', width > 0 ? '2px' : '0', 'important');
        if (track) {
            if (width > 0) {
                fill.style.setProperty('background', 'linear-gradient(90deg, var(--stat-color), var(--stat-end))', 'important');
                fill.style.setProperty('box-shadow', '0 0 8px ' + glow + ', 0 0 18px ' + glow, 'important');
                fill.style.setProperty('filter', 'brightness(1.25) saturate(1.3)', 'important');
                track.style.setProperty('border', '1px solid ' + glow, 'important');
                track.style.setProperty('box-shadow', 'inset 0 0 8px ' + glow + ', 0 0 12px ' + glow, 'important');
            } else {
                fill.style.removeProperty('background');
                fill.style.removeProperty('box-shadow');
                fill.style.removeProperty('filter');
                track.style.removeProperty('border');
                track.style.removeProperty('box-shadow');
            }
        }
    };
    const dailyQuotes = [
        'Small steps, repeated daily, create remarkable change.',
        'Your future is shaped by what you do today.',
        'Focus on progress, not perfection.',
        'Discipline is choosing what matters most over what feels easiest.',
        'Start where you are. Use what you have. Do what you can.',
        'A clear plan turns ambition into action.',
        'Consistency makes ordinary effort extraordinary.',
        'Make today useful, and tomorrow becomes stronger.',
        'The secret of getting ahead is getting started.',
        'You do not need more time. You need a clear priority.',
        'Great things are built one focused session at a time.',
        'Protect your attention. It creates your direction.',
        'Every finished task is a promise kept to yourself.',
        'Dream boldly, plan carefully, act consistently.',
        'A little better every day adds up to a lot.',
        'Do the work today that your future self will thank you for.',
        'Clarity comes from taking the next step.',
        'Turn your goals into habits, and habits into results.',
        'Your pace is yours. Keep moving forward.',
        'Begin with purpose. Continue with patience.',
        'The best way to make progress is to keep showing up.',
        'Less distraction. More intention. Better results.',
        'Build a routine that makes your goals easier to reach.',
        'Action is the bridge between plans and results.',
        'Use your energy on what you can influence.',
        'One meaningful action can change the direction of a day.',
        'Stay curious, stay focused, keep improving.',
        'Success grows where preparation meets opportunity.',
        'Make room for deep work and meaningful rest.',
        'Your next chapter starts with the next decision.'
    ];
    let quoteDay = '';
    function updateDailyQuote(force) {
        const now = new Date();
        const dayKey = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
        if (!force && dayKey === quoteDay) return;
        quoteDay = dayKey;
        const start = new Date(now.getFullYear(),0,0);
        const dayOfYear = Math.floor((new Date(now.getFullYear(),now.getMonth(),now.getDate()) - start) / 86400000);
        const index = ((dayOfYear + now.getFullYear()) % dailyQuotes.length);
        const quote = $('zj-daily-quote');
        const label = $('zj-daily-quote-date');
        if (quote) {
            quote.classList.add('quote-changing');
            window.setTimeout(() => {
                quote.textContent = dailyQuotes[index];
                quote.classList.remove('quote-changing');
            }, 260);
        }
        if (label) label.textContent = 'QUOTE OF THE DAY  ·  ' + now.toLocaleDateString(undefined,{month:'long',day:'numeric'}).toUpperCase();
    }
    const safeDate = (value) => {
        if (!value) return '';
        const d = new Date(value.length === 10 ? value + 'T12:00:00' : value);
        return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, {month:'short',day:'numeric'});
    };
    function clock() {
        const now = new Date();
        const date = $('zj-dashboard-date');
        const time = $('zj-dashboard-clock');
        if (date) date.textContent = now.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',year:'numeric'});
        if (time) {
            const parts = now.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',hour12:true}).split(' ');
            time.innerHTML = '';
            time.append(document.createTextNode(parts[0] || ''));
            const small = document.createElement('small'); small.textContent = ' ' + (parts[1] || '');
            time.appendChild(small);
        }
    }
    function appData() {
        const app = window.App || window.__zj_app || {};
        const todos = Array.isArray(app.todos) ? app.todos : [];
        const notes = Array.isArray(app.notes) ? app.notes : [];
        const habits = Array.isArray(app.habits) ? app.habits : [];
        const done = todos.filter(t => !!t.done).length;
        const pct = todos.length ? Math.round(done / todos.length * 100) : 0;
        const focus = Number(app.pomoSessions || 0);
        setText('zj-stat-tasks', todos.length);
        setText('zj-stat-done', done);
        setText('zj-stat-notes', notes.length);
        setText('zj-stat-habits', habits.length);
        setText('zj-stat-tasks-foot', todos.length ? (todos.length - done) + ' still to do' : 'Add your first task');
        setText('zj-stat-done-foot', pct + '% of your tasks completed');
        setText('zj-stat-habits-foot', habits.length ? 'Habits in your tracker' : 'Start building a routine');
        setStatWidth('zj-stat-tasks-bar', todos.length ? 100 : 0);
        setStatWidth('zj-stat-done-bar', pct);
        setStatWidth('zj-stat-notes-bar', notes.length ? Math.min(100, notes.length * 5 + 5) : 0);
        setStatWidth('zj-stat-habits-bar', habits.length ? 100 : 0);
        const habitFill = $('zj-stat-habits-bar');
        const habitTrack = habitFill?.closest('.zj-stat-track');
        if (habitFill && habitTrack && habits.length > 0) {
            const habitGlow = 'rgba(20, 184, 166, .65)';
            habitFill.style.setProperty('display', 'block', 'important');
            habitFill.style.setProperty('visibility', 'visible', 'important');
            habitFill.style.setProperty('opacity', '1', 'important');
            habitFill.style.setProperty('width', '100%', 'important');
            habitFill.style.setProperty('background', 'linear-gradient(90deg, #0d9488, #2dd4bf)', 'important');
            habitFill.style.setProperty('box-shadow', '0 0 8px ' + habitGlow + ', 0 0 18px ' + habitGlow, 'important');
            habitTrack.style.setProperty('border-color', habitGlow, 'important');
            habitTrack.style.setProperty('box-shadow', 'inset 0 0 8px ' + habitGlow + ', 0 0 12px ' + habitGlow, 'important');
        }
        setText('zj-ring-tasks', pct + '%');
        setText('zj-ring-habits', habits.length);
        setText('zj-ring-notes', notes.length);
        setText('zj-ring-focus', focus);
        const taskRing = document.querySelector('.ring-cyan'); if (taskRing) taskRing.style.setProperty('--ring-progress', pct + '%');
        const habitRing = document.querySelector('.ring-teal'); if (habitRing) habitRing.style.setProperty('--ring-progress', Math.min(100,habits.length*10) + '%');
        const noteRing = document.querySelector('.ring-gold'); if (noteRing) noteRing.style.setProperty('--ring-progress', Math.min(100,notes.length*5) + '%');
        const focusRing = document.querySelector('.ring-purple'); if (focusRing) focusRing.style.setProperty('--ring-progress', Math.min(100,focus*10) + '%');
        setWidth('zj-progress-tasks', pct); setText('zj-progress-tasks-label', pct + '%');
        setWidth('zj-progress-notes', Math.min(100,notes.length*10)); setText('zj-progress-notes-label', notes.length);
        setWidth('zj-progress-habits', Math.min(100,habits.length*10)); setText('zj-progress-habits-label', habits.length);
        setWidth('zj-progress-focus', Math.min(100,focus*10)); setText('zj-progress-focus-label', focus);

        const upcoming = $('zj-dashboard-upcoming');
        if (upcoming) {
            upcoming.replaceChildren();
            const pending = todos.filter(t => !t.done).sort((a,b) => {
                const da = a.due ? new Date(a.due).getTime() : Infinity;
                const db = b.due ? new Date(b.due).getTime() : Infinity;
                return da-db;
            }).slice(0,5);
            if (!pending.length) {
                const empty = document.createElement('div'); empty.className='zj-rail-empty'; empty.textContent='No pending tasks. Add a task to see it here.'; upcoming.appendChild(empty);
            } else pending.forEach(task => {
                const row = document.createElement('div'); row.className='zj-upcoming-item';
                row.dataset.dashboardGo = 'todo';
                row.setAttribute('role', 'button'); row.setAttribute('tabindex', '0');
                row.setAttribute('aria-label', 'Open tasks');
                const dot = document.createElement('i'); dot.className='zj-task-dot ' + (task.priority==='high'?'high':task.priority==='low'?'low':'');
                const copy = document.createElement('div'); copy.className='zj-upcoming-copy';
                const title = document.createElement('b'); title.textContent=task.text || 'Untitled task';
                const meta = document.createElement('small'); meta.textContent=(task.priority || 'medium') + (task.due ? ' · ' + safeDate(task.due) : ' priority');
                copy.append(title,meta);
                const open = document.createElement('button'); open.className='zj-item-open'; open.type='button'; open.setAttribute('aria-label','Open tasks'); open.innerHTML='<i data-lucide="chevron-right"></i>'; open.addEventListener('click',()=>window.switchTab?.('todo'));
                row.append(dot,copy,open); upcoming.appendChild(row);
            });
        }
        const recent = $('zj-dashboard-recent');
        if (recent) {
            recent.replaceChildren();
            const latest = notes.slice().sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)).slice(0,4);
            if (!latest.length) {
                const empty = document.createElement('div'); empty.className='zj-rail-empty'; empty.textContent='No notes yet. Capture your first idea above.'; recent.appendChild(empty);
            } else latest.forEach(note => {
                const row=document.createElement('div');row.className='zj-recent-item';
                row.dataset.dashboardGo = 'notes';
                if (note.id != null) row.dataset.noteId = String(note.id);
                row.setAttribute('role', 'button'); row.setAttribute('tabindex', '0');
                row.setAttribute('aria-label', 'Open note ' + (note.title || 'Untitled note'));
                const icon=document.createElement('span');icon.className='zj-recent-icon';icon.innerHTML='<i data-lucide="file-text"></i>';
                const copy=document.createElement('div');copy.className='zj-recent-copy';
                const title=document.createElement('b');title.textContent=note.title||'Untitled note';
                const meta=document.createElement('small');meta.textContent=safeDate(note.createdAt)||'Saved note';
                copy.append(title,meta);row.append(icon,copy);recent.appendChild(row);
            });
        }
        if (window.lucide?.createIcons) window.lucide.createIcons();
    }
    window.zjDashboardSaveQuickNote = function () {
        const field = $('zj-dashboard-quick-note');
        const content = (field?.value || '').trim();
        if (!content) { window.toast?.('Write a note first','warning'); field?.focus(); return; }
        if (typeof window.openNoteDialog !== 'function' || typeof window.saveNote !== 'function') {
            window.toast?.('Open Notes to save this item','warning'); window.switchTab?.('notes'); return;
        }
        window.openNoteDialog();
        const title = $('note-title'), body = $('note-content');
        if (title) title.value = content.split(/\r?\n/)[0].slice(0,80) || 'Quick note';
        if (body) body.value = content;
        window.saveNote();
        if (field) field.value = '';
        appData();
    };
    function bindDashboardNavigation() {
        const dashboard = $('tab-dashboard');
        if (!dashboard || dashboard.dataset.navigationBound === '1') return;
        dashboard.dataset.navigationBound = '1';
        const activate = (el) => {
            const tab = el?.dataset.dashboardTab;
            if (!tab) return;
            window.switchTab?.(tab);
        };
        const bindCard = (el, tab) => {
            if (!el || el.dataset.dashboardBound === '1') return;
            el.dataset.dashboardBound = '1'; el.dataset.dashboardTab = tab;
            el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
            el.setAttribute('aria-label', 'Open ' + ({todo:'Tasks',notes:'Notes',habits:'Habits',pomodoro:'Focus'}[tab] || tab));
            el.addEventListener('click', () => activate(el));
            el.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(el); }
            });
        };
        const statTabs = ['todo', 'todo', 'notes', 'habits'];
        dashboard.querySelectorAll('.zj-stat-card').forEach((el, index) => bindCard(el, statTabs[index] || 'dashboard'));
        const ringTabs = ['todo', 'habits', 'notes', 'pomodoro'];
        dashboard.querySelectorAll('.zj-ring-wrap').forEach((el, index) => bindCard(el, ringTabs[index] || 'dashboard'));
        const bindTitle = (el, tab, label) => {
            if (!el || el.dataset.dashboardTitleBound === '1') return;
            el.dataset.dashboardTitleBound = '1'; el.dataset.dashboardTab = tab;
            el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
            el.setAttribute('aria-label', 'Open ' + label);
            el.style.cursor = 'pointer';
            el.addEventListener('click', () => window.switchTab?.(tab));
            el.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); window.switchTab?.(tab); }
            });
        };
        dashboard.querySelectorAll('.zj-progress-item').forEach((el, index) => bindTitle(el, ['todo', 'notes', 'habits', 'pomodoro'][index], ['Tasks', 'Notes', 'Habits', 'Focus'][index]));
        const railPanels = dashboard.querySelectorAll('.zj-dashboard-rail .zj-rail-panel');
        bindTitle(railPanels[0]?.querySelector('.zj-panel-heading h2'), 'todo', 'Tasks');
        bindTitle(railPanels[1]?.querySelector('.zj-panel-heading h2'), 'notes', 'Notes');
        bindTitle(railPanels[2]?.querySelector('.zj-panel-heading h2'), 'notes', 'Notes');
        bindTitle(dashboard.querySelector('.zj-rail-quote'), 'habits', 'Habits');
        const openDashboardItem = (el) => {
            const tab = el?.dataset.dashboardGo;
            if (!tab) return;
            window.switchTab?.(tab);
            if (tab === 'notes' && el.dataset.noteId && typeof window.editNote === 'function') {
                setTimeout(() => window.editNote(el.dataset.noteId), 120);
            }
        };
        const handleItem = (event) => {
            const el = event.target.closest?.('[data-dashboard-go]');
            if (!el || !dashboard.contains(el)) return;
            if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
            if (event.type === 'keydown') event.preventDefault();
            openDashboardItem(el);
        };
        dashboard.addEventListener('click', handleItem);
        dashboard.addEventListener('keydown', handleItem);
    }
    function installDashboardTileGlow() {
        if (document.getElementById('zj-dashboard-tile-glow')) return;
        const style = document.createElement('style');
        style.id = 'zj-dashboard-tile-glow';
        style.textContent = `
            .zj-quick-tile {
                position: relative;
                overflow: hidden;
                isolation: isolate;
                transition: transform .25s ease, border-color .25s ease, background .25s ease, box-shadow .25s ease, filter .25s ease;
            }
            .zj-quick-tile::after {
                content: '';
                position: absolute;
                inset: 0;
                pointer-events: none;
                border-radius: inherit;
                background: radial-gradient(circle at 50% 18%, rgba(var(--rgb-primary), .22), transparent 62%);
                opacity: 0;
                transition: opacity .25s ease;
                z-index: -1;
            }
            .zj-quick-tile:hover,
            .zj-quick-tile:focus-visible,
            .zj-quick-tile:active {
                border-color: var(--color-primary) !important;
                box-shadow: 0 10px 25px rgba(var(--rgb-secondary), .2), 0 0 24px rgba(var(--rgb-primary), .34), inset 0 0 18px rgba(var(--rgb-primary), .08) !important;
                filter: brightness(1.08);
            }
            .zj-quick-tile:hover::after,
            .zj-quick-tile:focus-visible::after,
            .zj-quick-tile:active::after { opacity: 1; }
            .zj-quick-tile:hover .zj-quick-icon,
            .zj-quick-tile:focus-visible .zj-quick-icon,
            .zj-quick-tile:active .zj-quick-icon {
                box-shadow: 0 0 24px rgba(var(--rgb-primary), .38) !important;
            }
            .zj-stat-track {
                position: relative;
                width: 100%;
                max-width: 150px;
                height: 8px !important;
                min-height: 8px;
                max-height: 8px;
                margin-right: auto;
                box-sizing: border-box;
                border: 1px solid rgba(var(--rgb-surface), .35);
                box-shadow: none;
            }
            .zj-stat-track span {
                min-width: 0;
                width: 0;
                height: 100% !important;
                max-height: 100%;
                max-width: 100%;
                box-sizing: border-box;
                box-shadow: 0 0 7px var(--stat-glow), 0 0 15px var(--stat-glow) !important;
                filter: saturate(1.2) brightness(1.12);
            }
            .zj-stat-card:hover .zj-stat-track,
            .zj-stat-card:focus-within .zj-stat-track {
                border-color: rgba(var(--rgb-surface), .35);
                box-shadow: none;
            }
            @media (prefers-reduced-motion: reduce) {
                .zj-quick-tile { transition: none !important; }
            }
        `;
        document.head.appendChild(style);
    }
    function refresh() { clock(); updateDailyQuote(false); appData(); }
    document.addEventListener('DOMContentLoaded', () => { installDashboardTileGlow(); bindDashboardNavigation(); refresh(); }, { once: true });
    if (document.readyState !== 'loading') { installDashboardTileGlow(); bindDashboardNavigation(); }
    window.addEventListener('load', refresh);
    window.addEventListener('zj:tab-change', (e)=>{ if(e.detail?.tab==='dashboard') refresh(); });
    window.addEventListener('zj:sync', (e)=>{ if(e.detail?.key === 'habits') appData(); });
    document.addEventListener('click', (e)=>{ if(e.target.closest('.nav-item,[data-tab],.zj-quick-tile')) setTimeout(appData,80); });
    setInterval(refresh, 15000);
    clock();
    updateDailyQuote(true);
})();

window.addEventListener('online', () => { try { toast('Connection restored','success'); } catch (_) {} });

/* ===== inline script #5 id=zj-practical-upgrades ===== */
(function(){
'use strict';
const $ = (id)=>document.getElementById(id);
const safe = (s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('zj_pro_'+k));return v??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem('zj_pro_'+k,JSON.stringify(v));return true}catch(e){console.error(e);return false}};
const notify=(m)=>{if(typeof window.toast==='function')window.toast(m,'info');else alert(m)};
const panel=(title,sub,body)=>`<div class="zj-upgrade-panel"><div class="zj-upgrade-head"><div><div class="zj-upgrade-title">${title}</div><div class="zj-upgrade-sub">${sub}</div></div></div>${body}</div>`;

function initCalendarPlus(){
 const root=$('tab-calendar'); if(!root||$('zj-calendar-plus'))return;
 const host=document.createElement('div');host.id='zj-calendar-plus';
 host.innerHTML=panel('Events & calendar connections','Events are saved locally. Import/export standard .ics files, or send an event to Google Calendar.',`
 <div class="zj-upgrade-grid">
  <input class="zj-upgrade-field" id="zj-event-title" placeholder="Event title">
  <input class="zj-upgrade-field" id="zj-event-date" type="date">
  <input class="zj-upgrade-field" id="zj-event-time" type="time" value="09:00">
  <input class="zj-upgrade-field" id="zj-event-end" type="time" value="10:00">
 </div>
 <textarea class="zj-upgrade-field" id="zj-event-notes" rows="2" placeholder="Notes or location" style="margin-top:8px"></textarea>
 <div class="zj-upgrade-actions" style="margin-top:9px">
  <button class="zj-upgrade-btn" id="zj-event-add">＋ Add event</button>
  <button class="zj-upgrade-btn" id="zj-ics-export">Export .ics</button>
  <button class="zj-upgrade-btn" id="zj-ics-import">Import .ics</button>
  <input type="file" id="zj-ics-file" accept=".ics,text/calendar" hidden>
 </div><div class="zj-upgrade-muted" style="margin-top:9px">Google Calendar: use the Google button on an event to open its prefilled event page. Automatic two-way sync is not active until Google OAuth credentials and redirect URL are configured.</div>
 <div id="zj-events-list"></div>`);
 root.appendChild(host);
 $('zj-event-date').value=new Date().toISOString().slice(0,10);
 const events=()=>read('calendar_events',[]);
 const render=()=>{
  const list=$('zj-events-list');if(!list)return;
  const rows=events().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  list.innerHTML=rows.length?rows.map(e=>`<div class="zj-event-row"><div style="min-width:0"><div style="font-size:12px;font-weight:700;color:var(--color-text-primary)">${safe(e.title)}</div><div class="zj-upgrade-muted">${safe(e.date)} · ${safe(e.time)}${e.notes?' · '+safe(e.notes):''}</div></div><div class="zj-upgrade-actions"><button class="zj-upgrade-btn" data-gcal="${safe(e.id)}">Google</button><button class="zj-upgrade-btn" data-del-event="${safe(e.id)}">Delete</button></div></div>`).join(''):'<div class="zj-upgrade-muted">No events yet. Add your first event above.</div>';
 };
 $('zj-event-add').onclick=()=>{
  const title=$('zj-event-title').value.trim(),date=$('zj-event-date').value,time=$('zj-event-time').value,end=$('zj-event-end').value;
  if(!title||!date||!time||!end)return notify('Enter a title, date, start time and end time.');
  if(end<=time)return notify('End time must be later than start time.');
  const arr=events();arr.push({id:crypto.randomUUID?.()||String(Date.now()),title,date,time,end,notes:$('zj-event-notes').value.trim()});write('calendar_events',arr);
  $('zj-event-title').value='';$('zj-event-notes').value='';render();notify('Event saved on this device.');
 };
 $('zj-events-list').addEventListener('click',e=>{
  const g=e.target.closest('[data-gcal]'),d=e.target.closest('[data-del-event]');
  if(g){const ev=events().find(x=>x.id===g.dataset.gcal);if(!ev)return;const start=ev.date.replaceAll('-','')+'T'+ev.time.replace(':','')+'00';const end=ev.date.replaceAll('-','')+'T'+ev.end.replace(':','')+'00';const url=new URL('https://calendar.google.com/calendar/render');url.searchParams.set('action','TEMPLATE');url.searchParams.set('text',ev.title);url.searchParams.set('dates',start+'/'+end);url.searchParams.set('details',ev.notes||'');window.open(url.toString(),'_blank','noopener');}
  if(d){write('calendar_events',events().filter(x=>x.id!==d.dataset.delEvent));render();}
 });
 const icsDate=(date,time)=>date.replaceAll('-','')+'T'+time.replace(':','')+'00';
 $('zj-ics-export').onclick=()=>{
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ZJ OS//Calendar//EN'];
  events().forEach(e=>{lines.push('BEGIN:VEVENT','UID:'+e.id+'@zjos','DTSTART:'+icsDate(e.date,e.time),'DTEND:'+icsDate(e.date,e.end),'SUMMARY:'+String(e.title).replace(/[\\,;]/g,'\\$&'),'DESCRIPTION:'+String(e.notes||'').replace(/\n/g,'\\n'),'END:VEVENT')});
  lines.push('END:VCALENDAR');const blob=new Blob([lines.join('\r\n')],{type:'text/calendar'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='zj-os-calendar.ics';a.click();URL.revokeObjectURL(a.href);
 };
 $('zj-ics-import').onclick=()=>$('zj-ics-file').click();
 $('zj-ics-file').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;const raw=await file.text();const chunks=raw.split(/BEGIN:VEVENT/i).slice(1);const arr=events();
  for(const chunk of chunks){const get=(key)=>{const m=chunk.match(new RegExp('(?:^|\\n)'+key+'[^:]*:([^\\r\\n]+)','i'));return m?.[1]?.trim()||''};const dt=get('DTSTART').replace(/[^0-9T]/g,'');const de=get('DTEND').replace(/[^0-9T]/g,'');const date=dt.slice(0,8);if(date.length!==8)continue;const fmt=x=>x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6,8);arr.push({id:crypto.randomUUID?.()||String(Date.now()+arr.length),title:get('SUMMARY').replace(/\\,/g,','),date:fmt(date),time:dt.slice(9,13).replace(/(..)(..)/,'$1:$2')||'09:00',end:de.slice(9,13).replace(/(..)(..)/,'$1:$2')||'10:00',notes:get('DESCRIPTION')});}
  write('calendar_events',arr);render();notify('Calendar file imported.');e.target.value='';
 };
 render();
}

async function loadAQI(){
 const root=$('tab-weather');if(!root)return;
 const target=root.querySelector('.card');if(!target)return;
 let card=$('zj-aqi-card');
 if(!card){
  card=document.createElement('div');card.id='zj-aqi-card';card.className='zj-upgrade-panel';card.innerHTML='<div class="zj-upgrade-head"><div><div class="zj-upgrade-title">Air quality</div><div class="zj-upgrade-sub" id="zj-aqi-status">Waiting for weather location…</div></div><div style="font-size:24px;font-weight:800;color:var(--color-accent-text)" id="zj-aqi-value">--</div></div><div class="zj-upgrade-muted" id="zj-aqi-desc">US AQI and PM2.5 readings are provided by Open-Meteo.</div>';
  target.appendChild(card);
 }
 try{
  $('zj-aqi-status').textContent='Finding weather location…';
  const selected=window.zjWeatherPlaceSelections?.full||window.zjWeatherPlaceSelections?.widget;
  const query=$('weather-full-input')?.value?.trim()||'Hyderabad';let latitude,longitude;
  if(selected&&Number.isFinite(Number(selected.latitude))&&Number.isFinite(Number(selected.longitude))){
   latitude=Number(selected.latitude);longitude=Number(selected.longitude);
  }else{
   const coords=query.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
   if(coords){latitude=Number(coords[1]);longitude=Number(coords[2]);}else{
    const geo=new URL('https://geocoding-api.open-meteo.com/v1/search');geo.search=new URLSearchParams({name:query,count:'5',language:'en',format:'json'}).toString();
    const gr=await fetch(geo);if(!gr.ok)throw Error('Location lookup failed');const gj=await gr.json();const matches=Array.isArray(gj.results)?gj.results:[];matches.sort((a,b)=>(b.population||0)-(a.population||0));const place=matches[0];if(!place)throw Error('Location not found');latitude=place.latitude;longitude=place.longitude;
   }
  }
  $('zj-aqi-status').textContent='Updating…';
  const u=new URL('https://air-quality-api.open-meteo.com/v1/air-quality');u.search=new URLSearchParams({latitude,longitude,current:'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',timezone:'auto'}).toString();
  const r=await fetch(u);if(!r.ok)throw Error('AQI service unavailable');const j=await r.json();const c=j.current||{};const aqi=Number(c.us_aqi);
  $('zj-aqi-value').textContent=Number.isFinite(aqi)?String(Math.round(aqi)):'--';
  const level=!Number.isFinite(aqi)?'Unavailable':aqi<=50?'Good':aqi<=100?'Moderate':aqi<=150?'Unhealthy for sensitive groups':aqi<=200?'Unhealthy':aqi<=300?'Very unhealthy':'Hazardous';
  $('zj-aqi-status').textContent=level+' · US AQI';$('zj-aqi-desc').textContent='PM2.5 '+(c.pm2_5??'--')+' µg/m³ · PM10 '+(c.pm10??'--')+' µg/m³. AQI categories are indicative, not medical advice.';
 }catch(err){$('zj-aqi-status').textContent='Could not load AQI. Refresh after loading a weather location.';}
}
window.addEventListener('zj:tab-change',e=>{if(e.detail?.tab==='weather')loadAQI()});
window.addEventListener('zj:weather-updated',loadAQI);

function initHabitYear(){
 const root=$('tab-habits');if(!root||$('zj-habit-year'))return;
 const el=document.createElement('div');el.id='zj-habit-year';el.className='zj-upgrade-panel';
 el.innerHTML='<div class="zj-upgrade-head"><div><div class="zj-upgrade-title">Year at a glance</div><div class="zj-upgrade-sub">Daily completions across all habits · last 365 days</div></div><span class="zj-upgrade-muted" id="zj-heat-total"></span></div><div class="zj-heatmap" id="zj-heatmap"></div><div class="zj-upgrade-muted" style="margin-top:8px">Darker squares indicate more habits completed that day. Keep checking in to build your history.</div>';
 root.querySelector('.card')?.appendChild(el);renderHabitYear();
}
function renderHabitYear(){
 const map=$('zj-heatmap');if(!map)return;const counts=new Map();let total=0;
 (window.App?.habits||window.__zj_app?.habits||[]).forEach(h=>(Array.isArray(h.history)?h.history:[]).forEach(d=>{const key=typeof d==='string'?d:(d?.date||d?.day||'');if(/^\d{4}-\d{2}-\d{2}$/.test(key)){counts.set(key,(counts.get(key)||0)+1);total++;}}));
 const today=new Date();const start=new Date(today);start.setDate(today.getDate()-364);map.replaceChildren();
 for(let i=0;i<365;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const n=counts.get(key)||0;const cell=document.createElement('span');cell.className='zj-heat';cell.dataset.level=n?String(Math.min(4,Math.ceil(n/Math.max(1,(window.App?.habits||window.__zj_app?.habits||[]).length)*4))):'0';cell.title=key+': '+n+' completions';map.appendChild(cell);}
 const t=$('zj-heat-total');if(t)t.textContent=total+' recorded check-ins';
}

let vaultKey=null,vaultItems=[];
async function deriveVaultKey(pass,salt){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function initVault(){
 const root=$('tab-password');if(!root||$('zj-vault'))return;
 const el=document.createElement('div');el.id='zj-vault';el.className='zj-upgrade-panel';
 el.innerHTML='<div class="zj-upgrade-head"><div><div class="zj-upgrade-title">Encrypted password vault</div><div class="zj-upgrade-sub">Local AES-256-GCM encryption. Your master passphrase cannot be recovered.</div></div><span class="zj-upgrade-muted" id="zj-vault-state">Locked</span></div><div id="zj-vault-lock"><input class="zj-upgrade-field" id="zj-vault-master" type="password" autocomplete="new-password" placeholder="Create or enter master passphrase (12+ characters)"><button class="zj-upgrade-btn" id="zj-vault-unlock" style="margin-top:8px">Create / unlock vault</button></div><div id="zj-vault-content" hidden><div class="zj-upgrade-grid"><input class="zj-upgrade-field" id="zj-vault-site" placeholder="Website or service"><input class="zj-upgrade-field" id="zj-vault-user" placeholder="Username or email"><input class="zj-upgrade-field" id="zj-vault-pass" type="password" placeholder="Password"><input class="zj-upgrade-field" id="zj-vault-note" placeholder="Optional note"></div><div class="zj-upgrade-actions" style="margin-top:8px"><button class="zj-upgrade-btn" id="zj-vault-save">＋ Save credential</button><button class="zj-upgrade-btn" id="zj-vault-lock-btn">Lock vault</button></div><div id="zj-vault-list"></div></div>';
 root.querySelector('.card')?.appendChild(el);
 $('zj-vault-unlock').onclick=async()=>{
  const pass=$('zj-vault-master').value;if(pass.length<12){notify('Use a master passphrase with at least 12 characters.');return;}
  try{
   const saved=read('vault_cipher',null);
   if(!saved){const salt=crypto.getRandomValues(new Uint8Array(16));vaultKey=await deriveVaultKey(pass,salt);const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},vaultKey,new TextEncoder().encode('[]'));write('vault_cipher',{salt:Array.from(salt),iv:Array.from(iv),data:Array.from(new Uint8Array(data))});vaultItems=[];}
   else{vaultKey=await deriveVaultKey(pass,new Uint8Array(saved.salt));const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(saved.iv)},vaultKey,new Uint8Array(saved.data));vaultItems=JSON.parse(new TextDecoder().decode(plain));}
   $('zj-vault-state').textContent='Unlocked';$('zj-vault-lock').hidden=true;$('zj-vault-content').hidden=false;renderVault();
  }catch(e){vaultKey=null;notify('Could not unlock. Check your master passphrase.');}
 };
 async function persistVault(){
  if(!vaultKey)return;const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},vaultKey,new TextEncoder().encode(JSON.stringify(vaultItems)));const old=read('vault_cipher',{});write('vault_cipher',{salt:old.salt,iv:Array.from(iv),data:Array.from(new Uint8Array(data))});
 }
 function renderVault(){
  $('zj-vault-list').innerHTML=vaultItems.length?vaultItems.map((x,i)=>`<div class="zj-vault-row"><div style="min-width:0"><div style="font-size:12px;font-weight:700;color:var(--color-text-primary)">${safe(x.site)}</div><div class="zj-upgrade-muted">${safe(x.user)}</div></div><div class="zj-upgrade-actions"><button class="zj-upgrade-btn" data-vault-copy="${i}">Copy</button><button class="zj-upgrade-btn" data-vault-del="${i}">Delete</button></div></div>`).join(''):'<div class="zj-upgrade-muted" style="margin-top:10px">No saved credentials yet.</div>';
 }
 $('zj-vault-save').onclick=async()=>{const site=$('zj-vault-site').value.trim(),user=$('zj-vault-user').value.trim(),pass=$('zj-vault-pass').value;if(!site||!pass)return notify('Website and password are required.');vaultItems.push({site,user,pass,note:$('zj-vault-note').value});await persistVault();['site','user','pass','note'].forEach(k=>$('zj-vault-'+k).value='');renderVault();};
 $('zj-vault-list').onclick=async e=>{
  const c=e.target.closest('[data-vault-copy]'),d=e.target.closest('[data-vault-del]');
  if(c){
   const value=vaultItems[+c.dataset.vaultCopy]?.pass;
   try{
    let copied=false;
    if(window.isSecureContext&&navigator.clipboard?.writeText){
     try{await navigator.clipboard.writeText(value);copied=true;}catch(_){/* use legacy fallback below */}
    }
    if(!copied){
     const area=document.createElement('textarea');
     area.value=String(value??''); area.setAttribute('readonly','');
     area.style.cssText='position:fixed;left:-9999px;top:0;opacity:0;';
     document.body.appendChild(area); area.focus(); area.select(); area.setSelectionRange(0,area.value.length);
     copied=document.execCommand('copy'); area.remove();
    }
    if(!copied)throw new Error('Clipboard unavailable');
    notify('Password copied.');
   }catch(_){notify('Clipboard permission was blocked. Select and copy the password manually if needed.');}
  }
  if(d){vaultItems.splice(+d.dataset.vaultDel,1);await persistVault();renderVault();}
 };
 $('zj-vault-lock-btn').onclick=()=>{vaultKey=null;vaultItems=[];$('zj-vault-content').hidden=true;$('zj-vault-lock').hidden=false;$('zj-vault-master').value='';$('zj-vault-state').textContent='Locked';};
}

function initWorkspaceTools(){
 const root=$('tab-notion'),editor=root?.querySelector('.notion-editor-container');if(!editor||$('zj-workspace-tools'))return;
 const tools=document.createElement('div');tools.id='zj-workspace-tools';tools.className='zj-workspace-tools';
 tools.innerHTML=['text','h1','bullet','todo','quote','code','divider','image','table'].map(t=>`<button class="zj-upgrade-btn" data-add-block="${t}">${({text:'Text',h1:'Heading',bullet:'List',todo:'Checklist',quote:'Quote',code:'Code',divider:'Divider',image:'Image URL',table:'Table'}[t])}</button>`).join('');
 editor.insertBefore(tools,editor.querySelector('#notion-blocks'));
 tools.addEventListener('click',e=>{
  const b=e.target.closest('[data-add-block]');if(!b)return;const type=b.dataset.addBlock;
  if(type==='image'){const url=prompt('Paste an HTTPS image URL');if(!url)return;if(!/^https:\/\//i.test(url))return notify('Only HTTPS image URLs are allowed.');const page=window.App?.notionPages?.find(p=>p.id===window.App.activePage);if(!page)return notify('Create or select a workspace page first.');page.blocks.push({id:crypto.randomUUID?.()||String(Date.now()),type:'image',content:url});window.save?.();window.loadActivePage?.();return;}
  if(type==='table'){const page=window.App?.notionPages?.find(p=>p.id===window.App.activePage);if(!page)return notify('Create or select a workspace page first.');page.blocks.push({id:crypto.randomUUID?.()||String(Date.now()),type:'text',content:'| Column 1 | Column 2 |\\n| --- | --- |\\n| Value | Value |'});window.save?.();window.loadActivePage?.();return;}
  window.addNotionBlock?.(type);
 });
}

function initPolish(){
 document.querySelectorAll('.tab-content').forEach(el=>{el.addEventListener('animationend',()=>el.classList.remove('zj-entering'));});
 const style=document.createElement('style');style.textContent='.tab-content.active{animation:zjSoftEnter .24s ease both}@keyframes zjSoftEnter{from{opacity:.72;transform:translateY(5px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.tab-content.active{animation:none!important}}';document.head.appendChild(style);
}
function boot(){
 initCalendarPlus();initHabitYear();initVault();initWorkspaceTools();initPolish();
 const weatherTab=$('tab-weather');if(weatherTab){const obs=new MutationObserver(()=>{const p=window.zjWeatherPlaceSelections?.full;if(p?.latitude)loadAQI()});obs.observe(weatherTab,{attributes:true,attributeFilter:['class']});}
 window.addEventListener('zj:tab-change',e=>{if(e.detail?.tab==='habits')renderHabitYear();});
 const oldRender=window.renderHabits;if(typeof oldRender==='function'&&!oldRender.__zjWrapped){const wrapped=function(){const r=oldRender.apply(this,arguments);renderHabitYear();return r};wrapped.__zjWrapped=true;window.renderHabits=wrapped;}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* ===== main app (was <script type="module">) ===== */
;(async function () {
"use strict";
console.time('zj-os boot');
setTimeout(() => {
  const p = document.getElementById('preloader');
  if (p && !p.classList.contains('hidden')) {
    p.classList.add('hidden');
    setTimeout(() => { p.style.display = 'none'; }, 500);
    console.warn('zj-os: boot timeout after 5s — check Console for the real error');
  }
}, 5000);

/* ============ js/state.js ============ */
const ZJStorage = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem('zj_' + key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) {
      console.warn('ZJStorage read error:', e);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('zj_' + key, JSON.stringify(value));
      return true;
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') {
        try { toast('ZJStorage full. Clear some data.', 'error'); } catch (_) {}
      } else {
        console.warn('ZJStorage write error:', e);
      }
      return false;
    }
  },
};

const App = {
  notes:        ZJStorage.get('notes', []),
  todos:        ZJStorage.get('todos', []),
  alarms:       ZJStorage.get('alarms', []),
  images:       ZJStorage.get('images', []),
  chats:        ZJStorage.get('chats', []),
  notionPages:  ZJStorage.get('notionPages', []),
  habits:       ZJStorage.get('habits', []),
  bookmarks:    ZJStorage.get('bookmarks', []),
  cities:       ZJStorage.get('cities', ['Hyderabad']),
  recentColors: ZJStorage.get('recentColors', []),
  activeChat:   ZJStorage.get('activeChat', null),
  activePage:   ZJStorage.get('activePage', null),
  theme:        ZJStorage.get('theme', 'gold'),
  mode:         ZJStorage.get('mode', 'dark'),
  sound:        ZJStorage.get('sound', true),
  tempUnit:     ZJStorage.get('tempUnit', 'C'),
  clock24h:     ZJStorage.get('clock24h', true),

  calcVal:     '0', calcHist: '', calcMemory: 0,
  calcLog:     ZJStorage.get('calcLog', []),
  todoFilter:  'all',

  pomoTime:    25 * 60, pomoRunning: false, pomoEnd: 0, pomoInterval: null,
  pomoDuration: 25 * 60,
  pomoSessions: ZJStorage.get('pomoSessions', 0),
  pomoLastDate: ZJStorage.get('pomoLastDate', new Date().toDateString()),

  timerRunning: false, timerInt: null, timerEnd: 0, timerTotalMs: 0,
};

const PERSISTED = [
  'notes','todos','alarms','images','chats','notionPages','habits','bookmarks',
  'cities','recentColors','activeChat','activePage','theme','mode','sound',
  'tempUnit','clock24h','calcLog','pomoSessions','pomoLastDate',
];

const channel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('zj-os') : null;
let suppressEcho = false;

function persistNow() {
  suppressEcho = true;
  for (const key of PERSISTED) {
    if (ZJStorage.set(key, App[key]) && channel) {
      try { channel.postMessage({ type: 'sync', key, value: App[key], ts: Date.now() }); } catch {}
    }
  }
  setTimeout(() => { suppressEcho = false; }, 0);
}

let saveTimer = null;
function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(persistNow, 400);
}

function saveNow() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  persistNow();
}

if (channel) {
  channel.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || msg.type !== 'sync' || suppressEcho) return;
    if (!PERSISTED.includes(msg.key)) return;
    App[msg.key] = msg.value;
    window.dispatchEvent(new CustomEvent('zj:sync', { detail: msg }));
  });
}

/* ============ js/utils.js ============ */
function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = String(s ?? '');
  return d.innerHTML;
}

function zjMarkdownEscapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function zjMarkdownSafeUrl(value) {
  const raw = String(value || '').trim();
  if (!raw || /[\u0000-\u001f\u007f]/.test(raw)) return null;
  try {
    const parsed = new URL(raw, window.location.href);
    if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) return null;
    return parsed.href;
  } catch (_) {
    return null;
  }
}

function zjMarkdownInline(value) {
  const codeTokens = [];
  const linkTokens = [];
  let source = String(value ?? '').replace(/`([^`]+)`/g, (_, code) => {
    const token = `\u0000ZJCODE${codeTokens.length}\u0000`;
    codeTokens.push('<code>' + zjMarkdownEscapeHtml(code) + '</code>');
    return token;
  });

  source = source.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  source = source.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, destination) => {
    const safeUrl = zjMarkdownSafeUrl(destination);
    if (!safeUrl) return label;
    const token = `\u0000ZJLINK${linkTokens.length}\u0000`;
    linkTokens.push('<a href="' + zjMarkdownEscapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">' + zjMarkdownInline(label) + '</a>');
    return token;
  });

  source = zjMarkdownEscapeHtml(source);
  source = source
    .replace(/\*\*(?=\S)(.+?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/__(?=\S)(.+?\S)__/g, '<strong>$1</strong>')
    .replace(/~~(?=\S)(.+?\S)~~/g, '<del>$1</del>')
    .replace(/(?<!\*)\*(?!\s)(.+?)(?<!\s)\*(?!\*)/g, '<em>$1</em>')
    .replace(/(?<!_)_(?!\s)(.+?)(?<!\s)_(?!_)/g, '<em>$1</em>');

  source = source.replace(/\u0000ZJCODE(\d+)\u0000/g, (_, index) => codeTokens[Number(index)] || '');
  return source.replace(/\u0000ZJLINK(\d+)\u0000/g, (_, index) => linkTokens[Number(index)] || '');
}

function zjMarkdownSplitTableRow(line) {
  return String(line).trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function zjMarkdownRenderBlocks(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let i = 0;

  const isListLine = (line) => /^\s*(?:[-+*]|\d+[.)])\s+/.test(line);
  const isSpecial = (line) => !line.trim() || /^\s{0,3}(#{1,6})\s+/.test(line) || /^\s{0,3}```/.test(line) || /^\s{0,3}>/.test(line) || /^\s{0,3}(?:[-*_]\s*){3,}$/.test(line) || isListLine(line);

  function renderList(start) {
    const first = lines[start];
    const baseIndent = (first.match(/^\s*/) || [''])[0].length;
    const ordered = /^\s*\d+[.)]\s+/.test(first);
    const tag = ordered ? 'ol' : 'ul';
    const items = [];
    let cursor = start;

    while (cursor < lines.length) {
      const line = lines[cursor];
      const indent = (line.match(/^\s*/) || [''])[0].length;
      const match = line.match(/^\s*(?:([-+*])|(\d+[.)]))\s+(.*)$/);
      if (!match || indent !== baseIndent || Boolean(match[2]) !== ordered) break;
      let itemText = match[3];
      cursor++;
      const continuation = [];
      while (cursor < lines.length) {
        const next = lines[cursor];
        if (!next.trim()) {
          if (cursor + 1 < lines.length && (lines[cursor + 1].match(/^\s*/) || [''])[0].length > baseIndent) {
            continuation.push(''); cursor++; continue;
          }
          break;
        }
        const nextIndent = (next.match(/^\s*/) || [''])[0].length;
        if (nextIndent <= baseIndent && isListLine(next)) break;
        if (nextIndent <= baseIndent) break;
        continuation.push(next.slice(Math.min(nextIndent, baseIndent + 2)));
        cursor++;
      }
      let nested = '';
      const nestedStart = continuation.findIndex((part) => isListLine(part));
      if (nestedStart >= 0) {
        const nestedLines = continuation.slice(nestedStart).join('\n');
        nested = zjMarkdownRenderBlocks(nestedLines);
        continuation.length = nestedStart;
      }
      const detail = continuation.join('\n').trim();
      items.push('<li>' + zjMarkdownInline(itemText) + (detail ? '<br>' + zjMarkdownRenderBlocks(detail) : '') + nested + '</li>');
    }
    return { html: '<' + tag + '>' + items.join('') + '</' + tag + '>', next: cursor };
  }

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^\s{0,3}```\s*([\w+-]*)\s*$/);
    if (fence) {
      const code = [];
      i++;
      while (i < lines.length && !/^\s{0,3}```\s*$/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      const language = fence[1] ? ' class="language-' + zjMarkdownEscapeHtml(fence[1]) + '"' : '';
      output.push('<pre><code' + language + '>' + zjMarkdownEscapeHtml(code.join('\n')) + '</code></pre>');
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      output.push('<h' + level + '>' + zjMarkdownInline(heading[2]) + '</h' + level + '>');
      i++; continue;
    }

    if (/^\s{0,3}(?:[-*_]\s*){3,}$/.test(line)) {
      output.push('<hr>'); i++; continue;
    }

    if (/^\s{0,3}>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) quote.push(lines[i++].replace(/^\s{0,3}>\s?/, ''));
      output.push('<blockquote>' + zjMarkdownRenderBlocks(quote.join('\n')) + '</blockquote>');
      continue;
    }

    if (isListLine(line)) {
      const list = renderList(i);
      output.push(list.html); i = Math.max(list.next, i + 1); continue;
    }

    if (i + 1 < lines.length && line.includes('|') && /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      const headers = zjMarkdownSplitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(zjMarkdownSplitTableRow(lines[i++]));
      output.push('<div class="zj-md-table-wrap"><table><thead><tr>' + headers.map((cell) => '<th>' + zjMarkdownInline(cell) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((row) => '<tr>' + headers.map((_, index) => '<td>' + zjMarkdownInline(row[index] || '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }

    const paragraph = [line.trim()];
    i++;
    while (i < lines.length && !isSpecial(lines[i])) paragraph.push(lines[i++].trim());
    output.push('<p>' + paragraph.map(zjMarkdownInline).join('<br>') + '</p>');
  }
  return output.join('\n');
}

function parseMd(text) {
  return zjMarkdownRenderBlocks(String(text ?? ''));
}

function downloadText(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatTime(date = new Date(), clock24h = true) {
  const h = date.getHours(), m = date.getMinutes(), s = date.getSeconds();
  if (clock24h) {
    return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
  }
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return String(h12).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0') + ' ' + ampm;
}

function createEmptyState(icon, title, subtitle) {
  return `<div class="empty-state">
    <div class="empty-icon-wrapper"><i data-lucide="${escapeHtml(icon)}"></i></div>
    <p>${escapeHtml(title)}</p>
    <small>${escapeHtml(subtitle)}</small>
  </div>`;
}

function toast(msg, type = 'info', action = null) {
  const icons = { success: 'check-circle', error: 'alert-circle', warning: 'alert-triangle', info: 'info' };
  const container = document.getElementById('toast-container');
  if (!container) return;
  if (container.children.length > 3) {
    container.removeChild(container.firstChild);
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icon = document.createElement('i'); icon.setAttribute('data-lucide', icons[type] || 'info');
  const label = document.createElement('span'); label.textContent = String(msg);
  t.append(icon, label);
  if (action && action.label) {
    const btn = document.createElement('button');
    btn.textContent = action.label;
    btn.style.cssText = 'margin-left:auto;background:transparent;border:none;color:var(--accent-electric);font-weight:700;cursor:pointer;font-size:11px;';
    btn.addEventListener('click', () => { try { action.onClick(); } finally { t.remove(); } });
    t.appendChild(btn);
  }
  container.appendChild(t);
  if (window.lucide) window.lucide.createIcons();
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, action ? 6000 : 2500);
}

function confirmAction(title, message, cb) {
  const t = document.getElementById('confirm-title');
  const m = document.getElementById('confirm-message');
  const ok = document.getElementById('confirm-ok');
  const d = document.getElementById('confirm-dialog');
  if (!t || !m || !ok || !d) return;
  t.textContent = title;
  m.textContent = message;
  ok.onclick = () => { cb(); d.close(); };
  d.showModal();
}

let audioCtx = null;
function playSound(freq = 800, dur = 0.08, type = 'sine', vol = 0.03, enabled = true) {
  if (!enabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

function animateValue(obj, start, end, duration, isPercent = false) {
  if (!obj) return;
  let startTs = null;
  const step = (ts) => {
    if (!startTs) startTs = ts;
    const p = Math.min((ts - startTs) / duration, 1);
    const v = Math.floor(p * (end - start) + start);
    obj.textContent = v + (isPercent ? '%' : '');
    if (p < 1) requestAnimationFrame(step);
    else obj.textContent = end + (isPercent ? '%' : '');
  };
  requestAnimationFrame(step);
}

function triggerElectricPulse(el) {
  if (!el) return;
  el.classList.remove('electric-pulse');
  void el.offsetWidth;
  el.classList.add('electric-pulse');
  setTimeout(() => el.classList.remove('electric-pulse'), 500);
}

/* ============ js/calculator.js ============ */
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3 };
const CALC_HISTORY_LIMIT = 100;

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      const num = Number(src.slice(i, j));
      if (Number.isNaN(num)) throw new Error(`Bad number at ${i}`);
      out.push({ t: 'num', v: num }); i = j; continue;
    }
    if (src.startsWith('**', i)) { out.push({ t: 'op', v: '^' }); i += 2; continue; }
    if ('+-*/%^()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`Unexpected character: ${c}`);
  }
  return out;
}

function toRPN(tokens) {
  const out = [], stack = [];
  let prev = null;
  for (const tok of tokens) {
    if (tok.t === 'num') { out.push(tok); prev = tok; continue; }
    if (tok.v === '(') { stack.push(tok); prev = tok; continue; }
    if (tok.v === ')') {
      while (stack.length && stack[stack.length - 1].v !== '(') out.push(stack.pop());
      if (!stack.length) throw new Error('Unbalanced )');
      stack.pop(); prev = tok; continue;
    }
    const unary = (tok.v === '-' || tok.v === '+') && (!prev || (prev.t === 'op' && prev.v !== ')'));
    if (unary) {
      stack.push({ t: 'op', v: tok.v, unary: true });
      prev = tok; continue;
    }
    const p = PREC[tok.v];
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.v === '(') break;
      const tp = top.unary ? 2.5 : PREC[top.v];
      if (tp > p || (tp === p && tok.v !== '^')) out.push(stack.pop());
      else break;
    }
    stack.push({ ...tok, prec: p });
    prev = tok;
  }
  while (stack.length) {
    const top = stack.pop();
    if (top.v === '(') throw new Error('Unbalanced (');
    out.push(top);
  }
  return out;
}

function MathParser(input) {
  const rpn = toRPN(tokenize(String(input)));
  const st = [];
  for (const tok of rpn) {
    if (tok.t === 'num') { st.push(tok.v); continue; }
    if (tok.unary) { const a = st.pop(); st.push(tok.v === '-' ? -a : a); continue; }
    const b = st.pop(), a = st.pop();
    if (a === undefined || b === undefined) throw new Error('Malformed expression');
    switch (tok.v) {
      case '+': st.push(a + b); break;
      case '-': st.push(a - b); break;
      case '*': st.push(a * b); break;
      case '/': st.push(b === 0 ? Infinity : a / b); break;
      case '%': st.push(a % b); break;
      case '^': st.push(Math.pow(a, b)); break;
      default: throw new Error(`Bad operator: ${tok.v}`);
    }
  }
  if (st.length !== 1) throw new Error('Malformed expression');
  return st[0];
}

function formatNumber(n) {
  const value = Number(n);
  if (!Number.isFinite(value)) return String(n);
  if (Number.isInteger(value) && Math.abs(value) < 1e15) return value.toLocaleString();
  return Number(value.toPrecision(12)).toLocaleString();
}

function calcInput(ch, A, saveFn) {
  if (!Array.isArray(A.calcLog)) A.calcLog = [];
  playSound(800, 0.05, 'sine', 0.02, A.sound);
  triggerElectricPulse(document.querySelector('.calc-grid .calc-btn:hover'));

  if (ch === '*') ch = '×';
  if (ch === '/') ch = '÷';

  if (ch === 'MC') { A.calcMemory = 0; toast('Memory cleared'); }
  else if (ch === 'MR') { A.calcVal = String(A.calcMemory); }
  else if (ch === 'M+') { A.calcMemory += parseFloat(A.calcVal) || 0; toast('Added to memory', 'success'); }
  else if (ch === 'M-') { A.calcMemory -= parseFloat(A.calcVal) || 0; toast('Subtracted', 'success'); }
  else if (ch === 'AC') { A.calcVal = '0'; A.calcHist = ''; }
  else if (ch === 'DEL') A.calcVal = A.calcVal.length > 1 ? A.calcVal.slice(0, -1) : '0';
  else if (ch === '=') {
    try {
      A.calcHist = A.calcVal + ' =';
      const expr = A.calcVal.replace(/×/g, '*').replace(/÷/g, '/');
      const result = MathParser(expr);
      if (!Number.isFinite(result)) throw new Error('Cannot divide by zero');
      A.calcVal = Number(result.toPrecision(12)).toString();
      A.calcLog.unshift({ expr: A.calcHist, result: A.calcVal, ts: Date.now() });
      A.calcLog = A.calcLog.slice(0, CALC_HISTORY_LIMIT);
      if (typeof saveFn === 'function') saveFn();
      playSound(1200, 0.1, 'triangle', 0.05, A.sound);
    } catch (e) {
      A.calcVal = 'Error';
      toast(e.message || 'Invalid expression', 'error');
      playSound(200, 0.2, 'sawtooth', 0.05, A.sound);
    }
  } else if (ch === '%') {
    try {
      const expr = A.calcVal.replace(/×/g, '*').replace(/÷/g, '/');
      A.calcVal = (MathParser(expr) / 100).toString();
    } catch (_) { A.calcVal = 'Error'; }
  } else {
    if (A.calcVal === '0' && ch !== '.') A.calcVal = ch;
    else if (A.calcVal === 'Error') A.calcVal = ch;
    else A.calcVal += ch;
  }

  const w = document.getElementById('calc-val-widget');
  const h = document.getElementById('calc-hist-widget');
  if (w) w.textContent = formatNumber(A.calcVal);
  if (h) h.textContent = A.calcHist;
  const f = document.getElementById('calc-val-full');
  const fh = document.getElementById('calc-hist-full');
  if (f) f.textContent = formatNumber(A.calcVal);
  if (fh) fh.textContent = A.calcHist;
}

function scientificCalc(kind, A, saveFn, radians) {
  if (!Array.isArray(A.calcLog)) A.calcLog = [];
  const x = Number(A.calcVal);
  if (!Number.isFinite(x)) { toast('Enter a valid number first', 'error'); return; }
  const a = radians ? x : x * Math.PI / 180;
  let y;
  switch (kind) {
    case 'sin': y = Math.sin(a); break;
    case 'cos': y = Math.cos(a); break;
    case 'tan': y = Math.tan(a); break;
    case 'sqrt': if (x < 0) return toast('Square root requires a non-negative number', 'error'); y = Math.sqrt(x); break;
    case 'log': if (x <= 0) return toast('Log requires a positive number', 'error'); y = Math.log10(x); break;
    case 'ln': if (x <= 0) return toast('Natural log requires a positive number', 'error'); y = Math.log(x); break;
    case 'square': y = x * x; break;
    case 'reciprocal': if (x === 0) return toast('Cannot divide by zero', 'error'); y = 1 / x; break;
    case 'abs': y = Math.abs(x); break;
    case 'factorial':
      if (x < 0 || !Number.isInteger(x) || x > 170) return toast('Factorial supports integers from 0 to 170', 'error');
      y = 1; for (let i = 2; i <= x; i++) y *= i; break;
    default: return;
  }
  if (!Number.isFinite(y)) return toast('Result is outside supported numeric range', 'error');
  A.calcHist = `${kind}(${A.calcVal}) =`;
  A.calcVal = Number(y.toPrecision(12)).toString();
  A.calcLog.unshift({ expr: A.calcHist, result: A.calcVal, ts: Date.now() });
  A.calcLog = A.calcLog.slice(0, CALC_HISTORY_LIMIT);
  if (typeof saveFn === 'function') saveFn();
  ['calc-val-widget','calc-val-full'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = formatNumber(A.calcVal); });
  ['calc-hist-widget','calc-hist-full'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = A.calcHist; });
}

/* ============ js/converter.js ============ */
const TABLES = {
  length:      { m:['Meters',1], km:['Kilometers',1000], cm:['Centimeters',0.01], mm:['Millimeters',0.001], mi:['Miles',1609.344], ft:['Feet',0.3048], in:['Inches',0.0254], yd:['Yards',0.9144] },
  weight:      { kg:['Kilograms',1], g:['Grams',0.001], mg:['Milligrams',0.000001], lb:['Pounds',0.45359237], oz:['Ounces',0.028349523125], t:['Tonnes',1000] },
  volume:      { l:['Liters',1], ml:['Milliliters',0.001], m3:['Cubic meters',1000], gal:['Gallons (US)',3.785411784], qt:['Quarts',0.946352946] },
  temperature: { c:['Celsius'], f:['Fahrenheit'], k:['Kelvin'] },
  data:        { b:['Bytes',1], kb:['Kilobytes',1024], mb:['Megabytes',1048576], gb:['Gigabytes',1073741824], tb:['Terabytes',1099511627776] },
  speed:       { mps:['Meters/second',1], kph:['Kilometers/hour',0.277778], mph:['Miles/hour',0.44704], knot:['Knots',0.514444] },
  area:        { m2:['Square meters',1], km2:['Square km',1000000], ha:['Hectares',10000], acre:['Acres',4046.8564224], ft2:['Square feet',0.09290304] },
  time:        { s:['Seconds',1], min:['Minutes',60], h:['Hours',3600], d:['Days',86400], wk:['Weeks',604800] },
};

function convertValue(value, from, to, category = 'length') {
  const v = Number(value);
  if (Number.isNaN(v)) throw new Error('value is not a number');
  if (from === to) return v;
  if (category === 'temperature') {
    const toC = from === 'c' ? v : from === 'f' ? (v - 32) * 5 / 9 : v - 273.15;
    return to === 'c' ? toC : to === 'f' ? toC * 9 / 5 + 32 : toC + 273.15;
  }
  const t = TABLES[category];
  if (!t || !(from in t) || !(to in t)) throw new Error(`Unsupported conversion: ${category} ${from}→${to}`);
  return v * t[from][1] / t[to][1];
}

function updateConverter() {
  const catEl = document.getElementById('conv-category');
  const fromSel = document.getElementById('conv-from-unit');
  const toSel = document.getElementById('conv-to-unit');
  if (!catEl || !fromSel || !toSel) return;
  const cat = catEl.value;
  const units = TABLES[cat];
  const keys = Object.keys(units);
  fromSel.innerHTML = keys.map(k => `<option value="${k}">${units[k][0]}</option>`).join('');
  toSel.innerHTML = keys.map(k => `<option value="${k}">${units[k][0]}</option>`).join('');
  fromSel.value = keys[0];
  toSel.value = keys[1] || keys[0];
  runConvert();
}

function runConvert() {
  const catEl = document.getElementById('conv-category');
  const fromEl = document.getElementById('conv-from-unit');
  const toEl = document.getElementById('conv-to-unit');
  const valEl = document.getElementById('conv-from-val');
  const outEl = document.getElementById('conv-to-val');
  if (!catEl || !fromEl || !toEl || !valEl || !outEl) return;
  try {
    const val = parseFloat(valEl.value) || 0;
    outEl.value = Number(convertValue(val, fromEl.value, toEl.value, catEl.value).toFixed(6));
  } catch (_) {
    outEl.value = '';
  }
}

function swapConverter() {
  const from = document.getElementById('conv-from-unit');
  const to = document.getElementById('conv-to-unit');
  const fromVal = document.getElementById('conv-from-val');
  const toVal = document.getElementById('conv-to-val');
  if (!from || !to || !fromVal || !toVal) return;
  const t = from.value; from.value = to.value; to.value = t;
  fromVal.value = toVal.value;
  runConvert();
}

/* ============ js/password.js ============ */
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = LOWER.toUpperCase();
const NUM = '0123456789';
const SYM = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const AMBIGUOUS = /[O0Il1]/g;

function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new Error('Random range must be a positive integer.');
  const range = 0x100000000;
  const limit = range - (range % max);
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}

function pickFrom(pool) {
  return pool[secureRandomInt(pool.length)];
}

function generatePassword(opts = {}) {
  const {
    length = 16, upper = true, lower = true, numbers = true, symbols = true,
    excludeAmbiguous = false, noRepeat = false,
  } = opts;
  if (!Number.isInteger(length) || length < 4 || length > 128) {
    throw new Error('length must be an integer between 4 and 128');
  }
  let pools = [];
  if (lower) pools.push(LOWER);
  if (upper) pools.push(UPPER);
  if (numbers) pools.push(NUM);
  if (symbols) pools.push(SYM);
  if (!pools.length) throw new Error('at least one character class required');

  let all = pools.join('');
  if (excludeAmbiguous) {
    all = all.replace(AMBIGUOUS, '');
    pools = pools.map(p => p.replace(AMBIGUOUS, '')).filter(Boolean);
  }

  const required = pools.map(pickFrom);
  const rest = Array.from({ length: length - required.length }, () => pickFrom(all));
  let chars = [...required, ...rest];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  if (noRepeat) {
    const unique = [...new Set(all.split(''))];
    if (length > unique.length) throw new Error('No-repeat mode can generate at most ' + unique.length + ' unique characters with the selected options.');
    const selected = [];
    const seen = new Set();
    for (const pool of pools) {
      const candidates = [...new Set(pool.split(''))].filter(ch => !seen.has(ch));
      if (candidates.length && selected.length < length) {
        const ch = candidates[secureRandomInt(candidates.length)];
        selected.push(ch); seen.add(ch);
      }
    }
    const restPool = unique.filter(ch => !seen.has(ch));
    while (selected.length < length) {
      const idx = secureRandomInt(restPool.length);
      selected.push(restPool.splice(idx, 1)[0]);
    }
    chars = selected;
    for (let i = chars.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
  }
  return chars.join('');
}

function generatePassphrase() {
  const words = ['amber','orbit','river','maple','cobalt','tiger','comet','harbor','velvet','meadow','pixel','thunder','willow','lantern','summit','coral','planet','silver','forest','rocket','puzzle','breeze','copper','falcon','canvas','sunset','marble','signal','ocean','bright'];
  const pick = () => words[secureRandomInt(words.length)];
  const num = 100 + secureRandomInt(900);
  return `${pick()}-${pick()}-${pick()}-${pick()}-${num}`;
}

/* ============ js/tabs.js ============ */
const ZJ_TABS = new Set([
  'dashboard', 'notion', 'habits', 'calendar',
  'calculator', 'weather', 'clock', 'gallery',
  'notes', 'todo', 'bookmarks', 'pomodoro', 'converter',
  'password', 'colorpicker',
  'chatbot',
]);

let zjActiveTab = 'dashboard';

function switchTab(tab) {
  if (!ZJ_TABS.has(tab)) {
    console.warn('zj-os: unknown tab "' + tab + '"');
    return;
  }
  if (window.innerWidth < 1024) {
    document.getElementById('sidebar')?.classList.remove('open');
  }
  if (tab === zjActiveTab) return;
  playSound(600, 0.05, 'sine', 0.05, App?.sound);
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((el) => el.classList.remove('active'));
  document.getElementById('tab-' + tab)?.classList.add('active');
  document.querySelector('.nav-item[data-tab="' + tab + '"]')?.classList.add('active');
  const previous = zjActiveTab;
  zjActiveTab = tab;
  window.dispatchEvent(new CustomEvent('zj:tab-change', { detail: { tab, previous } }));
}

function bindTabActions() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action^="tab:"]');
    if (!el) return;
    e.preventDefault();
    switchTab(el.dataset.action.slice('tab:'.length));
  });
}

let zjGArmed = false;
let zjGTimer = null;

const ZJ_GO_MAP = {
  d: 'dashboard', t: 'todo', n: 'notes', w: 'notion',
  c: 'chatbot', h: 'habits', p: 'pomodoro',
};

function zjDisarmG() {
  zjGArmed = false;
  if (zjGTimer) { clearTimeout(zjGTimer); zjGTimer = null; }
}

function bindTabShortcuts() {
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (zjGArmed) {
      const k = e.key.toLowerCase();
      zjDisarmG();
      if (ZJ_GO_MAP[k]) { e.preventDefault(); switchTab(ZJ_GO_MAP[k]); return; }
      if (k === 's') { e.preventDefault(); document.getElementById('settings-dialog')?.showModal(); return; }
      return;
    }
    if (e.key.toLowerCase() === 'g') {
      zjGArmed = true;
      zjGTimer = setTimeout(zjDisarmG, 1500);
    }
  });
}

/* ============ js/notes.js ============ */
let zjNotesEditingId = null;
let zjNotesSearchQuery = '';
let zjNotesActiveTag = null;
let zjNotesActiveFolder = '';          // '' = all, '__fav' = favourites, '__none' = unfiled, else folder name
let zjNotesAutosaveTimer = null;
let zjNotesLastSavedAt = null;
const ZJ_NOTE_TEMPLATES = {
  blank:     { label: 'Blank note',    title: '', content: '' },
  meeting:   { label: 'Meeting notes', title: 'Meeting notes', content: 'Attendees:\n\n## Agenda\n- \n\n## Notes\n- \n\n## Action items\n- [ ] ' },
  daily:     { label: 'Daily journal', title: 'Daily journal', content: '## Highlights\n- \n\n## To do tomorrow\n- [ ] \n\n## Gratitude\n- ' },
  checklist: { label: 'Checklist',     title: 'Checklist', content: '- [ ] \n- [ ] \n- [ ] ' },
  project:   { label: 'Project plan',  title: 'Project plan', content: '## Goal\n\n## Milestones\n- [ ] \n\n## Risks\n- ' },
};

function renderNotes() {
  zjNotesNormalize();
  const grid = document.getElementById('notes-grid');
  if (!grid) return;
  zjNotesRenderFolderChips();
  zjNotesRenderTagChips();
  const filtered = zjNotesApplyFilters(App.notes);
  grid.replaceChildren();
  if (filtered.length === 0) {
    const wrap = document.createElement('div');
    wrap.style.gridColumn = '1 / -1';
    const filtering = zjNotesSearchQuery || zjNotesActiveTag !== null || zjNotesActiveFolder !== '';
    wrap.innerHTML = createEmptyState(
      'sticky-note',
      App.notes.length === 0 ? 'No notes yet' : (filtering ? 'No notes match your filter' : 'No notes'),
      App.notes.length === 0 ? 'Capture your thoughts and ideas' : 'Try a different search, folder or tag.'
    );
    grid.appendChild(wrap);
  } else {
    for (const note of filtered) grid.appendChild(zjNotesBuildCard(note));
  }
  if (window.lucide) window.lucide.createIcons();
}
function zjNotesFillEditor(note) {
  zjNotesSetInputValue('note-title', note ? note.title || '' : '');
  zjNotesSetInputValue('note-content', note ? note.content || '' : '');
  zjNotesSetInputValue('note-tags', note ? zjNotesGetTags(note).join(', ') : '');
  zjNotesSetInputValue('note-folder', note ? note.folder || '' : '');
  zjNotesSetInputValue('note-date', note ? note.date || '' : '');
  zjNotesSetInputValue('note-template', 'blank');
  const fav = document.getElementById('note-fav');
  if (fav) { fav.setAttribute('aria-pressed', note && note.favorite ? 'true' : 'false'); fav.classList.toggle('on', !!(note && note.favorite)); }
  const tw = document.getElementById('note-template-wrap');
  if (tw) tw.hidden = !!note;
  const dl = document.getElementById('note-folder-list');
  if (dl) dl.replaceChildren(...zjNotesFolders().map((f) => { const o = document.createElement('option'); o.value = f; return o; }));
  const pv = document.getElementById('note-preview'); if (pv) { pv.hidden = true; pv.replaceChildren(); }
  const ta = document.getElementById('note-content'); if (ta) ta.hidden = false;
  document.getElementById('note-preview-btn')?.setAttribute('aria-pressed', 'false');
  zjNotesSetSaveState(note ? 'saved' : 'new');
}

function openNoteDialog() {
  zjNotesEditingId = null;
  const title = document.getElementById('note-dialog-title');
  if (title) title.textContent = 'New Note';
  zjNotesFillEditor(null);
  const dlg = document.getElementById('note-dialog');
  if (dlg && !dlg.open) dlg.showModal();
}
function editNote(id) {
  const note = App.notes.find((n) => n.id === id);
  if (!note) return;
  zjNotesEditingId = id;
  const title = document.getElementById('note-dialog-title');
  if (title) title.textContent = 'Edit Note';
  zjNotesFillEditor(note);
  const dlg = document.getElementById('note-dialog');
  if (dlg && !dlg.open) dlg.showModal();
}
function zjNotesReadEditor() {
  const val = (id) => document.getElementById(id)?.value || '';
  return {
    title: val('note-title').trim(),
    content: val('note-content'),                       // never trimmed while typing
    tags: val('note-tags').split(',').map((t) => t.trim()).filter(Boolean),
    folder: val('note-folder').trim().slice(0, 40),
    date: /^\d{4}-\d{2}-\d{2}$/.test(val('note-date')) ? val('note-date') : '',
    favorite: document.getElementById('note-fav')?.getAttribute('aria-pressed') === 'true',
  };
}

function zjNotesSetSaveState(state) {
  const el = document.getElementById('note-save-state');
  if (!el) return;
  const t = zjNotesLastSavedAt ? zjNotesLastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  el.dataset.state = state === 'dirty' || state === 'saving' ? 'dirty' : 'saved';
  el.textContent = state === 'dirty' ? 'Unsaved changes' : state === 'saving' ? 'Saving...' : state === 'new' ? 'Autosave on' : (t ? 'Saved ' + t : 'Saved');
}

function zjNotesCommit() {
  const d = zjNotesReadEditor();
  if (!d.title && !d.content.trim()) return false;       // nothing to save yet
  let title = d.title;
  if (!title) {
    title = (d.content.split('\n').find((l) => l.trim()) || 'Untitled').replace(/^[#>\-\s\[\]x]+/i, '').trim().slice(0, 48) || 'Untitled';
    zjNotesSetInputValue('note-title', title);
  }
  const now = new Date().toISOString();
  let note = zjNotesEditingId ? App.notes.find((n) => n.id === zjNotesEditingId) : null;
  if (note) {
    note.title = title; note.content = d.content; note.tags = d.tags; note.folder = d.folder;
    note.favorite = d.favorite; note.updatedAt = now;
    if (d.date) note.date = d.date; else delete note.date;
  } else {
    note = { id: zjNotesMakeId(), title, content: d.content, tags: d.tags, pinned: false, createdAt: now, updatedAt: now, folder: d.folder, favorite: d.favorite };
    if (d.date) note.date = d.date;
    App.notes.unshift(note);
    zjNotesEditingId = note.id;
    const h = document.getElementById('note-dialog-title'); if (h) h.textContent = 'Edit Note';
    const tw = document.getElementById('note-template-wrap'); if (tw) tw.hidden = true;
  }
  save();
  zjNotesLastSavedAt = new Date();
  renderNotes();
  return true;
}

function zjNotesScheduleAutosave() {
  zjNotesSetSaveState('dirty');
  clearTimeout(zjNotesAutosaveTimer);
  zjNotesAutosaveTimer = setTimeout(() => {
    zjNotesAutosaveTimer = null;
    if (!document.getElementById('note-dialog')?.open) return;
    zjNotesSetSaveState(zjNotesCommit() ? 'saved' : 'new');
  }, 700);
}

function saveNote() {
  clearTimeout(zjNotesAutosaveTimer); zjNotesAutosaveTimer = null;
  const hadId = !!zjNotesEditingId;
  const saved = zjNotesCommit();
  document.getElementById('note-dialog')?.close();
  if (saved) toast(hadId ? 'Note saved' : 'Note saved', 'success');
  zjNotesEditingId = null;
}

function zjNotesFlushOnClose() {       // dialog closed by Esc / X / backdrop: keep what was typed
  if (zjNotesAutosaveTimer) { clearTimeout(zjNotesAutosaveTimer); zjNotesAutosaveTimer = null; zjNotesCommit(); }
  zjNotesEditingId = null;
}

function zjNotesApplyTemplate(key) {
  const t = ZJ_NOTE_TEMPLATES[key];
  if (!t || zjNotesEditingId) return;
  zjNotesSetInputValue('note-title', t.title);
  zjNotesSetInputValue('note-content', t.content);
  if (t.content || t.title) zjNotesScheduleAutosave();
}

function zjNotesFormat(kind) {
  const ta = document.getElementById('note-content'); if (!ta || ta.hidden) return;
  const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, sel = v.slice(a, b);
  const wrap = { bold: ['**', '**', 'bold text'], italic: ['_', '_', 'italic text'], code: ['`', '`', 'code'] }[kind];
  let out, from, to;
  if (wrap) { const inner = sel || wrap[2]; out = wrap[0] + inner + wrap[1]; from = a + wrap[0].length; to = from + inner.length; }
  else {
    const pre = { h: '## ', ul: '- ', todo: '- [ ] ' }[kind] || '';
    const ls = v.lastIndexOf('\n', a - 1) + 1;
    out = null; ta.value = v.slice(0, ls) + pre + v.slice(ls); from = a + pre.length; to = b + pre.length;
  }
  if (out !== null) ta.value = v.slice(0, a) + out + v.slice(b);
  ta.focus(); ta.setSelectionRange(from, to);
  zjNotesScheduleAutosave();
}

function zjNotesRenderMd(text) {
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|\W)_(.+?)_(?=\W|$)/g, '$1<em>$2</em>').replace(/`(.+?)`/g, '<code>$1</code>');
  const out = [];
  for (const line of String(text).split('\n')) {
    let m;
    if ((m = line.match(/^#{1,3}\s+(.*)$/))) out.push('<h4>' + inline(m[1]) + '</h4>');
    else if ((m = line.match(/^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/))) out.push('<div class="zjn-check"><span aria-hidden="true">' + (m[1] === ' ' ? '☐' : '☑') + '</span> ' + inline(m[2]) + '</div>');
    else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) out.push('<div class="zjn-li">• ' + inline(m[1]) + '</div>');
    else out.push(line.trim() ? '<p>' + inline(line) + '</p>' : '<br>');
  }
  return out.join('');
}

function zjNotesTogglePreview() {
  const ta = document.getElementById('note-content'), pv = document.getElementById('note-preview'), btn = document.getElementById('note-preview-btn');
  if (!ta || !pv) return;
  const on = pv.hidden;
  if (on) pv.innerHTML = zjNotesRenderMd(ta.value);
  pv.hidden = !on; ta.hidden = on;
  btn?.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function zjNotesToggleFavEditor() {
  const b = document.getElementById('note-fav'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on);
  zjNotesScheduleAutosave();
}

function zjNotesCreateTask(noteId) {
  const id = noteId || zjNotesEditingId;
  if (!id) { zjNotesCommit(); }
  const note = App.notes.find((n) => n.id === (id || zjNotesEditingId));
  if (!note) { toast('Add a title or some text first.', 'warning'); return; }
  const task = { id: zjTodosMakeId(), text: String(note.title || 'Untitled').slice(0, 200), done: false, priority: 'medium', due: note.date || '', recurrence: 'none', tags: [], subtasks: [], noteId: note.id, createdAt: new Date().toISOString() };
  App.todos.unshift(task);
  note.taskIds = Array.isArray(note.taskIds) ? note.taskIds.concat(task.id) : [task.id];
  save(); renderTodos(); renderNotes();
  toast('Task created from note', 'success');
}

function zjNotesToggleFavorite(id) {
  const n = App.notes.find((x) => x.id === id); if (!n) return;
  n.favorite = !n.favorite; save(); renderNotes();
}
function searchNotes(q) { zjNotesSearchQuery = String(q || ''); renderNotes(); }

function togglePinNote(id) {
  const note = App.notes.find((n) => n.id === id);
  if (!note) return;
  note.pinned = !note.pinned;
  save();
  renderNotes();
}

function deleteNote(id) {
  const idx = App.notes.findIndex((n) => n.id === id);
  if (idx < 0) return;
  const removed = App.notes.splice(idx, 1)[0];
  save();
  renderNotes();
  toast('Deleted note: ' + String(removed.title || 'Untitled'), 'warning', {
    label: 'Undo',
    onClick: () => {
      App.notes.splice(Math.min(idx, App.notes.length), 0, removed);
      save();
      renderNotes();
    },
  });
}

function bindNoteActions() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action || '';
    if (action === 'note-new') { e.preventDefault(); openNoteDialog(); return; }
    if (action === 'note-clear-tag') { e.preventDefault(); zjNotesActiveTag = null; renderNotes(); return; }
    if (action.startsWith('note-tag:')) { e.preventDefault(); zjNotesActiveTag = action.slice(9) || null; renderNotes(); return; }
    if (action.startsWith('note-edit:')) { e.preventDefault(); editNote(action.slice(10)); return; }
    if (action.startsWith('note-pin:')) { e.preventDefault(); togglePinNote(action.slice(9)); return; }
    if (action.startsWith('note-fav:')) { e.preventDefault(); zjNotesToggleFavorite(action.slice(9)); return; }
    if (action.startsWith('note-task:')) { e.preventDefault(); zjNotesCreateTask(action.slice(10)); return; }
    if (action.startsWith('note-folder:')) { e.preventDefault(); zjNotesActiveFolder = action.slice(12); renderNotes(); return; }
    if (action.startsWith('note-delete:')) { e.preventDefault(); deleteNote(action.slice(12)); return; }
  });
  let lastGTime = 0;
  document.addEventListener('keydown', (e) => { if ((e.key || '').toLowerCase() === 'g') lastGTime = Date.now(); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key || '').toLowerCase() !== 'n') return;
    if (Date.now() - lastGTime < 1500) return;
    if (!document.getElementById('tab-notes')?.classList.contains('active')) return;
    const t = e.target;
    if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return;
    e.preventDefault();
    openNoteDialog();
  });
  window.addEventListener('zj:sync', (e) => { if (e.detail?.key === 'notes') renderNotes(); });
  const dlg = document.getElementById('note-dialog');
  ['note-title', 'note-content', 'note-tags', 'note-folder', 'note-date'].forEach((id) => document.getElementById(id)?.addEventListener('input', zjNotesScheduleAutosave));
  document.getElementById('note-date')?.addEventListener('change', zjNotesScheduleAutosave);
  document.getElementById('note-template')?.addEventListener('change', (ev) => zjNotesApplyTemplate(ev.target.value));
  document.getElementById('note-fav')?.addEventListener('click', zjNotesToggleFavEditor);
  document.getElementById('note-preview-btn')?.addEventListener('click', zjNotesTogglePreview);
  document.getElementById('note-task-btn')?.addEventListener('click', () => zjNotesCreateTask(null));
  document.getElementById('note-toolbar')?.addEventListener('click', (ev) => { const b = ev.target.closest('[data-fmt]'); if (b) zjNotesFormat(b.dataset.fmt); });
  dlg?.addEventListener('close', zjNotesFlushOnClose);
}

function zjNotesGetTags(note) {
  if (!note) return [];
  const t = note.tags;
  if (Array.isArray(t)) return t.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
  if (typeof t === 'string') return t.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
}

function zjNotesNormalize() {
  if (!Array.isArray(App.notes)) { App.notes = []; save(); }
}

function zjNotesFolders() {
  const set = new Set();
  for (const n of App.notes) if (n && typeof n.folder === 'string' && n.folder.trim()) set.add(n.folder.trim());
  return [...set].sort((a, b) => a.localeCompare(b));
}

function zjNotesApplyFilters(notes) {
  let out = notes;
  if (zjNotesSearchQuery) {
    const q = zjNotesSearchQuery.toLowerCase();
    out = out.filter((n) => (n.title || '').toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q) ||
      zjNotesGetTags(n).some((t) => t.toLowerCase().includes(q)) || String(n.folder || '').toLowerCase().includes(q));
  }
  if (zjNotesActiveTag !== null) out = out.filter((n) => zjNotesGetTags(n).includes(zjNotesActiveTag));
  if (zjNotesActiveFolder === '__fav') out = out.filter((n) => n.favorite);
  else if (zjNotesActiveFolder === '__none') out = out.filter((n) => !(n.folder && n.folder.trim()));
  else if (zjNotesActiveFolder) out = out.filter((n) => (n.folder || '').trim() === zjNotesActiveFolder);
  return out.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
}
function zjNotesRenderFolderChips() {
  let el = document.getElementById('notes-folder-chips');
  const grid = document.getElementById('notes-grid');
  if (!el && grid && grid.parentNode) {
    el = document.createElement('div'); el.id = 'notes-folder-chips'; el.className = 'zjn-chips'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Folders');
    grid.parentNode.insertBefore(el, grid);
  }
  if (!el) return;
  const folders = zjNotesFolders();
  const hasFav = App.notes.some((n) => n.favorite);
  if (zjNotesActiveFolder && zjNotesActiveFolder !== '__fav' && zjNotesActiveFolder !== '__none' && !folders.includes(zjNotesActiveFolder)) zjNotesActiveFolder = '';
  el.replaceChildren();
  if (!folders.length && !hasFav) { el.hidden = true; return; }
  el.hidden = false;
  const mk = (label, key) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'zjn-chip' + (zjNotesActiveFolder === key ? ' active' : ''); b.textContent = label; b.dataset.action = 'note-folder:' + key; b.setAttribute('aria-pressed', zjNotesActiveFolder === key ? 'true' : 'false'); return b; };
  el.appendChild(mk('All notes', ''));
  if (hasFav) el.appendChild(mk('★ Favorites', '__fav'));
  for (const f of folders) el.appendChild(mk('📁 ' + f, f));
  if (folders.length && App.notes.some((n) => !(n.folder && n.folder.trim()))) el.appendChild(mk('Unfiled', '__none'));
}

function zjNotesRenderTagChips() {
  const container = zjNotesEnsureTagChipsContainer();
  if (!container) return;
  const allTags = new Set();
  for (const note of App.notes) for (const tag of zjNotesGetTags(note)) allTags.add(tag);
  container.replaceChildren();
  if (allTags.size === 0) { container.hidden = true; return; }
  container.hidden = false;
  container.appendChild(zjNotesMakeTagChip('All tags', null, zjNotesActiveTag === null));
  for (const tag of [...allTags].sort((a, b) => a.localeCompare(b))) container.appendChild(zjNotesMakeTagChip('#' + tag, tag, zjNotesActiveTag === tag));
}
function zjNotesEnsureTagChipsContainer() {
  let el = document.getElementById('notes-tag-chips');
  if (el) return el;
  const grid = document.getElementById('notes-grid');
  if (!grid || !grid.parentNode) return null;
  el = document.createElement('div');
  el.id = 'notes-tag-chips'; el.className = 'zjn-chips'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Tags');
  grid.parentNode.insertBefore(el, grid);
  return el;
}
function zjNotesMakeTagChip(label, tag, isActive) {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'zjn-chip' + (isActive ? ' active' : '');
  chip.textContent = label;
  chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  chip.dataset.action = tag === null ? 'note-clear-tag' : 'note-tag:' + tag;
  return chip;
}
function zjNotesBuildCard(note) {
  const card = document.createElement('article');
  card.className = 'card zjn-card';
  const header = document.createElement('div');
  header.className = 'zjn-head';
  const title = document.createElement('button');
  title.type = 'button'; title.className = 'zjn-title'; title.dataset.action = 'note-edit:' + note.id;
  title.textContent = (note.pinned ? '📌 ' : '') + String(note.title || 'Untitled');
  title.setAttribute('aria-label', 'Open note ' + String(note.title || 'Untitled'));
  header.appendChild(title);
  const actions = document.createElement('div');
  actions.className = 'zjn-actions';
  actions.appendChild(zjNotesMakeIconBtn(note.favorite ? 'star' : 'star', 'note-fav:' + note.id, note.favorite ? 'Remove from favorites' : 'Add to favorites', !!note.favorite));
  actions.appendChild(zjNotesMakeIconBtn('pin', 'note-pin:' + note.id, note.pinned ? 'Unpin note' : 'Pin note', !!note.pinned));
  actions.appendChild(zjNotesMakeIconBtn('square-check', 'note-task:' + note.id, 'Create task from note'));
  actions.appendChild(zjNotesMakeIconBtn('trash-2', 'note-delete:' + note.id, 'Delete note'));
  header.appendChild(actions);
  card.appendChild(header);
  const body = document.createElement('div');
  body.className = 'zjn-body';
  body.textContent = String(note.content || '').substring(0, 160);
  card.appendChild(body);
  const meta = document.createElement('div');
  meta.className = 'zjn-meta';
  const add = (txt, cls) => { const sp = document.createElement('span'); sp.className = cls || 'zjn-badge'; sp.textContent = txt; meta.appendChild(sp); };
  if (note.folder && String(note.folder).trim()) add('📁 ' + String(note.folder).trim());
  if (note.date) add('📅 ' + note.date);
  for (const tag of zjNotesGetTags(note)) add('#' + tag, 'zjn-badge zjn-tag');
  if (meta.childNodes.length) card.appendChild(meta);
  return card;
}
function zjNotesMakeIconBtn(iconName, action, label, pressed) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-icon zjn-icon' + (pressed ? ' on' : '');
  btn.dataset.action = action;
  btn.setAttribute('aria-label', label);
  if (pressed !== undefined) btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  btn.title = label;
  const i = document.createElement('i');
  i.setAttribute('data-lucide', iconName);
  btn.appendChild(i);
  return btn;
}
function zjNotesSetInputValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = String(value ?? '');
}

function zjNotesMakeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Date.now().toString();
}

/* ============ js/todos.js ============ */
let zjTodosSearchQuery = '';
let zjTodosActiveTag = null;
let zjTodosOpenSubtaskInputFor = null;

function zjTodosCssEscape(str) {
  if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(str);
  return String(str).replace(/([^\w-])/g, '\\$1');
}

function zjTodosMakeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Date.now().toString() + Math.random().toString(36).slice(2, 9);
}

function zjTodosSetInputValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = String(value ?? '');
}

function zjTodosTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function zjTodosUpdateStats() {
  const total = App.todos.length;
  const done = App.todos.filter(t => t.done).length;
  const active = total - done;
  const statEl = document.getElementById('todo-stats');
  if (statEl) statEl.textContent = `${total} tasks · ${active} active · ${done} done`;
}

function renderTodos() {
  zjTodosNormalize();
  const list = document.getElementById('todo-list');
  if (!list) return;
  zjTodosRenderTagChips();
  let filtered = App.todos;
  if (App.todoFilter === 'active') filtered = filtered.filter((t) => !t.done);
  if (App.todoFilter === 'done') filtered = filtered.filter((t) => t.done);
  if (zjTodosSearchQuery) {
    const q = zjTodosSearchQuery.toLowerCase();
    filtered = filtered.filter((t) => (t.text || '').toLowerCase().includes(q) || zjTodosGetTags(t).some((tag) => tag.toLowerCase().includes(q)));
  }
  if (zjTodosActiveTag !== null) filtered = filtered.filter((t) => zjTodosGetTags(t).includes(zjTodosActiveTag));
  filtered = zjTodosApplySort(filtered);
  if (filtered.length === 0) {
    list.replaceChildren();
    const wrap = document.createElement('div');
    let emptyTitle, emptySub;
    if (App.todos.length === 0) { emptyTitle = 'No tasks yet'; emptySub = 'Add your first task above to get started.'; }
    else if (zjTodosSearchQuery || zjTodosActiveTag !== null) { emptyTitle = 'No search results'; emptySub = 'Try a different search or clear the tag filter.'; }
    else if (App.todoFilter === 'active') { emptyTitle = 'No active tasks'; emptySub = 'Everything is done. Nice work!'; }
    else if (App.todoFilter === 'done') { emptyTitle = 'No completed tasks'; emptySub = 'Completed tasks will show up here.'; }
    else { emptyTitle = 'No tasks match your filter'; emptySub = 'Try a different filter.'; }
    wrap.innerHTML = createEmptyState('check-square', emptyTitle, emptySub);
    list.appendChild(wrap);
    if (window.lucide) window.lucide.createIcons();
    zjTodosUpdateStats();
    return;
  }
  list.replaceChildren();
  for (const todo of filtered) list.appendChild(zjTodosBuildItem(todo));
  if (window.lucide) window.lucide.createIcons();
  zjTodosUpdateStats();
}

function zjTodosApplySort(arr) {
  let mode = 'newest';
  try { mode = localStorage.getItem('zj_todoSort') || 'newest'; } catch (_) {}
  if (mode === 'newest') return arr;
  const pr = { high: 0, medium: 1, low: 2 };
  const out = arr.slice();
  if (mode === 'due') out.sort((a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99'));
  else if (mode === 'priority') out.sort((a, b) => (pr[a.priority] ?? 1) - (pr[b.priority] ?? 1));
  else if (mode === 'alpha') out.sort((a, b) => String(a.text || '').localeCompare(String(b.text || ''), undefined, { sensitivity: 'base' }));
  return out;
}
function zjTodosSetSearch(q) { zjTodosSearchQuery = String(q || '').trim(); renderTodos(); }

function addTodo(e) {
  e?.preventDefault?.();
  const text = (document.getElementById('todo-input')?.value || '').trim();
  const priority = document.getElementById('todo-priority')?.value || 'medium';
  const due = document.getElementById('todo-due')?.value || '';
  const errEl = document.getElementById('todo-form-error');
  if (!text) {
    if (errEl) { errEl.textContent = 'Enter a task title to add a task.'; errEl.hidden = false; }
    const inp = document.getElementById('todo-input');
    if (inp) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); }
    return;
  }
  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  document.getElementById('todo-input')?.removeAttribute('aria-invalid');
  App.todos.unshift({ id: zjTodosMakeId(), text, done: false, priority, due, recurrence: 'none', tags: [], subtasks: [], createdAt: new Date().toISOString() });
  save();
  renderTodos();
  zjTodosSetInputValue('todo-input', '');
  zjTodosSetInputValue('todo-due', '');
  toast('Task saved', 'success');
  playSound(1000, 0.1, 'sine', 0.05, App.sound);
}

function editTodo(id) {
  const todo = App.todos.find((t) => t.id === id);
  if (!todo) return;
  zjTodosEnsureEditDialog();
  zjTodosSetInputValue('todo-edit-text', todo.text || '');
  zjTodosSetInputValue('todo-edit-due', todo.due || '');
  zjTodosSetInputValue('todo-edit-priority', todo.priority || 'medium');
  zjTodosSetInputValue('todo-edit-recurrence', todo.recurrence || 'none');
  zjTodosSetInputValue('todo-edit-tags', zjTodosGetTags(todo).join(', '));
  const dlg = document.getElementById('todo-edit-dialog');
  if (dlg) { dlg.dataset.todoId = id; dlg.showModal(); }
}

function toggleTodo(id) {
  const todo = App.todos.find((t) => t.id === id);
  if (!todo) return;
  const wasDone = todo.done;
  todo.done = !todo.done;
  todo.completedAt = todo.done ? new Date().toISOString() : null;
  if (todo.done && !wasDone) {
    zjTodosMaybeSpawnNextRecurrence(todo);
    playSound(1200, 0.1, 'triangle', 0.05, App.sound);
    triggerElectricPulse(document.querySelector('[data-action="todo-toggle:' + zjTodosCssEscape(id) + '"]'));
  }
  save();
  renderTodos();
}

function deleteTodo(id) {
  const idx = App.todos.findIndex((t) => t.id === id);
  if (idx < 0) return;
  const removed = App.todos.splice(idx, 1)[0];
  save();
  renderTodos();
  if (removed.spawnedNextId) {
    const parent = App.todos.find((t) => t.spawnedNextId === removed.id);
    if (parent) parent.spawnedNextId = null;
  }
  toast('Deleted task: ' + String(removed.text || '').slice(0, 40), 'warning', {
    label: 'Undo',
    onClick: () => { App.todos.splice(Math.min(idx, App.todos.length), 0, removed); save(); renderTodos(); },
  });
}

function filterTodos(f, evt) {
  App.todoFilter = f;
  const tabs = document.querySelectorAll('#tab-todo .tab');
  tabs.forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
  const hit = evt && evt.target && evt.target.closest ? evt.target.closest('.tab') : null;
  if (hit) { hit.classList.add('active'); hit.setAttribute('aria-selected', 'true'); }
  renderTodos();
}

function bindTodoActions() {
  zjTodosEnsureEditDialog();
  zjTodosWireEditDialog();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action || '';
    if (action.startsWith('todo-toggle:')) { e.preventDefault(); toggleTodo(action.slice(12)); return; }
    if (action.startsWith('todo-edit:')) { e.preventDefault(); editTodo(action.slice(10)); return; }
    if (action.startsWith('todo-delete:')) { e.preventDefault(); deleteTodo(action.slice(12)); return; }
    if (action.startsWith('todo-sub-open:')) {
      e.preventDefault();
      zjTodosOpenSubtaskInputFor = action.slice(14);
      renderTodos();
      requestAnimationFrame(() => document.querySelector('[data-subtask-input]')?.focus());
      return;
    }
    if (action === 'todo-sub-cancel') { e.preventDefault(); zjTodosOpenSubtaskInputFor = null; renderTodos(); return; }
    if (action.startsWith('todo-sub-toggle:')) { e.preventDefault(); const [, tid, sid] = action.split(':'); zjTodosToggleSubtask(tid, sid); return; }
    if (action.startsWith('todo-sub-delete:')) { e.preventDefault(); const [, tid, sid] = action.split(':'); zjTodosDeleteSubtask(tid, sid); return; }
    if (action === 'todo-clear-tag') { e.preventDefault(); zjTodosActiveTag = null; renderTodos(); return; }
    if (action.startsWith('todo-tag:')) { e.preventDefault(); zjTodosActiveTag = action.slice(9) || null; renderTodos(); return; }
    if (action === 'todo-edit-cancel') { e.preventDefault(); document.getElementById('todo-edit-dialog')?.close(); return; }
    if (action === 'todo-edit-save') { e.preventDefault(); zjTodosSaveEditDialog(); return; }
  });
  document.addEventListener('keydown', (e) => {
    if (!e.target.matches?.('[data-subtask-input]')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const tid = e.target.dataset.subtaskInput;
      const text = e.target.value.trim();
      if (text) zjTodosAddSubtask(tid, text);
    } else if (e.key === 'Escape') {
      e.preventDefault(); zjTodosOpenSubtaskInputFor = null; renderTodos();
    }
  });
  let lastGTime = 0;
  document.addEventListener('keydown', (e) => { if ((e.key || '').toLowerCase() === 'g') lastGTime = Date.now(); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key || '').toLowerCase() !== 'n') return;
    if (Date.now() - lastGTime < 1500) return;
    if (!document.getElementById('tab-todo')?.classList.contains('active')) return;
    const t = e.target;
    if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return;
    e.preventDefault();
    document.getElementById('todo-input')?.focus();
  });
  window.addEventListener('zj:sync', (e) => { if (e.detail?.key === 'todos') renderTodos(); });
}

function zjTodosGetTags(todo) {
  if (!todo) return [];
  const t = todo.tags;
  if (Array.isArray(t)) return t.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
  if (typeof t === 'string') return t.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
}

function zjTodosNormalize() {
  if (!Array.isArray(App.todos)) { App.todos = []; save(); return; }
  for (const t of App.todos) {
    if (!Array.isArray(t.subtasks)) t.subtasks = [];
    if (!Array.isArray(t.tags)) t.tags = zjTodosGetTags(t);
    if (!t.recurrence) t.recurrence = 'none';
  }
}

function zjTodosBuildItem(todo) {
  const wrapper = document.createElement('div');
  wrapper.style.marginBottom = '6px';
  const item = document.createElement('div');
  item.className = 'list-item';
  const left = document.createElement('div');
  left.style.cssText = 'display:flex;align-items:center;gap:10px;flex:1;';
  const check = document.createElement('div');
  check.setAttribute('role', 'checkbox');
  check.setAttribute('tabindex', '0');
  check.setAttribute('aria-checked', String(!!todo.done));
  check.style.cssText = 'width:16px;height:16px;border-radius:4px;flex-shrink:0;cursor:pointer;display:flex;align-items:center;justify-content:center;' +
    'border:1.5px solid ' + (todo.done ? 'var(--accent-electric)' : 'var(--border)') + ';' +
    'background:' + (todo.done ? 'var(--accent-electric)' : 'transparent') + ';';
  check.dataset.action = 'todo-toggle:' + todo.id;
  if (todo.done) {
    const i = document.createElement('i');
    i.setAttribute('data-lucide', 'check');
    i.style.cssText = 'width:10px;height:10px;color:var(--bg-main);';
    check.appendChild(i);
  }
  check.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleTodo(todo.id); }
  });
  const body = document.createElement('div');
  body.style.cssText = 'flex:1;min-width:0;';
  const title = document.createElement('div');
  title.style.cssText = 'font-size:13px;margin-bottom:2px;color:' + (todo.done ? 'var(--text-dim)' : 'var(--text-main)') + ';text-decoration:' + (todo.done ? 'line-through' : 'none') + ';';
  title.textContent = String(todo.text || '');
  const meta = document.createElement('div');
  meta.style.cssText = 'font-size:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
  const prio = document.createElement('span');
  prio.style.cssText = 'text-transform:uppercase;font-weight:600;letter-spacing:.05em;color:' + (todo.priority === 'high' ? 'var(--color-solar)' : todo.priority === 'medium' ? 'var(--warning)' : 'var(--text-muted)') + ';';
  prio.textContent = String(todo.priority || 'medium');
  meta.appendChild(prio);
  if (todo.due) {
    const dueDate = new Date(todo.due + 'T12:00:00');
    if (!Number.isNaN(dueDate.getTime())) {
      const overdue = !todo.done && dueDate < new Date(new Date().toDateString());
      const dueEl = document.createElement('span');
      dueEl.style.color = overdue ? 'var(--danger)' : 'var(--text-muted)';
      dueEl.textContent = (overdue ? '⚠ ' : '') + dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      meta.appendChild(dueEl);
    }
  }
  const subs = Array.isArray(todo.subtasks) ? todo.subtasks : [];
  if (subs.length > 0) {
    const doneCount = subs.filter((s) => s.done).length;
    const progress = document.createElement('span');
    progress.style.cssText = 'color:var(--text-dim);font-weight:600;';
    progress.textContent = doneCount + '/' + subs.length;
    meta.appendChild(progress);
  }
  if (todo.recurrence && todo.recurrence !== 'none') {
    const rec = document.createElement('span');
    rec.style.color = 'var(--accent-secondary)';
    rec.textContent = '🔁 ' + todo.recurrence;
    meta.appendChild(rec);
  }
  for (const tag of zjTodosGetTags(todo)) {
    const chip = document.createElement('span');
    chip.style.cssText = 'padding:1px 6px;background:rgba(var(--rgb-primary),.1);color:var(--accent-electric);border-radius:8px;font-size:9px;';
    chip.textContent = '#' + tag;
    meta.appendChild(chip);
  }
  body.append(title, meta);
  left.append(check, body);
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:2px;';
  actions.appendChild(zjTodosMakeIconBtn('edit-2', 'todo-edit:' + todo.id, 'Edit task'));
  actions.appendChild(zjTodosMakeIconBtn('list-plus', 'todo-sub-open:' + todo.id, 'Add subtask'));
  actions.appendChild(zjTodosMakeIconBtn('trash-2', 'todo-delete:' + todo.id, 'Delete task'));
  item.append(left, actions);
  wrapper.appendChild(item);
  if (subs.length > 0) wrapper.appendChild(zjTodosBuildSubtaskList(todo, subs));
  if (zjTodosOpenSubtaskInputFor === todo.id) {
    const inputRow = document.createElement('div');
    inputRow.style.cssText = 'display:flex;gap:6px;margin-top:4px;padding-left:26px;';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'input';
    input.placeholder = 'Subtask text — Enter to add, Esc to cancel';
    input.dataset.subtaskInput = todo.id;
    input.style.cssText = 'flex:1;font-size:12px;';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn-secondary btn-sm';
    cancel.dataset.action = 'todo-sub-cancel';
    cancel.textContent = 'Cancel';
    inputRow.append(input, cancel);
    wrapper.appendChild(inputRow);
  }
  return wrapper;
}

function zjTodosBuildSubtaskList(todo, subs) {
  const list = document.createElement('div');
  list.style.cssText = 'padding-left:26px;margin-top:4px;display:flex;flex-direction:column;gap:3px;';
  for (const sub of subs) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12px;color:' + (sub.done ? 'var(--text-dim)' : 'var(--text-main)') + ';';
    const chk = document.createElement('div');
    chk.style.cssText = 'width:12px;height:12px;border-radius:3px;flex-shrink:0;cursor:pointer;display:flex;align-items:center;justify-content:center;' +
      'border:1.5px solid ' + (sub.done ? 'var(--accent-electric)' : 'var(--border)') + ';' +
      'background:' + (sub.done ? 'var(--accent-electric)' : 'transparent') + ';';
    chk.dataset.action = 'todo-sub-toggle:' + todo.id + ':' + sub.id;
    if (sub.done) {
      const i = document.createElement('i');
      i.setAttribute('data-lucide', 'check');
      i.style.cssText = 'width:8px;height:8px;color:var(--bg-main);';
      chk.appendChild(i);
    }
    const text = document.createElement('span');
    text.style.cssText = 'flex:1;' + (sub.done ? 'text-decoration:line-through;' : '');
    text.textContent = String(sub.text || '');
    const del = document.createElement('button');
    del.type = 'button';
    del.style.cssText = 'background:transparent;border:none;color:var(--text-dim);cursor:pointer;font-size:14px;line-height:1;padding:0 2px;';
    del.dataset.action = 'todo-sub-delete:' + todo.id + ':' + sub.id;
    del.textContent = '×';
    del.title = 'Delete subtask';
    row.append(chk, text, del);
    list.appendChild(row);
  }
  return list;
}

function zjTodosMakeIconBtn(iconName, action, label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-icon';
  btn.style.cssText = 'width:24px;height:24px;';
  btn.dataset.action = action;
  btn.setAttribute('aria-label', label);
  btn.title = label;
  const i = document.createElement('i');
  i.setAttribute('data-lucide', iconName);
  i.style.cssText = 'width:10px;height:10px;';
  btn.appendChild(i);
  return btn;
}

function zjTodosAddSubtask(todoId, text) {
  const todo = App.todos.find((t) => t.id === todoId);
  if (!todo) return;
  if (!Array.isArray(todo.subtasks)) todo.subtasks = [];
  todo.subtasks.push({ id: zjTodosMakeId(), text, done: false });
  zjTodosOpenSubtaskInputFor = todoId;
  save();
  renderTodos();
  requestAnimationFrame(() => document.querySelector('[data-subtask-input]')?.focus());
}

function zjTodosToggleSubtask(todoId, subId) {
  const todo = App.todos.find((t) => t.id === todoId);
  if (!todo || !Array.isArray(todo.subtasks)) return;
  const sub = todo.subtasks.find((s) => s.id === subId);
  if (!sub) return;
  sub.done = !sub.done;
  if (sub.done && !todo.done && todo.subtasks.length > 0) {
    const allDone = todo.subtasks.every((s) => s.done);
    if (allDone) toast('All subtasks complete. Mark parent done?', 'success', { label: 'Complete', onClick: () => toggleTodo(todoId) });
  }
  save();
  renderTodos();
}

function zjTodosDeleteSubtask(todoId, subId) {
  const todo = App.todos.find((t) => t.id === todoId);
  if (!todo || !Array.isArray(todo.subtasks)) return;
  todo.subtasks = todo.subtasks.filter((s) => s.id !== subId);
  save();
  renderTodos();
}

function zjTodosMaybeSpawnNextRecurrence(todo) {
  if (!todo.recurrence || todo.recurrence === 'none') return;
  if (!todo.due) return;
  if (todo.spawnedNextId && App.todos.some((t) => t.id === todo.spawnedNextId)) return;
  const nextDue = zjTodosComputeNextDue(todo.due, todo.recurrence);
  if (!nextDue) return;
  const next = {
    id: zjTodosMakeId(), text: todo.text, done: false,
    priority: todo.priority || 'medium', due: nextDue,
    recurrence: todo.recurrence, tags: zjTodosGetTags(todo),
    subtasks: (Array.isArray(todo.subtasks) ? todo.subtasks : []).map((s) => ({ id: zjTodosMakeId(), text: s.text, done: false })),
    createdAt: new Date().toISOString(),
  };
  App.todos.unshift(next);
  todo.spawnedNextId = next.id;
  toast('Recurring task rescheduled for ' + zjTodosFormatDueShort(nextDue), 'info');
}

function zjTodosComputeNextDue(currentIso, recurrence) {
  const d = new Date(currentIso + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return null;
  switch (recurrence) {
    case 'daily': d.setUTCDate(d.getUTCDate() + 1); break;
    case 'weekdays':
      d.setUTCDate(d.getUTCDate() + 1);
      while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
      break;
    case 'weekly': d.setUTCDate(d.getUTCDate() + 7); break;
    case 'monthly': d.setUTCMonth(d.getUTCMonth() + 1); break;
    default: return null;
  }
  return d.toISOString().slice(0, 10);
}

function zjTodosFormatDueShort(iso) {
  const d = new Date(iso + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function zjTodosEnsureEditDialog() {
  if (document.getElementById('todo-edit-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'todo-edit-dialog';
  dialog.innerHTML = `
    <div class="modal-header">
      <div class="modal-title">Edit Task</div>
      <button type="button" class="btn-icon" data-action="todo-edit-cancel" style="width:28px;height:28px;" aria-label="Close">
        <i data-lucide="x" style="width:12px;height:12px;"></i>
      </button>
    </div>
    <div class="modal-body">
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input type="text" id="todo-edit-text" class="input" placeholder="Task text">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div>
            <label class="text-xs text-muted" style="display:block;margin-bottom:4px;">Due date</label>
            <input type="date" id="todo-edit-due" class="input">
          </div>
          <div>
            <label class="text-xs text-muted" style="display:block;margin-bottom:4px;">Priority</label>
            <select id="todo-edit-priority" class="input">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
        <div>
          <label class="text-xs text-muted" style="display:block;margin-bottom:4px;">Repeat</label>
          <select id="todo-edit-recurrence" class="input">
            <option value="none">Does not repeat</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div>
          <label class="text-xs text-muted" style="display:block;margin-bottom:4px;">Tags (comma-separated)</label>
          <input type="text" id="todo-edit-tags" class="input" placeholder="work, urgent">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" data-action="todo-edit-cancel">Cancel</button>
      <button type="button" class="btn btn-primary" data-action="todo-edit-save">Save</button>
    </div>
  `;
  document.body.appendChild(dialog);
  if (window.lucide) window.lucide.createIcons();
}

function zjTodosWireEditDialog() {
  const dialog = document.getElementById('todo-edit-dialog');
  if (!dialog || dialog.dataset.wired === '1') return;
  dialog.dataset.wired = '1';
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches?.('input[type="text"], input[type="date"]')) {
      e.preventDefault();
      zjTodosSaveEditDialog();
    }
  });
}

function zjTodosSaveEditDialog() {
  const dialog = document.getElementById('todo-edit-dialog');
  if (!dialog) return;
  const id = dialog.dataset.todoId;
  const todo = App.todos.find((t) => t.id === id);
  if (!todo) { dialog.close(); return; }
  const text = (document.getElementById('todo-edit-text')?.value || '').trim();
  if (!text) { toast('Task text required', 'error'); return; }
  todo.text = text;
  todo.due = document.getElementById('todo-edit-due')?.value || '';
  todo.priority = document.getElementById('todo-edit-priority')?.value || 'medium';
  todo.recurrence = document.getElementById('todo-edit-recurrence')?.value || 'none';
  todo.tags = (document.getElementById('todo-edit-tags')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (todo.recurrence !== 'none' && !todo.due) {
    todo.due = zjTodosTodayIso();
    toast('Recurring tasks need a due date — set to today.', 'info');
  }
  save();
  renderTodos();
  dialog.close();
  toast('Task updated', 'success');
}

function zjTodosRenderTagChips() {
  const container = zjTodosEnsureTagChipsContainer();
  if (!container) return;
  const allTags = new Set();
  for (const t of App.todos) for (const tag of zjTodosGetTags(t)) allTags.add(tag);
  container.replaceChildren();
  if (allTags.size === 0) { container.style.display = 'none'; return; }
  container.style.display = 'flex';
  container.appendChild(zjTodosMakeTagChip('All', null, zjTodosActiveTag === null));
  for (const tag of [...allTags].sort((a, b) => a.localeCompare(b))) {
    container.appendChild(zjTodosMakeTagChip(tag, tag, zjTodosActiveTag === tag));
  }
}

function zjTodosEnsureTagChipsContainer() {
  let el = document.getElementById('todo-tag-chips');
  if (el) return el;
  const list = document.getElementById('todo-list');
  if (!list || !list.parentNode) return null;
  el = document.createElement('div');
  el.id = 'todo-tag-chips';
  el.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;';
  list.parentNode.insertBefore(el, list);
  return el;
}

function zjTodosMakeTagChip(label, tag, isActive) {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.textContent = label;
  chip.style.cssText = [
    'padding:4px 10px','font-size:11px','border-radius:999px','cursor:pointer','transition:all .2s','font-family:inherit',
    'border:1px solid ' + (isActive ? 'var(--accent-electric)' : 'var(--border)'),
    'background:' + (isActive ? 'rgba(var(--rgb-primary),.1)' : 'transparent'),
    'color:' + (isActive ? 'var(--accent-electric)' : 'var(--text-muted)')
  ].join(';');
  chip.dataset.action = tag === null ? 'todo-clear-tag' : 'todo-tag:' + tag;
  return chip;
}

/* ============ GLOBAL EXPOSURE ============ */
window.App = App;
window.__zj_app = App;
window.__zj_save = save;
window.save = save;
window.saveNow = saveNow;
window.toast = toast;
window.switchTab = switchTab;
window.openNoteDialog = openNoteDialog;
window.saveNote = saveNote;
window.editNote = editNote;
window.calcInput = calcInput;
window.generatePassword = generatePassword;
window.toggleTodo = toggleTodo;
window.addTodo = addTodo;
window.renderTodos = renderTodos;
window.filterTodos = filterTodos;
window.renderNotes = renderNotes;
window.updateConverter = updateConverter;
window.runConvert = runConvert;
window.swapConverter = swapConverter;
window.bindTabActions = bindTabActions;
window.bindTabShortcuts = bindTabShortcuts;
window.bindNoteActions = bindNoteActions;
window.bindTodoActions = bindTodoActions;

// Init calls
bindTabActions();
bindTabShortcuts();
bindNoteActions();
bindTodoActions();

console.timeEnd('zj-os boot');

})();
