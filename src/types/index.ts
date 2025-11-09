export type Sport =
  | "Football"
  | "Basketball"
  | "Baseball"
  | "Tennis"
  | "Cricket"
  | "Rugby"
  | "Ice Hockey";

export type MarketClassification =
  | "Match Result"
  | "Total Goals"
  | "Handicap"
  | "Player Props"
  | "Outright"
  | "Special";

export interface Competition {
  id: string;
  name: string;
  sport: Sport;
  region: string;
  governingBody: string;
  season: string;
  tier: "Professional" | "Semi-Pro" | "Amateur";
  notes?: string;
}

export interface Team {
  id: string;
  name: string;
  competitionId: string;
  shortName: string;
  venue: string;
  manager: string;
  founded: number;
  primaryColor: string;
  secondaryColor: string;
  isActive: boolean;
}

export interface Player {
  id: string;
  teamId: string;
  fullName: string;
  position: string;
  nationality: string;
  status: "Active" | "Injured" | "Suspended" | "Unavailable";
  dateOfBirth: string;
  shirtNumber: number;
  remarks?: string;
}

export interface Fixture {
  id: string;
  competitionId: string;
  homeTeamId: string;
  awayTeamId: string;
  kickoff: string;
  venue: string;
  timezone: string;
  status: "Scheduled" | "Delayed" | "Postponed" | "Cancelled" | "Completed";
  coverage: "Full" | "Limited" | "Score Only" | "None";
  lastVerified: string;
  integrityFlags: {
    missingParticipants: boolean;
    missingVenue: boolean;
    kickoffInPast: boolean;
    unmappedBookmakers: boolean;
  };
  notes?: string;
}

export interface BookmakerMapping {
  id: string;
  fixtureId: string;
  bookmaker: string;
  externalEventId: string;
  lastSynced: string;
  marketClassification: MarketClassification;
  pricingOwner: string;
  priceStatus: "Pending" | "In Review" | "Approved" | "Rejected";
  issues?: string;
}

export interface IssueLog {
  id: string;
  type: "Data" | "Mapping" | "Pricing" | "Integrity";
  referenceId: string;
  entity: "Fixture" | "Competition" | "Team" | "Player" | "Mapping";
  summary: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  detectedAt: string;
  resolved: boolean;
  resolutionNote?: string;
}

export interface DataState {
  competitions: Competition[];
  teams: Team[];
  players: Player[];
  fixtures: Fixture[];
  mappings: BookmakerMapping[];
  issues: IssueLog[];
}
