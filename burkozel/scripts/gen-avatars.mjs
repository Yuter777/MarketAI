// Run from a folder with @dicebear/core and @dicebear/collection installed:
//   node scripts/gen-avatars.mjs public/avatars
// 24 colourful "Avataaars" people (Pablo Stanley, free for personal and commercial use), generated locally with DiceBear.
import { createAvatar } from '@dicebear/core';
import { avataaars } from '@dicebear/collection';
import fs from 'fs';
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
// [top, hairColor, skin, facialHair|null, clothing, clothesColor, eyes, eyebrows, mouth, accessories|null, background, hatColor?]
const P = [
  ['shortFlat', '2c1b18', 'edb98a', null, 'hoodie', '5199e4', 'default', 'defaultNatural', 'smile', null, 'b6e3f4'], // 1 Aziz
  ['straight01', '4a312c', 'ffdbb4', null, 'shirtScoopNeck', 'ff488e', 'happy', 'defaultNatural', 'smile', null, 'ffd5dc'],
  ['theCaesarAndSidePart', '724133', 'd08b5b', null, 'blazerAndShirt', '262e33', 'default', 'raisedExcitedNatural', 'twinkle', null, 'c1f0d4'],
  ['longButNotTooLong', '2c1b18', 'edb98a', null, 'shirtVNeck', 'ffafb9', 'happy', 'defaultNatural', 'smile', null, 'c0aede'], // 4 Dilnoza
  ['shortCurly', '2c1b18', 'ae5d29', null, 'collarAndSweater', '25557c', 'default', 'default', 'smile', 'prescription02', 'ffdfbf'],
  ['bun', 'b58143', 'ffdbb4', null, 'overall', '65c9ff', 'wink', 'raisedExcitedNatural', 'twinkle', null, 'f9e79f'],
  ['shortRound', '2c1b18', 'edb98a', 'beardMedium', 'blazerAndSweater', '3c4f5c', 'default', 'defaultNatural', 'smile', null, 'aed6f1'], // 7 Rustam
  ['curvy', '724133', 'd08b5b', null, 'hoodie', 'ff5c5c', 'happy', 'default', 'smile', null, 'd1d4f9'],
  ['shortWaved', 'b58143', 'ffdbb4', null, 'shirtCrewNeck', '65c9ff', 'squint', 'upDownNatural', 'smile', null, 'c1f0d4'],
  ['hijab', '2c1b18', 'edb98a', null, 'shirtScoopNeck', 'b1e2ff', 'happy', 'defaultNatural', 'smile', null, 'ffd5dc', '5199e4'],
  ['sides', '4a312c', 'edb98a', 'beardLight', 'shirtVNeck', '929598', 'default', 'flatNatural', 'twinkle', 'round', 'ffdfbf'],
  ['miaWallace', '2c1b18', 'ffdbb4', null, 'blazerAndShirt', '262e33', 'default', 'raisedExcitedNatural', 'smile', null, 'b6e3f4'],
  ['winterHat02', '2c1b18', 'edb98a', null, 'hoodie', '25557c', 'happy', 'default', 'smile', null, 'aed6f1', 'ff5c5c'],
  ['frida', '4a312c', 'd08b5b', null, 'shirtVNeck', 'ff488e', 'default', 'defaultNatural', 'smile', null, 'f9e79f'],
  ['theCaesar', '2c1b18', '614335', null, 'shirtCrewNeck', 'ffffb1', 'default', 'defaultNatural', 'smile', null, 'c0aede'],
  ['straightAndStrand', 'd6b370', 'ffdbb4', null, 'blazerAndSweater', '5199e4', 'wink', 'default', 'smile', null, 'c1f0d4'],
  ['shaggy', '724133', 'edb98a', 'moustacheFancy', 'collarAndSweater', 'a7ffc4', 'default', 'raisedExcitedNatural', 'smile', null, 'ffd5dc'],
  ['bigHair', '2c1b18', 'ae5d29', null, 'overall', 'ffafb9', 'happy', 'defaultNatural', 'smile', null, 'd1d4f9'],
  ['turban', 'e8e1e1', 'edb98a', 'beardMajestic', 'blazerAndShirt', '3c4f5c', 'default', 'defaultNatural', 'smile', null, 'f9e79f', 'e6e6e6'],
  ['curly', '2c1b18', 'd08b5b', null, 'hoodie', 'a7ffc4', 'happy', 'raisedExcitedNatural', 'twinkle', null, 'aed6f1'],
  ['shortFlat', 'e8e1e1', 'ffdbb4', 'beardLight', 'blazerAndSweater', '25557c', 'default', 'defaultNatural', 'smile', 'prescription01', 'c1f0d4'],
  ['straight02', 'a55728', 'ffdbb4', null, 'shirtScoopNeck', '65c9ff', 'default', 'default', 'smile', null, 'ffdfbf'],
  ['shavedSides', '2c1b18', 'edb98a', null, 'shirtVNeck', 'ff5c5c', 'wink', 'raisedExcited', 'smile', 'sunglasses', 'b6e3f4'],
  ['winterHat03', '4a312c', 'ffdbb4', null, 'hoodie', '5199e4', 'happy', 'defaultNatural', 'smile', null, 'c0aede', 'ffafb9'],
];
P.forEach((p, i) => {
  const [top, hair, skin, beard, clothing, clothes, eyes, brows, mouth, acc, bg, hat] = p;
  const svg = createAvatar(avataaars, {
    seed: `bura-${i + 1}`,
    top: [top], topProbability: 100, hairColor: [hair], hatColor: [hat || '262e33'],
    skinColor: [skin],
    facialHair: beard ? [beard] : undefined, facialHairProbability: beard ? 100 : 0, facialHairColor: [hair],
    clothing: [clothing], clothesColor: [clothes],
    eyes: [eyes], eyebrows: [brows], mouth: [mouth],
    accessories: acc ? [acc] : undefined, accessoriesProbability: acc ? 100 : 0, accessoriesColor: ['262e33'],
    backgroundColor: [bg], radius: 50, scale: 112, translateY: 7,
  }).toString();
  fs.writeFileSync(`${out}/av-${String(i + 1).padStart(2, '0')}.svg`, svg);
});
console.log('ok', P.length);
