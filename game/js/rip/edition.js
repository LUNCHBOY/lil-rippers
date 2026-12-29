// Two editions of the same game. This file is the only difference between the branch main and the branch own-characters.
//   CAST    true: whoever is in the family can be picked, or somebody new is made. false: everybody makes their own character,
//           nobody finished is offered. The family still lives here: at home, in town, in the cups
//   SAVE    where the browser keeps the progress. Both editions may lie at the same address, and neither reads the other's
export const CAST = false,
  SAVE = 'lil-rippers-own';
