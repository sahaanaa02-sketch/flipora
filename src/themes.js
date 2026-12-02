export const spaceSymbols = ['Lightning','Star','Diamond','Moon','Flame','Clover','Crown','Orbit','Magnet','Target','Command','Wave']
const catalogue = [
  ['space','Space',0,'A violet deck of cosmic and arcade symbols.','#bd9cff','#281d44','✦',spaceSymbols],
  ['animals','Animals',100,'A cast of familiar faces from the wild.','#f2bb8b','#42303c','🐾','🐶 🐱 🦊 🦁 🐼 🐸 🐵 🐷 🐯 🐰 🐨 🐻'],
  ['food','Food',150,'A bright assortment of snacks and sweets.','#ffc18f','#492838','🍴','🍎 🍌 🍇 🍓 🍕 🍔 🌮 🍩 🍪 🍟 🥑 🍉'],
  ['ocean','Ocean',200,'Dive below the surface with marine life.','#79dcef','#19394c','🌊','🐙 🐬 🐳 🐠 🦈 🦀 🐚 🪼 🦞 🐡 🦑 🦭'],
  ['fantasy','Fantasy',300,'Spells, relics, and creatures from a storybook.','#f2a5f2','#42274f','✧','🐉 🧙 🧚 🦄 🏰 🪄 🔮 🗡️ 🛡️ 🧝 🧞 🧜'],
  ['technology','Technology',400,'A pocket collection of devices and gadgets.','#99b7ff','#263653','⌘','💻 📱 🖱️ 🕹️ 📷 📡 📻 🤖 🔋 💾 🛰️ 🖨️'],
  ['nature','Nature',450,'Leaves, blooms, and shapes from the outdoors.','#83e4b8','#203b38','❋','🌵 🌲 🌴 🍁 🌻 🌷 🍄 🌈 🌋 🪨 🍃 🌾'],
  ['sports','Sports',500,'The gear and symbols of a dozen sports.','#ffb1a0','#482c40','◎','⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🥏 🏓 🏸 🥊 🏒'],
  ['gems','Gems',750,'Jewel tones with twelve distinct cuts and shapes.','#ffd183','#453343','◆','◆ ▲ ● ■ ⬟ ★ ✚ ▼ ◉ ⬢ ♦ ✦'],
]

const names = {
  animals: 'Dog,Cat,Fox,Lion,Panda,Frog,Monkey,Pig,Tiger,Rabbit,Koala,Bear',
  food: 'Apple,Banana,Grapes,Strawberry,Pizza,Burger,Taco,Doughnut,Cookie,Fries,Avocado,Watermelon',
  ocean: 'Octopus,Dolphin,Whale,Tropical fish,Shark,Crab,Shell,Jellyfish,Lobster,Pufferfish,Squid,Seal',
  fantasy: 'Dragon,Wizard,Fairy,Unicorn,Castle,Wand,Crystal ball,Sword,Shield,Elf,Genie,Merperson',
  technology: 'Laptop,Phone,Mouse,Joystick,Camera,Antenna,Radio,Robot,Battery,Disk,Satellite,Printer',
  nature: 'Cactus,Pine,Palm,Maple leaf,Sunflower,Tulip,Mushroom,Rainbow,Volcano,Rock,Leaves,Wheat',
  sports: 'Football,Basketball,American football,Baseball,Tennis,Volleyball,Rugby,Disc,Table tennis,Badminton,Boxing,Hockey',
  gems: 'Broad diamond,Triangle,Circle,Square,Pentagon,Star,Cross,Inverted triangle,Ring,Hexagon,Narrow diamond,Sparkle',
}

export const themes = Object.fromEntries(catalogue.map(([id, name, price, description, accent, surface, back, symbols]) =>
  [id, { id, name, price, description, accent, surface, back,
    symbols: Array.isArray(symbols) ? symbols : symbols.split(' '), names: names[id]?.split(',') ?? spaceSymbols }]))

export const avatars = ['🐱','🦊','🐸','🐼','🦉','🐙','🤖','🐲']
export const musicStyles = ['Chill Focus','Cosmic Ambient','Arcade Energy']

export function cleanName(value) {
  return typeof value === 'string' ? value.trim().normalize('NFC').replace(/\s+/g, ' ') : ''
}

export function validName(value) {
  const name = cleanName(value)
  return name.length >= 1 && [...name].length <= 24 && /^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(name)
}
