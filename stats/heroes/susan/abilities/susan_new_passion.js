// Balance source of truth for Nouvelle passion.
export const ABILITY = {
  id: 'susan_new_passion',
  name: 'Nouvelle passion',
  troop: 'susan',
  apCost: 0,
  acCost: 3,
  targeting: 'self',
  choiceOptions: [
    { value: 'baseball', label: 'Base-balleuse', imageKey: 'susanBaseballBat' },
    { value: 'violin', label: 'Violoniste', imageKey: 'susanViolin' },
    { value: 'samurai', label: 'Samouraï', imageKey: 'susanKatana' },
  ],
  description: 'Retire les marques de Susan présentes sur les ennemis et ouvre un choix entre ses trois passions. Son arme change avec la passion choisie.',
};
export default ABILITY;
