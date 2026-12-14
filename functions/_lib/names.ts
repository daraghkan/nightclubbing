// Club names as other players see them. Names with a word from this list show as "A new club" instead.
// The list is short on purpose and catches the obvious; the owner can add to it.

// Words that are also inside ordinary names are left out (cock in Cocktail, rape in Grape, spic in Spice).
const BLOCKED = [
  'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'faggot', 'retard', 'whore', 'slut', 'nazi', 'hitler',
  'kike', 'tranny', 'pussy', 'porn', 'wank', 'twat', 'bastard', 'rapist',
];

// Folds look-alike letters and drops anything that is not a letter, so "F.u-c k" and "5h1t" still match.
const fold = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[0@]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't')
    .replace(/[^a-z]/g, '');

export const FALLBACK_NAME = 'A new club';

export const publicName = (name: string): string => {
  const folded = fold(name);
  return BLOCKED.some((word) => folded.includes(word)) ? FALLBACK_NAME : name;
};
