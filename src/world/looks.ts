import type { Look } from './folk'

// What each person of the orders looks like, by the same names as in src/data/people.ts.
export const looks: Readonly<Record<string, Look>> = {
  ines: { height: 1.66, skin: '#e9b48f', hair: ['ponytail', '#7a3f22'], top: ['sweater', '#e8b23c'], bottom: ['trousers', '#3f6f8a'], shoes: '#c9493b', scarf: '#2f8f8a' },
  tomasa: { height: 1.6, build: 1.35, skin: '#d99a72', hair: ['bun', '#5a4a46'], top: ['shirt', '#c9574a'], bottom: ['skirt', '#4d6272'], shoes: '#5b3d33', apron: '#fbf3e2', hat: ['kerchief', '#c9493b'] },
  nilo: { height: 1.84, build: .92, skin: '#8a5a3c', hair: ['curly', '#2a1f1c'], top: ['vest', '#3f7a5a', '#f3ead6'], bottom: ['trousers', '#4a3b35'], shoes: '#2b2a2c', beard: ['goatee', '#2a1f1c'], hat: ['bowler', '#5b3d33'] },
  elvira: { height: 1.55, build: 1.12, skin: '#eec3a2', hair: ['bob', '#d8d2c8'], top: ['coat', '#7a5a9a', '#f3ead6'], bottom: ['dress', '#e6dcc3'], shoes: '#4a3429', glasses: '#8a3f2f' },
}

// Everybody else: a town has children, old people, tall ones and wide ones.
export const neighbours: readonly Look[] = [
  { height: 1.72, build: 1.5, skin: '#e2a57e', hair: ['ring', '#e8e4dc'], top: ['overalls', '#e6dcc3', '#3f6f8a'], bottom: ['trousers', '#3f6f8a'], shoes: '#5b4632', beard: ['moustache', '#e8e4dc'], hat: ['straw', '#e0b95c'] },
  { height: 1.7, skin: '#6d4530', hair: ['braid', '#1f1918'], top: ['tee', '#ecbc47'], bottom: ['skirt', '#c9493b'], shoes: '#f3ead6' },
  { child: true, height: 1.18, skin: '#f0c4a0', hair: ['curly', '#c2652a'], top: ['tee', '#4a9fb0', '#f3ead6'], pattern: 'stripes', bottom: ['shorts', '#c98a3c'], shoes: '#d9574a' },
  { height: 1.78, build: 1.1, skin: '#d8a07a', hair: ['short', '#3a2a22'], top: ['shirt', '#b8432f'], pattern: 'checks', bottom: ['trousers', '#46525c'], shoes: '#5b3d33', beard: ['full', '#3a2a22'] },
  { height: 1.62, skin: '#f0cdb0', hair: ['long', '#e0b45c'], top: ['sweater', '#8fb8a8'], bottom: ['trousers', '#e6dcc3'], shoes: '#8a5a3a', hat: ['beret', '#c9493b'] },
  { height: 1.5, build: 1.2, skin: '#dba986', hair: ['bun', '#ece8e2'], top: ['sweater', '#c98aa8'], pattern: 'buttons', bottom: ['skirt', '#6d5a7a'], shoes: '#4a3429', glasses: '#4a4240', scarf: '#f3ead6' },
  { height: 1.88, build: .9, skin: '#4f3426', hair: ['crop', '#16110f'], top: ['tee', '#f3ead6'], bottom: ['shorts', '#2f8f8a'], shoes: '#e8b23c' },
  { child: true, height: 1.05, skin: '#a86a48', hair: ['ponytail', '#241915'], top: ['tee', '#d9574a'], bottom: ['dress', '#e58aa8'], shoes: '#f3ead6' },
  { height: 1.74, skin: '#e8b896', hair: ['short', '#8f8a84'], top: ['coat', '#c9a45a', '#3f6f8a'], bottom: ['trousers', '#3a4247'], shoes: '#2b2a2c', hat: ['cap', '#6d7a4a'], scarf: '#c9493b' },
  { height: 1.68, build: 1.25, skin: '#b87a52', hair: ['curly', '#3a241a'], top: ['shirt', '#2f8f9a'], bottom: ['trousers', '#7a5638'], shoes: '#f3ead6', glasses: '#241a16' },
  { height: 1.8, skin: '#edbf9c', hair: ['short', '#d9a441'], top: ['sweater', '#2f4f7a', '#f3ead6'], pattern: 'stripes', bottom: ['trousers', '#c9b48a'], shoes: '#8a5a3a', beard: ['full', '#c98a34'], hat: ['beanie', '#c9493b'] },
  { height: 1.58, skin: '#c98f68', hair: ['bob', '#1f1a1c'], top: ['vest', '#d98a3c', '#f3ead6'], bottom: ['shorts', '#4d6a4a'], shoes: '#5b4632', hat: ['straw', '#f0dca0'] },
  { child: true, height: 1.32, skin: '#8a5a3c', hair: ['crop', '#1c1512'], top: ['sweater', '#6d9242'], bottom: ['trousers', '#3f5a7a'], shoes: '#e8e4dc', hat: ['cap', '#e8b23c'] },
  { height: 1.7, build: 1.4, skin: '#f0c8a8', hair: ['none', '#000000'], top: ['shirt', '#f3ead6'], bottom: ['trousers', '#5a6a72'], shoes: '#2b2a2c', apron: '#3f6f8a', beard: ['moustache', '#6d4b35'], hat: ['baker', '#fffaf0'] },
  { height: 1.76, build: .95, skin: '#d09468', hair: ['long', '#4a2f22'], top: ['tee', '#ab77cc'], bottom: ['dress', '#4a8f7a'], shoes: '#c9493b' },
  { height: 1.64, skin: '#e3ab84', hair: ['ring', '#cfc9c0'], top: ['vest', '#6d4b3d', '#d8e0e2'], bottom: ['trousers', '#5a5550'], shoes: '#3a2a22', glasses: '#c9a24a', beard: ['full', '#dcd6cc'], hat: ['beret', '#46525c'] },
]
