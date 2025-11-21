/**
 * FPL API Service
 * Fetches data from the official Fantasy Premier League API
 */

const FPL_BASE_URL = 'https://fantasy.premierleague.com/api';

// Cache for reducing API calls
const cache = new Map<string, { data: any; expires: number }>();

interface BootstrapData {
  events: GameweekInfo[];
  teams: Team[];
  elements: Player[];
}

interface GameweekInfo {
  id: number;
  name: string;
  deadline_time: string;
  finished: boolean;
  is_current: boolean;
}

interface Team {
  id: number;
  name: string;
  short_name: string;
  strength: number;
}

interface Player {
  id: number;
  web_name: string;
  team: number;
  element_type: number;
  now_cost: number;
  form: string;
  points_per_game: string;
  total_points: number;
}

interface ManagerTeam {
  id: number;
  player_first_name: string;
  player_last_name: string;
  current_event: number;
  summary_overall_points: number;
  summary_overall_rank: number;
  name: string;
}

interface ManagerPicks {
  picks: {
    element: number;
    position: number;
    is_captain: boolean;
    is_vice_captain: boolean;
  }[];
  entry_history: {
    event: number;
    points: number;
    total_points: number;
    rank: number;
    bank: number;
    value: number;
    event_transfers: number;
    event_transfers_cost: number;
  };
}

/**
 * Get cached data or fetch from API
 */
async function getCached<T>(key: string, fetcher: () => Promise<T>, ttlMinutes: number = 10): Promise<T> {
  const now = Date.now();
  const cached = cache.get(key);

  if (cached && cached.expires > now) {
    return cached.data as T;
  }

  const data = await fetcher();
  cache.set(key, { data, expires: now + ttlMinutes * 60 * 1000 });
  return data;
}

/**
 * Fetch bootstrap-static data (players, teams, gameweeks)
 */
export async function getBootstrapData(): Promise<BootstrapData> {
  return getCached('bootstrap', async () => {
    const response = await fetch(`${FPL_BASE_URL}/bootstrap-static/`);
    if (!response.ok) {
      throw new Error(`FPL API error: ${response.status}`);
    }
    return response.json();
  }, 30); // Cache for 30 minutes
}

/**
 * Get current gameweek number
 */
export async function getCurrentGameweek(): Promise<number> {
  const data = await getBootstrapData();
  const currentGW = data.events.find(event => event.is_current);
  return currentGW?.id || 1;
}

/**
 * Get manager's team info
 */
export async function getManagerTeam(teamId: number): Promise<ManagerTeam> {
  return getCached(`team-${teamId}`, async () => {
    const response = await fetch(`${FPL_BASE_URL}/entry/${teamId}/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch team ${teamId}: ${response.status}`);
    }
    return response.json();
  }, 10);
}

/**
 * Get manager's picks for a specific gameweek
 */
export async function getManagerPicks(teamId: number, gameweek?: number): Promise<ManagerPicks> {
  const gw = gameweek || await getCurrentGameweek();
  return getCached(`picks-${teamId}-${gw}`, async () => {
    const response = await fetch(`${FPL_BASE_URL}/entry/${teamId}/event/${gw}/picks/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch picks for team ${teamId}, GW ${gw}: ${response.status}`);
    }
    return response.json();
  }, 5);
}

/**
 * Get player details by ID
 */
export async function getPlayerById(playerId: number): Promise<Player | undefined> {
  const data = await getBootstrapData();
  return data.elements.find(player => player.id === playerId);
}

/**
 * Get team details by ID
 */
export async function getTeamById(teamId: number): Promise<Team | undefined> {
  const data = await getBootstrapData();
  return data.teams.find(team => team.id === teamId);
}

/**
 * Get fixtures for a specific gameweek
 */
export async function getFixtures(gameweek?: number): Promise<any[]> {
  const gw = gameweek || await getCurrentGameweek();
  return getCached(`fixtures-${gw}`, async () => {
    const response = await fetch(`${FPL_BASE_URL}/fixtures/?event=${gw}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch fixtures for GW ${gw}: ${response.status}`);
    }
    return response.json();
  }, 60);
}

/**
 * Get enriched team data with player details
 */
export async function getEnrichedTeamData(teamId: number, gameweek?: number) {
  const [bootstrapData, managerTeam, picks] = await Promise.all([
    getBootstrapData(),
    getManagerTeam(teamId),
    getManagerPicks(teamId, gameweek)
  ]);

  const enrichedPicks = picks.picks.map(pick => {
    const player = bootstrapData.elements.find(p => p.id === pick.element);
    const team = player ? bootstrapData.teams.find(t => t.id === player.team) : undefined;

    return {
      ...pick,
      player_name: player?.web_name || 'Unknown',
      team_name: team?.short_name || 'Unknown',
      position: player?.element_type || 0,
      form: player?.form || '0',
      total_points: player?.total_points || 0,
      now_cost: player?.now_cost || 0
    };
  });

  return {
    manager: managerTeam,
    picks: enrichedPicks,
    entry_history: picks.entry_history,
    current_gameweek: gameweek || await getCurrentGameweek()
  };
}

/**
 * Clear cache (useful for testing or force refresh)
 */
export function clearCache() {
  cache.clear();
}
