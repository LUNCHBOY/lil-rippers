// The little signs of the tour: a top for somebody to beat, a star for the best one of a city, a bubble for who only talks, somebody nobody
// knows yet, and a pencil sketch for each kind of secret.
export const DOT = (a, b) =>
    `<svg viewBox="0 0 24 24"><path fill="${a}" d="M9 2H15L16 7H22L18 14H6L2 7H8Z"/><path fill="${b}" d="M12 14H18L22 7H12ZM8 16H16L12 23Z"/></svg>`,
  STAR = (a) =>
    `<svg viewBox="0 0 24 24"><path fill="${a}" d="M12 1L15.4 8.2L23 9.2L17.4 14.6L18.9 22.5L12 18.6L5.1 22.5L6.6 14.6L1 9.2L8.6 8.2Z"/></svg>`;
export const TALK = (a) => `<svg viewBox="0 0 24 24"><path fill="${a}" d="M5 3H19C21.500 3 23 4.500 23 7V13C23 15.500 21.500 17 19 17H12L6 22V17H5C2.500 17 1 15.500 1 13V7C1 4.500 2.500 3 5 3Z"/></svg>`,
  MAN = `<svg viewBox="0 0 100 100"><path fill="#6d5f96" d="M50 14C66 14 74 26 74 40C74 54 66 66 60 70C78 74 90 84 92 100H8C10 84 22 74 40 70C34 66 26 54 26 40C26 26 34 14 50 14Z"/></svg>`; // prettier-ignore
/** the shop has it now */
export const TAG = `<svg class="tag" viewBox="0 0 60 40" role="img" aria-label="For sale"><path fill="#ffc24a" d="M16 3H54C57 3 58 5 58 7V33C58 35 57 37 54 37H16L2 20Z"/><path fill="#e8962c" d="M5 24L2 20H58V33C58 35 57 37 54 37H16Z"/><path fill="#4a2747" d="M16 15A5 5 0 1 0 16.100 15M29 13H50V17H29ZM29 23H43V27H29Z"/></svg>`; // prettier-ignore
const pen = (d) => `<svg viewBox="0 0 48 48"><path fill="none" stroke="#6a5f8a" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`; // prettier-ignore
export const KIND = {
  climb: pen('M15 44L18 5M31 44L29 5M17 14H30M16.500 22H30.500M16 30H31M15.500 38H31.500'), // a ladder
  course: pen('M10 45L13 4M13 6C20 2 27 11 38 6L36 24C27 29 20 20 11.500 24M22 5L21 24M30 8L28.500 26'), // a flag
  gather: pen('M8 21H40L36 43H12ZM12 21C14 3 34 3 36 21M17 27L18 37M24 27V37M31 27L30 37'), // a basket
  find: pen('M20 6A14 14 0 1 0 20.100 6M30 30L43 43M13 17C14 13 17 11 20 11'), // a glass
};

// A gold pin with the object or action inside. Stars are reserved for the Riplord.
const shapes = {
  n1: 'M8 10L3 7V15L8 12Q12 17 16 12L21 15V7L16 10Q12 5 8 10Z',
  n2: 'M10 4H14V7H18L21 11H3L6 7H10ZM5 13H19L12 20Z',
  n3: 'M3 11Q10 2 17 10L21 6V17L17 13Q10 21 3 11ZM8 9A1.5 1.5 0 1 0 8.1 9Z',
  n4: 'M4 17Q1 6 20 4Q22 18 7 18L16 8Z',
  n5: 'M12 3Q5 11 6 14A6 6 0 0 0 18 14Q19 11 12 3Z',
};
export const errandPin = (id, ready = false) =>
  '<svg viewBox="0 0 28 34"><path fill="#ffce52" d="M14 33L6 24A13 13 0 1 1 22 24Z"/><path transform="translate(2 3)" fill="#492954" fill-rule="evenodd" style="stroke:none" d="' +
  (ready ? 'M3 12L6 9L10 13L18 5L21 8L10 19Z' : shapes[id]) + '"/></svg>';
