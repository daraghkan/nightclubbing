// What each owner class says in a speech bubble on the class stage and in the club. The first
// line is the class's catchphrase; add more lines to any list and they join the rotation.

import type { ClassId } from './classes';

export const CLASS_LINES: Readonly<Record<ClassId, readonly string[]>> = {
  influencer: ['Hold on, one more.', 'Is this my good side?', 'The lighting in here is unreal.'],
  dj: ['The mids sound a bit muddy.', 'Wait for the drop.', 'Can I get more in the monitor?'],
  promoter: ["I can't do plus ones.", "You're on the list. Probably.", 'Doors at ten, trust me.'],
  raver: ['Have you got any water?', "This one's a weapon.", 'Back to mine after?'],
  trustfund: ['Do you know who my dad is?', 'Put it on the card.', 'Is there a more VIP area?'],
  bartender: ['I knock off at 3.', "Last call's when I say.", 'Tap to pay is just there.'],
  bouncer: ['Not tonight.', 'Not with those shoes.', 'Whose ID is this, mate?'],
};

export const lineFor = (id: ClassId, n: number): string => {
  const lines = CLASS_LINES[id];
  return lines[((n % lines.length) + lines.length) % lines.length] ?? '';
};
