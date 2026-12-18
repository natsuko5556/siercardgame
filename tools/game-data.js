// Keep the review deck out of the default build, validation and simulations.
const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const preview = process.argv.includes('--preview');
const source = read('src/cards.json');
const data = JSON.parse(source);
if (preview) {
  const draft = JSON.parse(read('preview/deck.json'));
  Object.assign(data.characters, draft.characters);
  for (const [id, patch] of Object.entries(draft.changes)) {
    const card = data.cards.find(c => c.id === id);
    if (!card) throw new Error('Unknown preview rewrite: ' + id);
    card.text = patch.text;
    for (const side of ['left','right']) Object.assign(card[side], patch[side]);
  }
  // Only emergency interventions and PM appointments can recur within a case.
  for (const card of data.cards) if (!card.start && !card.danger) card.once = true;
  data.cards.push(...draft.cards);
  for (const [side, ids] of Object.entries(draft.reactions)) {
    for (const id of ids) {
      const card = data.cards.find(c => c.id === id);
      if (!card || card.reaction) throw new Error("Invalid reaction: " + id);
      card.reaction = side;
    }
  }
  for (const c of data.cards) {
    if (!['left', 'right'].includes(c.reaction)) throw new Error('Missing reaction: ' + c.id);
  }
  data.meta.version = "0.3.0-preview";
  draft.portraits.forEach((id, index) => { data.characters[id].portrait = index; });
  for (const p of Object.values(data.characters)) {
    if (!(p.portrait >= 0 && p.portrait < 16)) throw new Error('Missing portrait: ' + p.name);
  }
}
module.exports = { data, preview, cardsText: preview ? JSON.stringify(data) : source };
