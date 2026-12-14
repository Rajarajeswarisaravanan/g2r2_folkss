export const TEAM_COLOR_THEMES = [
  {
    id: 'orange',
    name: 'Burnt Orange',
    primary: '#EA580C',
    onPrimary: '#FFFFFF',
    dark: '#9A3412',
    gradient: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)',
    cardBg: 'linear-gradient(145deg, #FED7AA 0%, #FFF7ED 100%)',
    cardBorder: '#EA580C',
    pageBg: '#FFF7F1',
    sidebarBg: 'linear-gradient(180deg, #FFEDD5 0%, #FFFFFF 100%)',
    soft: '#FED7AA',
    border: '#FB923C',
    text: '#9A3412',
  },
  {
    id: 'crimson',
    name: 'Deep Crimson',
    primary: '#BE123C',
    onPrimary: '#FFFFFF',
    dark: '#881337',
    gradient: 'linear-gradient(135deg, #BE123C 0%, #9F1239 100%)',
    cardBg: 'linear-gradient(145deg, #FECDD3 0%, #FFF1F2 100%)',
    cardBorder: '#BE123C',
    pageBg: '#FFF5F7',
    sidebarBg: 'linear-gradient(180deg, #FFE4E6 0%, #FFFFFF 100%)',
    soft: '#FECDD3',
    border: '#FB7185',
    text: '#881337',
  },
  {
    id: 'pink',
    name: 'Deep Rose',
    primary: '#DB2777',
    onPrimary: '#FFFFFF',
    dark: '#831843',
    gradient: 'linear-gradient(135deg, #DB2777 0%, #9D174D 100%)',
    cardBg: 'linear-gradient(145deg, #FBCFE8 0%, #FDF2F8 100%)',
    cardBorder: '#DB2777',
    pageBg: '#FDF2F8',
    sidebarBg: 'linear-gradient(180deg, #FCE7F3 0%, #FFFFFF 100%)',
    soft: '#FBCFE8',
    border: '#F472B6',
    text: '#831843',
  },
  {
    id: 'indigo',
    name: 'Deep Indigo',
    primary: '#4338CA',
    onPrimary: '#FFFFFF',
    dark: '#312E81',
    gradient: 'linear-gradient(135deg, #4338CA 0%, #312E81 100%)',
    cardBg: 'linear-gradient(145deg, #C7D2FE 0%, #EEF2FF 100%)',
    cardBorder: '#4338CA',
    pageBg: '#F5F7FF',
    sidebarBg: 'linear-gradient(180deg, #E0E7FF 0%, #FFFFFF 100%)',
    soft: '#C7D2FE',
    border: '#818CF8',
    text: '#312E81',
  },
  {
    id: 'royal',
    name: 'Royal Blue',
    primary: '#1D4ED8',
    onPrimary: '#FFFFFF',
    dark: '#1E3A8A',
    gradient: 'linear-gradient(135deg, #1D4ED8 0%, #1E40AF 100%)',
    cardBg: 'linear-gradient(145deg, #BFDBFE 0%, #EFF6FF 100%)',
    cardBorder: '#1D4ED8',
    pageBg: '#F4F7FF',
    sidebarBg: 'linear-gradient(180deg, #DBEAFE 0%, #FFFFFF 100%)',
    soft: '#BFDBFE',
    border: '#60A5FA',
    text: '#1E3A8A',
  },
  {
    id: 'purple',
    name: 'Rich Violet',
    primary: '#7C3AED',
    onPrimary: '#FFFFFF',
    dark: '#4C1D95',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
    cardBg: 'linear-gradient(145deg, #DDD6FE 0%, #F5F3FF 100%)',
    cardBorder: '#7C3AED',
    pageBg: '#F7F5FF',
    sidebarBg: 'linear-gradient(180deg, #EDE9FE 0%, #FFFFFF 100%)',
    soft: '#DDD6FE',
    border: '#A78BFA',
    text: '#4C1D95',
  },
  {
    id: 'emerald',
    name: 'Deep Emerald',
    primary: '#047857',
    onPrimary: '#FFFFFF',
    dark: '#064E3B',
    gradient: 'linear-gradient(135deg, #047857 0%, #065F46 100%)',
    cardBg: 'linear-gradient(145deg, #A7F3D0 0%, #ECFDF5 100%)',
    cardBorder: '#047857',
    pageBg: '#F2FCF8',
    sidebarBg: 'linear-gradient(180deg, #D1FAE5 0%, #FFFFFF 100%)',
    soft: '#A7F3D0',
    border: '#34D399',
    text: '#064E3B',
  },
  {
    id: 'teal',
    name: 'Ocean Teal',
    primary: '#0F766E',
    onPrimary: '#FFFFFF',
    dark: '#134E4A',
    gradient: 'linear-gradient(135deg, #0F766E 0%, #115E59 100%)',
    cardBg: 'linear-gradient(145deg, #99F6E4 0%, #F0FDFA 100%)',
    cardBorder: '#0F766E',
    pageBg: '#F0FDFA',
    sidebarBg: 'linear-gradient(180deg, #CCFBF1 0%, #FFFFFF 100%)',
    soft: '#99F6E4',
    border: '#2DD4BF',
    text: '#134E4A',
  },
];

const LEGACY_THEME_MAP = {
  sunset: 'orange',
  rose: 'crimson',
  magenta: 'pink',
  amber: 'indigo',
  gold: 'indigo',
  cobalt: 'royal',
  violet: 'purple',
  forest: 'emerald',
  mint: 'teal',
  cyan: 'teal',
};

export function getTeamTheme(team) {
  const rawId = team?.themeColor;
  const resolvedId = LEGACY_THEME_MAP[rawId] || rawId;
  const found = TEAM_COLOR_THEMES.find((t) => t.id === resolvedId);
  if (found) return found;
  if (team?.id) {
    let hash = 0;
    for (let i = 0; i < team.id.length; i += 1) {
      hash = (hash * 31 + team.id.charCodeAt(i)) % TEAM_COLOR_THEMES.length;
    }
    return TEAM_COLOR_THEMES[Math.abs(hash) % TEAM_COLOR_THEMES.length];
  }
  return TEAM_COLOR_THEMES[4];
}

export function pickRandomTeamTheme(existingTeams = []) {
  const used = new Set(
    existingTeams
      .filter((t) => !t.archived && t.themeColor)
      .map((t) => LEGACY_THEME_MAP[t.themeColor] || t.themeColor)
  );
  const available = TEAM_COLOR_THEMES.filter((t) => !used.has(t.id));
  const pool = available.length > 0 ? available : TEAM_COLOR_THEMES;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx].id;
}
