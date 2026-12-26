// What is hidden in this place. Whoever builds the place may change `name` and `hint`. id, kind and opens stay: catalogue, shop and save count on them.
export default [
  { id: 'alley.roof', kind: 'climb', opens: ['topper', 'lantern'], name: 'Over the Roofs', hint: 'One lantern hangs higher than all the others' },
  { id: 'alley.run', kind: 'course', opens: ['trail', 'petals'], name: 'The Cat Run', hint: 'Race from the crate by the fish cakes over the roofs and through the garden' },
  { id: 'alley.yoyo', kind: 'game', opens: ['topper', 'kettle'], name: 'Water Balloons', hint: 'Lift four starred balloons without tearing all three paper hooks' },
  { id: 'alley.caps', kind: 'gather', opens: ['pattern', 'waves'], name: 'Capsules', hint: 'Five to find · two are up on the deck and the drying loft' },
  { id: 'alley.fish', kind: 'find', opens: ['sticker', 'fish'], name: 'For the Cat', hint: 'Somebody hides their dinner' },
  { id: 'alley.shrine', kind: 'find', opens: ['finish', 'lacquer'], name: 'Red Paint', hint: 'A pot of red paint, still open' },
];
