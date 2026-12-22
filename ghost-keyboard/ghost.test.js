// Run with: node --test ghost-keyboard/ghost.test.js
const test = require('node:test');
const assert = require('node:assert');
const Ghost = require('./ghost.js');
const Seed = require('./seed.js');

const STRUCT = 'struct _myclass_t {\n    int filler;\n    int count;\n    char *name;\n};\n';

// Guess with the cursor at the end of `typed`.
function ghost(typed, memory = {}, after = '') {
    const found = Ghost.suggest({
        before: typed,
        after,
        files: [typed + after],
        cache: [Seed.phrases, Seed.header, Seed.source]
    }, memory);
    return found && found.text;
}

test('finishes a sentence', () => {
    assert.strictEqual(ghost(Seed.exampleSentence), 'ur message.');
});

test('finishes a sentence typed in lower case or after another sentence', () => {
    assert.strictEqual(ghost('thank you for yo'), 'ur message.');
    assert.strictEqual(ghost('Hi Sam. Let me kn'), 'ow if you have any questions.');
});

test('finishes member names after self->', () => {
    assert.strictEqual(ghost(STRUCT + '    self->'), 'filler');
    assert.strictEqual(ghost(STRUCT + '    self->co'), 'unt');
});

test('offers to change an integer member, but not a text one', () => {
    assert.strictEqual(ghost(STRUCT + '    self->count'), '++;');
    assert.strictEqual(ghost(STRUCT + '    self->count = '), '0;');
    assert.notStrictEqual(ghost(STRUCT + '    self->name'), '++;');
});

test('the most kept guess comes first', () => {
    const memory = {};
    assert.strictEqual(Ghost.remember(memory, { key: 'member:count' }), 1);
    assert.strictEqual(Ghost.remember(memory, { key: 'member:count' }), 2);
    Ghost.remember(memory, { key: 'op: = 0;' });
    assert.strictEqual(ghost(STRUCT + '    self->', memory), 'count');
    assert.strictEqual(ghost(STRUCT + '    self->count', memory), ' = 0;');
});

test('remembers a kept line that is no longer on the page', () => {
    const memory = { 'line:See you on Friday.': 1 };
    assert.strictEqual(ghost('See you', memory), ' on Friday.');
});

test('finishes a line and a word from the cache', () => {
    assert.strictEqual(ghost('    myclass_t *self = ('), 'myclass_t *) zmalloc (sizeof (myclass_t));');
    assert.strictEqual(ghost('    x = myclass_de'), 'stroy');
});

test('guesses the next line in a constructor', () => {
    let code = STRUCT + '\nmyclass_t *\nmyclass_new (void)\n{\n' +
        '    myclass_t *self = (myclass_t *) zmalloc (sizeof (myclass_t));\n    assert (self);\n    ';
    for (const expected of ['self->filler = 0;', 'self->count = 0;', 'return self;']) {
        assert.strictEqual(ghost(code), expected);
        code += expected + '\n    ';
    }
});

test('guesses the next line in a destructor', () => {
    assert.strictEqual(ghost('    if (*self_p) {\n        '), 'myclass_t *self = *self_p;');
});

test('stays quiet in the middle of a line and on an empty page', () => {
    assert.strictEqual(ghost('Thank you for yo', {}, ' friend'), null);
    assert.strictEqual(ghost(''), null);
});
