// one entry per night. turns are quarter turns clockwise for each of the nine drums.
// handles: the drums that can still be turned. chains: [a, b] means a also turns b.
export const NIGHTS = [
  { day: 'monday', price: '$20', goal: 5, handles: [0, 1, 2, 3, 4, 5, 6, 7, 8], turns: [1, 2, 0, 1, 0, 0, 3, 0, 1] },
  { day: 'tuesday', price: '$15', goal: 6, handles: [0, 1, 2, 3, 5, 6, 7, 8], turns: [0, 0, 0, 3, 1, 0, 2, 0, 1] },
  { day: 'wednesday', price: '$10', goal: 2, cold: 4, handles: [0, 1, 2, 3, 5, 7, 8], turns: [2, 1, 3, 0, 0, 2, 0, 0, 1] },
  { day: 'thursday', price: '$5', goal: 1, cold: 4, handles: [1, 2, 3, 5, 7, 8], chains: [[5, 2]], turns: [2, 1, 3, 1, 0, 3, 3, 0, 1] },
  { day: 'friday', price: '$3', goal: 0, cold: 4, handles: [1, 2, 5, 7, 8], chains: [[5, 2], [2, 1], [1, 0]], turns: [2, 2, 1, 0, 0, 3, 3, 0, 1] },
  { day: 'saturday', price: '$2', goal: 3, cold: 4, boarded: [7], handles: [1, 2, 5, 8], chains: [[8, 5], [5, 2], [2, 1], [1, 0], [0, 3]], turns: [3, 2, 3, 1, 0, 0, 3, 0, 1] },
];
