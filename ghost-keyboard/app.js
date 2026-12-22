// Page wiring: draws the faded guess and keeps it on Tab.
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const input = $('input'), mirror = $('mirror'), header = $('header');
    const STORAGE = 'ghost-keyboard-memory';
    let memory = load();
    let guess = null;
    let dismissed = false;

    // Storage can be blocked (private windows); memory then lasts until reload.
    function load() {
        try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch { return {}; }
    }

    function save() {
        try { localStorage.setItem(STORAGE, JSON.stringify(memory)); } catch { /* see load() */ }
    }

    function update() {
        const start = input.selectionStart, end = input.selectionEnd;
        const before = input.value.slice(0, start);
        const codeMode = !$('headerBox').hidden;

        guess = start === end && !dismissed ? Ghost.suggest({
            before,
            after: input.value.slice(end),
            files: codeMode ? [header.value, input.value] : [input.value],
            cache: [Seed.phrases, Seed.header, Seed.source]
        }, memory) : null;

        // The mirror sits under the text box and holds the same text plus the guess.
        const faded = document.createElement('span');
        faded.textContent = guess ? guess.text : '';
        mirror.replaceChildren(before, faded, input.value.slice(start) + '\u200b');
        $('keep').disabled = !guess;
    }

    function type(text) {
        input.focus();
        // execCommand keeps the browser's undo history; setRangeText is the fallback.
        if (!document.execCommand('insertText', false, text)) {
            input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
            update();
        }
    }

    function keep() {
        if (!guess) return;
        const kept = guess;
        Ghost.remember(memory, kept);
        save();
        type(kept.text);
        showMemory();
    }

    function showMemory() {
        const rows = Object.entries(memory).sort((a, b) => b[1] - a[1]).map(([key, count]) => {
            const row = document.createElement('li');
            const number = document.createElement('b');
            const what = document.createElement('code');
            number.textContent = count;
            what.textContent = key.slice(key.indexOf(':') + 1).trim();
            row.append(number, what);
            return row;
        });
        if (!rows.length) {
            const row = document.createElement('li');
            row.textContent = 'Nothing yet.';
            rows.push(row);
        }
        $('memory').replaceChildren(...rows);
    }

    function show(text, codeMode) {
        $('headerBox').hidden = !codeMode;
        input.value = text;
        input.setSelectionRange(text.length, text.length);
        dismissed = false;
        update();
    }

    input.addEventListener('keydown', event => {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Tab' && !event.shiftKey) {
            if (dismissed) return; // after Esc, Tab moves to the next control as usual
            event.preventDefault();
            if (guess) keep(); else type('    ');
        } else if (event.key === 'Escape') {
            dismissed = true;
            update();
        } else if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            const line = input.value.slice(0, input.selectionStart).split('\n').pop();
            const indent = line.match(/^\s*/)[0] + (line.trimEnd().endsWith('{') ? '    ' : '');
            type('\n' + indent);
        }
    });
    input.addEventListener('input', () => { dismissed = false; update(); });
    input.addEventListener('click', update);
    header.addEventListener('input', update);
    document.addEventListener('selectionchange', () => {
        if (document.activeElement === input) update();
    });

    $('sentence').addEventListener('click', () => { show(Seed.exampleSentence, false); input.focus(); });
    $('code').addEventListener('click', () => { show(Seed.exampleCode, true); input.focus(); });
    $('keep').addEventListener('mousedown', event => event.preventDefault()); // leave the cursor alone
    $('keep').addEventListener('click', keep);
    $('forget').addEventListener('click', () => { memory = {}; save(); showMemory(); update(); });

    header.value = Seed.header;
    show(Seed.exampleSentence, false);
    showMemory();
}());
