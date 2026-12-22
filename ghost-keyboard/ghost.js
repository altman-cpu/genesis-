// Ghost keyboard: works out the faded guess to show after the cursor.
// Used by the page (window.Ghost) and by the tests (require).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Ghost = factory();
}(this, function () {
    'use strict';

    const INTEGER_TYPE = /^(?:(?:const|volatile|unsigned|signed) )*(?:int|long|short|char|size_t|ssize_t|u?int(?:8|16|32|64)_t|long long)(?: int)?$/;
    const OPERATIONS = ['++;', ' = 0;', ' += 1;', '--;', ' -= 1;'];

    // Struct members declared in the given C code.
    function members(code) {
        const found = new Map();
        const plain = code.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
        for (const [, body] of plain.matchAll(/\bstruct\s+\w*\s*\{([^{}]*)\}/g)) {
            for (const declaration of body.split(';')) {
                const match = declaration.trim().match(/^([\w\s*]+?[\s*])(\w+)(\s*\[[^\]]*\])?$/);
                if (!match) continue;
                const [, type, name, array] = match;
                const integer = !array && INTEGER_TYPE.test(type.trim().replace(/\s+/g, ' '));
                found.set(name, { name, integer });
            }
        }
        return [...found.values()];
    }

    // The best candidate that extends `typed`: most kept, then most seen, then first seen.
    // With `recall`, things kept earlier count as candidates even if no longer on the page.
    function pick(items, typed, memory, kind, recall = false, anyCase = false) {
        const fold = s => anyCase ? s.toLowerCase() : s;
        const fits = item => item.length > typed.length && fold(item).startsWith(fold(typed));
        const seen = new Map();
        for (const item of items.filter(fits)) seen.set(item, (seen.get(item) || 0) + 1);
        if (recall) {
            for (const key of Object.keys(memory)) {
                const item = key.slice(kind.length);
                if (key.startsWith(kind) && fits(item) && !seen.has(item)) seen.set(item, 0);
            }
        }
        const kept = item => memory[kind + item] || 0;
        const ranked = [...seen].sort(([a, aSeen], [b, bSeen]) => kept(b) - kept(a) || bSeen - aSeen);
        return ranked.length ? ranked[0][0] : null;
    }

    // What usually comes next when the cursor is on an empty line.
    function nextLine(before, text, known, memory) {
        const previous = before.split('\n').map(l => l.trim()).filter(Boolean).pop();
        if (!previous || !/\w/.test(previous)) return null;

        // Inside a constructor: set each number to zero, then return.
        const open = before.lastIndexOf('\n{');
        const body = open < 0 ? '' : before.slice(open);
        if (/\bzmalloc\b/.test(body) && /\bassert \(self\);/.test(body) && !/\breturn\b|\n\}/.test(body)) {
            const unset = known.find(m => m.integer && !new RegExp(`self->${m.name}\\s*=`).test(body));
            return unset ? `self->${unset.name} = 0;` : 'return self;';
        }

        const lines = text.split('\n').map(l => l.trim());
        const followers = lines.filter((line, i) => i > 0 && lines[i - 1] === previous && /\w/.test(line));
        return pick(followers, '', memory, 'line:');
    }

    // before/after: text around the cursor. files: what you are working on.
    // cache: other text to guess from. memory: { key: times kept }.
    // Returns { text, key } or null.
    function suggest({ before, after = '', files = [], cache = [] }, memory = {}) {
        if (!/^[ \t]*(\n|$)/.test(after)) return null; // only guess at the end of a line

        const line = before.slice(before.lastIndexOf('\n') + 1);
        const typed = line.trimStart();
        const known = members(files.join('\n'));
        const text = [...cache, ...files].join('\n\n');
        const guess = (whole, have, kind) => ({ text: whole.slice(have.length), key: kind + whole });

        // 1. A number held in memory: self->count  becomes  self->count++;
        let match = line.match(/^\s*(?:self|\(\*self_p\))->(\w+)([ +\-=0-9]*)$/);
        if (match && known.some(m => m.name === match[1] && m.integer)) {
            const operation = pick(OPERATIONS, match[2], memory, 'op:');
            if (operation) return guess(operation, match[2], 'op:');
        }

        // 2. A member name: self->co  becomes  self->count
        match = line.match(/(?:\bself|\(\*self_p\))->(\w*)$/);
        if (match) {
            const name = pick(known.map(m => m.name), match[1], memory, 'member:');
            if (name) return guess(name, match[1], 'member:');
        }

        // 3. A whole next line.
        if (typed === '') {
            const next = nextLine(before, text, known, memory);
            return next ? guess(next, '', 'line:') : null;
        }

        // 4. The rest of a line, or of the sentence being typed. Exact capitals win.
        const lines = text.split('\n').map(l => l.trim());
        for (const start of new Set([typed, typed.split(/[.!?]\s+/).pop()])) {
            if (start.length < 4) continue;
            const whole = pick(lines, start, memory, 'line:', true)
                || pick(lines, start, memory, 'line:', true, true);
            if (whole) return guess(whole, start, 'line:');
        }

        // 5. The rest of a word it has seen.
        match = line.match(/[A-Za-z_]\w+$/);
        if (match) {
            const word = pick(text.match(/[A-Za-z_]\w*/g) || [], match[0], memory, 'word:', true);
            if (word) return guess(word, match[0], 'word:');
        }
        return null;
    }

    // The "memory integer": how many times each guess was kept.
    function remember(memory, guess) {
        memory[guess.key] = (memory[guess.key] || 0) + 1;
        return memory[guess.key];
    }

    return { members, suggest, remember };
}));
