"use client";

import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { v4 as uuid } from "uuid";
import {
  BookmakerMapping,
  Competition,
  DataState,
  Fixture,
  IssueLog,
  Player,
  Team,
} from "@/types";

type Entity = Competition | Team | Fixture | Player | BookmakerMapping | IssueLog;

type Action =
  | { type: "LOAD_STATE"; payload: DataState }
  | { type: "UPSERT_COMPETITION"; payload: Competition }
  | { type: "UPSERT_TEAM"; payload: Team }
  | { type: "UPSERT_PLAYER"; payload: Player }
  | { type: "UPSERT_FIXTURE"; payload: Fixture }
  | { type: "UPSERT_MAPPING"; payload: BookmakerMapping }
  | { type: "UPSERT_ISSUE"; payload: IssueLog }
  | { type: "DELETE"; payload: { entity: keyof DataState; id: string } };

interface DataContextValue extends DataState {
  dispatch: React.Dispatch<Action>;
  upsertCompetition: (competition: Omit<Competition, "id"> & Partial<Pick<Competition, "id">>) => void;
  upsertTeam: (team: Omit<Team, "id"> & Partial<Pick<Team, "id">>) => void;
  upsertPlayer: (player: Omit<Player, "id"> & Partial<Pick<Player, "id">>) => void;
  upsertFixture: (fixture: Omit<Fixture, "id" | "integrityFlags" | "lastVerified"> & Partial<Pick<Fixture, "id">>) => void;
  upsertMapping: (mapping: Omit<BookmakerMapping, "id" | "lastSynced"> & Partial<Pick<BookmakerMapping, "id">>) => void;
  upsertIssue: (issue: Omit<IssueLog, "id" | "detectedAt"> & Partial<Pick<IssueLog, "id" | "detectedAt">>) => void;
  remove: (entity: keyof DataState, id: string) => void;
}

const STORAGE_KEY = "integrity-control-center-state";

const DataContext = createContext<DataContextValue | undefined>(undefined);

const initialState: DataState = {
  competitions: [],
  teams: [],
  players: [],
  fixtures: [],
  mappings: [],
  issues: [],
};

const dataReducer = (state: DataState, action: Action): DataState => {
  switch (action.type) {
    case "LOAD_STATE":
      return action.payload;
    case "UPSERT_COMPETITION":
      return {
        ...state,
        competitions: upsertEntity(state.competitions, action.payload),
      };
    case "UPSERT_TEAM":
      return { ...state, teams: upsertEntity(state.teams, action.payload) };
    case "UPSERT_PLAYER":
      return { ...state, players: upsertEntity(state.players, action.payload) };
    case "UPSERT_FIXTURE":
      return { ...state, fixtures: upsertEntity(state.fixtures, action.payload) };
    case "UPSERT_MAPPING":
      return { ...state, mappings: upsertEntity(state.mappings, action.payload) };
    case "UPSERT_ISSUE":
      return { ...state, issues: upsertEntity(state.issues, action.payload) };
    case "DELETE":
      return {
        ...state,
        [action.payload.entity]: (state[action.payload.entity] as Entity[]).filter(
          (item) => item.id !== action.payload.id,
        ) as never,
      };
    default:
      return state;
  }
};

const upsertEntity = <T extends Entity>(collection: T[], entity: T) => {
  const exists = collection.some((item) => item.id === entity.id);
  if (exists) {
    return collection.map((item) => (item.id === entity.id ? entity : item));
  }
  return [entity, ...collection];
};

const seedState = (): DataState => {
  const now = new Date();
  const format = (date: Date) => date.toISOString();
  const compPremier: Competition = {
    id: uuid(),
    name: "Premier League",
    sport: "Football",
    region: "England",
    governingBody: "FA",
    season: "2024/25",
    tier: "Professional",
    notes: "Top tier competition with global coverage.",
  };
  const compMLS: Competition = {
    id: uuid(),
    name: "Major League Soccer",
    sport: "Football",
    region: "USA",
    governingBody: "USSF",
    season: "2024",
    tier: "Professional",
  };
  const teamArsenal: Team = {
    id: uuid(),
    name: "Arsenal FC",
    competitionId: compPremier.id,
    shortName: "ARS",
    venue: "Emirates Stadium",
    manager: "Mikel Arteta",
    founded: 1886,
    primaryColor: "#EF0107",
    secondaryColor: "#FFFFFF",
    isActive: true,
  };
  const teamChelsea: Team = {
    id: uuid(),
    name: "Chelsea FC",
    competitionId: compPremier.id,
    shortName: "CHE",
    venue: "Stamford Bridge",
    manager: "Mauricio Pochettino",
    founded: 1905,
    primaryColor: "#034694",
    secondaryColor: "#FFFFFF",
    isActive: true,
  };
  const teamGalaxy: Team = {
    id: uuid(),
    name: "LA Galaxy",
    competitionId: compMLS.id,
    shortName: "LAG",
    venue: "Dignity Health Sports Park",
    manager: "Greg Vanney",
    founded: 1994,
    primaryColor: "#00245D",
    secondaryColor: "#FFD700",
    isActive: true,
  };
  const playerSaka: Player = {
    id: uuid(),
    teamId: teamArsenal.id,
    fullName: "Bukayo Saka",
    position: "Right Wing",
    nationality: "England",
    status: "Active",
    dateOfBirth: "2001-09-05",
    shirtNumber: 7,
  };
  const playerOdegaard: Player = {
    id: uuid(),
    teamId: teamArsenal.id,
    fullName: "Martin Ødegaard",
    position: "Attacking Midfield",
    nationality: "Norway",
    status: "Active",
    dateOfBirth: "1998-12-17",
    shirtNumber: 8,
  };
  const fixtureLondonDerby: Fixture = {
    id: uuid(),
    competitionId: compPremier.id,
    homeTeamId: teamArsenal.id,
    awayTeamId: teamChelsea.id,
    kickoff: format(new Date(now.getTime() + 1000 * 60 * 60 * 24 * 3)),
    venue: "Emirates Stadium",
    timezone: "Europe/London",
    status: "Scheduled",
    coverage: "Full",
    lastVerified: format(now),
    integrityFlags: {
      missingParticipants: false,
      missingVenue: false,
      kickoffInPast: false,
      unmappedBookmakers: false,
    },
  };
  const mappingLondonDerby: BookmakerMapping = {
    id: uuid(),
    fixtureId: fixtureLondonDerby.id,
    bookmaker: "Bet365",
    externalEventId: "BET365-PL-2024-ARS-CHE",
    lastSynced: format(now),
    marketClassification: "Match Result",
    pricingOwner: "Pre-Match Trading",
    priceStatus: "In Review",
    issues: "Awaiting odds confirmation for away team.",
  };
  const issueMappingDelay: IssueLog = {
    id: uuid(),
    type: "Mapping",
    referenceId: mappingLondonDerby.id,
    entity: "Mapping",
    summary: "Bet365 mapping awaiting confirmation.",
    severity: "Medium",
    detectedAt: format(now),
    resolved: false,
  };

  return {
    competitions: [compPremier, compMLS],
    teams: [teamArsenal, teamChelsea, teamGalaxy],
    players: [playerSaka, playerOdegaard],
    fixtures: [fixtureLondonDerby],
    mappings: [mappingLondonDerby],
    issues: [issueMappingDelay],
  };
};

const DataProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, dispatch] = useReducer(dataReducer, initialState);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as DataState;
        dispatch({ type: "LOAD_STATE", payload: parsed });
        return;
      } catch {
        // fall back to seed data
      }
    }
    const seeded = seedState();
    dispatch({ type: "LOAD_STATE", payload: seeded });
  }, []);

  useEffect(() => {
    if (state.competitions.length === 0) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const helpers = useMemo(() => {
    const upsert =
      <T extends Entity>(type: Action["type"]) =>
      (payload: T) =>
        dispatch({ type, payload } as Action);

    return {
      upsertCompetition: (competition: Omit<Competition, "id"> & Partial<Pick<Competition, "id">>) =>
        upsert<Competition>("UPSERT_COMPETITION")({
          id: competition.id ?? uuid(),
          ...competition,
        }),
      upsertTeam: (team: Omit<Team, "id"> & Partial<Pick<Team, "id">>) =>
        upsert<Team>("UPSERT_TEAM")({
          id: team.id ?? uuid(),
          ...team,
        }),
      upsertPlayer: (player: Omit<Player, "id"> & Partial<Pick<Player, "id">>) =>
        upsert<Player>("UPSERT_PLAYER")({
          id: player.id ?? uuid(),
          ...player,
        }),
      upsertFixture: (
        fixture: Omit<Fixture, "id" | "integrityFlags" | "lastVerified"> & Partial<Pick<Fixture, "id">>,
      ) =>
        upsert<Fixture>("UPSERT_FIXTURE")({
          id: fixture.id ?? uuid(),
          lastVerified: fixture.id ? new Date().toISOString() : new Date().toISOString(),
          integrityFlags: {
            missingParticipants: !fixture.homeTeamId || !fixture.awayTeamId,
            missingVenue: !fixture.venue,
            kickoffInPast: fixture.kickoff ? new Date(fixture.kickoff) < new Date() : true,
            unmappedBookmakers: true,
          },
          ...fixture,
        }),
      upsertMapping: (
        mapping: Omit<BookmakerMapping, "id" | "lastSynced"> & Partial<Pick<BookmakerMapping, "id">>,
      ) =>
        upsert<BookmakerMapping>("UPSERT_MAPPING")({
          id: mapping.id ?? uuid(),
          lastSynced: new Date().toISOString(),
          ...mapping,
        }),
      upsertIssue: (issue: Omit<IssueLog, "id" | "detectedAt"> & Partial<Pick<IssueLog, "id" | "detectedAt">>) => {
        const existing = issue.id ? state.issues.find((entry) => entry.id === issue.id) : undefined;
        upsert<IssueLog>("UPSERT_ISSUE")({
          id: issue.id ?? uuid(),
          detectedAt: existing?.detectedAt ?? issue.detectedAt ?? new Date().toISOString(),
          ...issue,
        });
      },
      remove: (entity: keyof DataState, id: string) => dispatch({ type: "DELETE", payload: { entity, id } }),
    };
  }, [state]);

  const value = useMemo<DataContextValue>(
    () => ({
      ...state,
      dispatch,
      ...helpers,
    }),
    [state, helpers],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};

export { DataProvider };
