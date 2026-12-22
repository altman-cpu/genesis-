// Starting cache, so there is something to guess from before you have typed anything.
// The C text follows the class skeleton in ../zproject_skeletons.gsl.
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Seed = factory();
}(this, function () {
    'use strict';

    const phrases = [
        'Thank you for your message.',
        'Let me know if you have any questions.',
        'I will get back to you soon.',
        'Have a great day!'
    ].join('\n\n');

    const header = String.raw`//  myclass.h
typedef struct _myclass_t myclass_t;

//  Create a new myclass
myclass_t *
    myclass_new (void);

//  Destroy the myclass
void
    myclass_destroy (myclass_t **self_p);

//  Self test of this class
void
    myclass_test (bool verbose);
`;

    const source = String.raw`struct _myclass_t {
    int filler;     //  Declare class properties here
};

//  Create a new myclass

myclass_t *
myclass_new (void)
{
    myclass_t *self = (myclass_t *) zmalloc (sizeof (myclass_t));
    assert (self);
    //  Initialize class properties here
    return self;
}

//  Destroy the myclass

void
myclass_destroy (myclass_t **self_p)
{
    assert (self_p);
    if (*self_p) {
        myclass_t *self = *self_p;
        //  Free class properties here
        //  Free object itself
        free (self);
        *self_p = NULL;
    }
}

//  Self test of this class

void
myclass_test (bool verbose)
{
    printf (" * myclass: ");

    //  Simple create/destroy test
    myclass_t *self = myclass_new ();
    assert (self);
    myclass_destroy (&self);
    printf ("OK\n");
}
`;

    const exampleSentence = 'Thank you for yo';

    const exampleCode = `struct _myclass_t {
    int filler;
    int count;
};

void
myclass_add (myclass_t *self)
{
    self->`;

    return { phrases, header, source, exampleSentence, exampleCode };
}));
