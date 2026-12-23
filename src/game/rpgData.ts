import { BadgeDef, ElementType, EntityKind, MoveDef, PartyMember } from './types';

export const TYPE_COLORS: Record<ElementType, string> = {
  normal: '#8D8B7E',
  electric: '#E2AC1D',
  water: '#3489C4',
  fire: '#D95A2B',
  grass: '#4C9A47',
  rock: '#947B58',
  flying: '#6E95C2',
};

export const TYPE_LABELS: Record<ElementType, string> = {
  normal: 'Normal',
  electric: 'Electric',
  water: 'Water',
  fire: 'Fire',
  grass: 'Grass',
  rock: 'Rock',
  flying: 'Flying',
};

export function getTypeMultiplier(attack: ElementType, defend: ElementType): number {
  if (attack === 'electric') {
    if (defend === 'water' || defend === 'flying') return 2;
    if (defend === 'rock' || defend === 'grass' || defend === 'electric') return 0.5;
  }
  if (attack === 'water') {
    if (defend === 'fire' || defend === 'rock') return 2;
    if (defend === 'water' || defend === 'grass') return 0.5;
  }
  if (attack === 'fire') {
    if (defend === 'grass') return 2;
    if (defend === 'water' || defend === 'rock' || defend === 'fire') return 0.5;
  }
  if (attack === 'grass') {
    if (defend === 'water' || defend === 'rock') return 2;
    if (defend === 'fire' || defend === 'flying' || defend === 'grass') return 0.5;
  }
  if (attack === 'rock') {
    if (defend === 'fire' || defend === 'flying') return 2;
    if (defend === 'rock') return 0.5;
  }
  if (attack === 'flying') {
    if (defend === 'grass') return 2;
    if (defend === 'rock' || defend === 'electric') return 0.5;
  }
  return 1;
}

export const MOVES: Record<string, MoveDef> = {
  tackle: { id: 'tackle', name: 'Tackle', type: 'normal', power: 36, accuracy: 98, maxPp: 24 },
  quick_dash: { id: 'quick_dash', name: 'Quick Dash', type: 'normal', power: 40, accuracy: 100, maxPp: 20 },
  spark_jolt: { id: 'spark_jolt', name: 'Spark Jolt', type: 'electric', power: 46, accuracy: 96, maxPp: 18 },
  thunder_arc: { id: 'thunder_arc', name: 'Thunder Arc', type: 'electric', power: 72, accuracy: 86, maxPp: 10 },
  water_splash: { id: 'water_splash', name: 'Water Jet', type: 'water', power: 46, accuracy: 98, maxPp: 18 },
  bubble_surge: { id: 'bubble_surge', name: 'Tide Surge', type: 'water', power: 68, accuracy: 90, maxPp: 10 },
  ember_puff: { id: 'ember_puff', name: 'Ember Puff', type: 'fire', power: 46, accuracy: 98, maxPp: 18 },
  flame_spin: { id: 'flame_spin', name: 'Flame Burst', type: 'fire', power: 70, accuracy: 88, maxPp: 10 },
  vine_snap: { id: 'vine_snap', name: 'Leaf Whip', type: 'grass', power: 46, accuracy: 96, maxPp: 18 },
  petal_gust: { id: 'petal_gust', name: 'Briar Storm', type: 'grass', power: 66, accuracy: 90, maxPp: 10 },
  rock_toss: { id: 'rock_toss', name: 'Rock Toss', type: 'rock', power: 48, accuracy: 92, maxPp: 16 },
  quake_slam: { id: 'quake_slam', name: 'Boulder Slam', type: 'rock', power: 70, accuracy: 85, maxPp: 10 },
  gust_wing: { id: 'gust_wing', name: 'Wing Gust', type: 'flying', power: 44, accuracy: 98, maxPp: 20 },
  sky_dive: { id: 'sky_dive', name: 'Sky Strike', type: 'flying', power: 64, accuracy: 92, maxPp: 12 },
};

export const BADGES: BadgeDef[] = [
  { id: 'boulder', name: 'Boulder Badge', leader: 'Brock', type: 'rock', color: '#9C8565', accent: '#E6D6BE' },
  { id: 'cascade', name: 'Cascade Badge', leader: 'Misty', type: 'water', color: '#3B95CE', accent: '#C8EDFF' },
  { id: 'thunder', name: 'Thunder Badge', leader: 'Lt. Surge', type: 'electric', color: '#E8B529', accent: '#FFF2A8' },
];

export interface ShopItemDef {
  id: 'spheres' | 'potions' | 'oranBerries' | 'sitrusBerries';
  name: string;
  price: number;
  desc: string;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  { id: 'spheres', name: 'Capture Sphere', price: 40, desc: 'Catch wild creatures in battle or sandbox.' },
  { id: 'potions', name: 'Field Potion', price: 50, desc: 'Restores 35 HP during or outside battle.' },
  { id: 'oranBerries', name: 'Oran Berry', price: 25, desc: 'Sweet berry that heals 18 HP.' },
  { id: 'sitrusBerries', name: 'Sitrus Berry', price: 65, desc: 'Golden berry that heals 48 HP.' },
];

let uidCounter = 1;
export function createPartyMember(
  kind: EntityKind,
  level: number,
  customName?: string,
  customType?: ElementType,
  customColor?: string,
  customAccent?: string
): PartyMember {
  let name = customName ?? 'Sparky';
  let type: ElementType = customType ?? 'electric';
  let color = customColor ?? '#F5C52C';
  let accent = customAccent ?? '#C9442A';
  let baseHp = 32;
  let baseAtk = 14;
  let baseDef = 10;
  let moveKeys = ['tackle', 'spark_jolt', 'quick_dash', 'thunder_arc'];

  switch (kind) {
    case 'companion':
      name = customName ?? 'Sparky';
      type = 'electric';
      color = '#F5C52C';
      accent = '#C9442A';
      baseHp = 34; baseAtk = 16; baseDef = 11;
      moveKeys = ['quick_dash', 'spark_jolt', 'tackle', 'thunder_arc'];
      break;
    case 'bird':
      name = customName ?? 'Pipwing';
      type = 'flying';
      color = '#B57A4B';
      accent = '#F3DFC1';
      baseHp = 28; baseAtk = 14; baseDef = 9;
      moveKeys = ['tackle', 'gust_wing', 'quick_dash', 'sky_dive'];
      break;
    case 'sprout_bug':
      name = customName ?? 'Leafwig';
      type = 'grass';
      color = '#56AB56';
      accent = '#D96459';
      baseHp = 30; baseAtk = 13; baseDef = 11;
      moveKeys = ['tackle', 'vine_snap', 'quick_dash', 'petal_gust'];
      break;
    case 'shell_turtle':
      name = customName ?? 'Dewshell';
      type = 'water';
      color = '#4A9BB8';
      accent = '#C48A47';
      baseHp = 36; baseAtk = 12; baseDef = 14;
      moveKeys = ['tackle', 'water_splash', 'rock_toss', 'bubble_surge'];
      break;
    case 'ember_lizard':
      name = customName ?? 'Cindertail';
      type = 'fire';
      color = '#E57A39';
      accent = '#F8D486';
      baseHp = 30; baseAtk = 16; baseDef = 10;
      moveKeys = ['tackle', 'ember_puff', 'quick_dash', 'flame_spin'];
      break;
    case 'pond_frog':
      name = customName ?? 'Ripplon';
      type = 'water';
      color = '#3A8FA6';
      accent = '#F4F1E1';
      baseHp = 29; baseAtk = 14; baseDef = 10;
      moveKeys = ['quick_dash', 'water_splash', 'vine_snap', 'bubble_surge'];
      break;
    case 'boulder':
      name = customName ?? 'Pebblet';
      type = customType ?? 'rock';
      color = customColor ?? '#968B7A';
      accent = customAccent ?? '#C7BCA8';
      baseHp = 36; baseAtk = 14; baseDef = 15;
      moveKeys = ['tackle', 'rock_toss', 'quick_dash', 'quake_slam'];
      break;
    default:
      break;
  }

  const maxHp = Math.round(baseHp + level * 6.5);
  const atk = Math.round(baseAtk + level * 2.6);
  const def = Math.round(baseDef + level * 2.2);

  return {
    uid: `pm_${uidCounter++}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    name,
    type,
    color,
    accent,
    level,
    xp: 0,
    xpToNext: level * 45,
    hp: maxHp,
    maxHp,
    atk,
    def,
    moves: moveKeys.map((k) => {
      const m = MOVES[k];
      return { def: m, pp: m.maxPp };
    }),
  };
}

export function buildTrainerTeam(npcId: string): { name: string; title: string; rewardCoins: number; badgeId?: 'boulder' | 'cascade' | 'thunder'; team: PartyMember[] } {
  if (npcId === 'leader_brock') {
    return {
      name: 'Brock',
      title: 'Stone Gym Leader',
      rewardCoins: 220,
      badgeId: 'boulder',
      team: [
        createPartyMember('boulder', 6, 'Pebblet', 'rock', '#9C8B74', '#D4C5AF'),
        createPartyMember('shell_turtle', 7, 'Cragshell', 'rock', '#7D7465', '#C2A880'),
      ],
    };
  }
  if (npcId === 'leader_misty') {
    return {
      name: 'Misty',
      title: 'Cascade Gym Leader',
      rewardCoins: 280,
      badgeId: 'cascade',
      team: [
        createPartyMember('pond_frog', 8, 'Bubblefin', 'water', '#3B95CE', '#E6F7FF'),
        createPartyMember('shell_turtle', 9, 'Tidegem', 'water', '#2D72A8', '#F2C94C'),
      ],
    };
  }
  if (npcId === 'leader_surge') {
    return {
      name: 'Lt. Surge',
      title: 'Thunder Gym Leader',
      rewardCoins: 360,
      badgeId: 'thunder',
      team: [
        createPartyMember('companion', 10, 'Voltpup', 'electric', '#F2C94C', '#3B4248'),
        createPartyMember('companion', 11, 'Zapcore', 'electric', '#E69F22', '#FFF1A6'),
      ],
    };
  }
  // Rival Gary
  return {
    name: 'Gary',
    title: 'Rival Trainer',
    rewardCoins: 140,
    team: [
      createPartyMember('bird', 4, 'Galewing', 'flying', '#A8744A', '#F3E1C8'),
      createPartyMember('ember_lizard', 5, 'Blazetail', 'fire', '#E06834', '#FFE082'),
    ],
  };
}
