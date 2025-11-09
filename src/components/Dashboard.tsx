"use client";

import {
  forwardRef,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { differenceInHours, format, isBefore } from "date-fns";
import clsx from "clsx";
import {
  MarketClassification,
  BookmakerMapping,
  Competition,
  Fixture,
  IssueLog,
  Player,
  Sport,
  Team,
} from "@/types";
import { useData } from "@/context/DataContext";

type Tab = "fixtures" | "competitions" | "teams" | "players" | "mappings" | "issues";

const bookmakerVendors = ["Bet365", "FanDuel", "DraftKings", "SkyBet", "Pinnacle", "William Hill"] as const;
const pricingOwners = ["Pre-Match Trading", "Risk Management", "Automation", "Odds Compiler"] as const;
const sports = ["Football", "Basketball", "Baseball", "Tennis", "Cricket", "Rugby", "Ice Hockey"] as const satisfies readonly Sport[];
const tiers = ["Professional", "Semi-Pro", "Amateur"] as const satisfies readonly Competition["tier"][];
const marketClassifications = [
  "Match Result",
  "Total Goals",
  "Handicap",
  "Player Props",
  "Outright",
  "Special",
] as const satisfies readonly MarketClassification[];
const severityOptions = ["Low", "Medium", "High", "Critical"] as const satisfies readonly IssueLog["severity"][];

export const Dashboard = () => {
  const [activeTab, setActiveTab] = useState<Tab>("fixtures");
  const data = useData();

  const healthSummary = useMemo(() => {
    const upcomingFixtures = data.fixtures.filter((fixture) =>
      isBefore(new Date(), new Date(fixture.kickoff)),
    ).length;
    const criticalIssues = data.issues.filter((issue) => issue.severity === "Critical" && !issue.resolved);
    const unmappedFixtures = data.fixtures.filter((fixture) =>
      data.mappings.every((mapping) => mapping.fixtureId !== fixture.id),
    );
    const referenceTime = new Date();
    const staleMappings = data.mappings.filter((mapping) => {
      const lastSynced = new Date(mapping.lastSynced);
      return differenceInHours(referenceTime, lastSynced) > 24;
    });

    return {
      upcomingFixtures,
      competitions: data.competitions.length,
      totalTeams: data.teams.length,
      criticalIssues: criticalIssues.length,
      unmappedFixtures,
      staleMappings,
    };
  }, [data]);

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      <header className="border-b border-white/5 bg-slate-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Sports Integrity Control Center</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Monitor global fixtures, manage competition data, and synchronise bookmaker mappings to support
              accurate pre-match pricing.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-emerald-200">
            <p className="text-sm uppercase tracking-[0.2em] text-emerald-300">Operational Status</p>
            <p className="text-lg font-medium">{healthSummary.criticalIssues ? "Attention Required" : "Stable"}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl grow flex-col gap-6 px-6 py-8">
        <QuickStats summary={healthSummary} />
        <IntegrityAlerts unmappedFixtures={healthSummary.unmappedFixtures} staleMappings={healthSummary.staleMappings} />

        <nav className="flex flex-wrap gap-3">
          {tabOptions.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={clsx(
                "rounded-full border px-4 py-2 text-sm font-medium transition",
                activeTab === tab.value
                  ? "border-blue-400 bg-blue-500/20 text-blue-100 shadow-[0_0_20px_rgba(59,130,246,0.25)]"
                  : "border-white/10 bg-slate-800/60 text-slate-300 hover:border-blue-400/40 hover:text-blue-100",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-blue-950/40">
          {activeTab === "fixtures" && <FixturePanel />}
          {activeTab === "competitions" && <CompetitionPanel />}
          {activeTab === "teams" && <TeamPanel />}
          {activeTab === "players" && <PlayerPanel />}
          {activeTab === "mappings" && <MappingPanel />}
          {activeTab === "issues" && <IssuePanel />}
        </section>
      </main>
    </div>
  );
};

const tabOptions: { value: Tab; label: string }[] = [
  { value: "fixtures", label: "Fixtures" },
  { value: "competitions", label: "Competitions" },
  { value: "teams", label: "Teams" },
  { value: "players", label: "Players" },
  { value: "mappings", label: "Bookmaker Mappings" },
  { value: "issues", label: "Issue Log" },
];

const QuickStats = ({
  summary,
}: {
  summary: {
    upcomingFixtures: number;
    competitions: number;
    totalTeams: number;
    criticalIssues: number;
  };
}) => {
  const stats = [
    {
      label: "Upcoming Fixtures",
      value: summary.upcomingFixtures,
      trend: "+4 in last 24h",
      accent: "from-blue-400/20 to-blue-500/10 border-blue-400/40 text-blue-100",
    },
    {
      label: "Competitions",
      value: summary.competitions,
      trend: "Across all sports",
      accent: "from-purple-400/20 to-purple-500/10 border-purple-400/40 text-purple-100",
    },
    {
      label: "Registered Teams",
      value: summary.totalTeams,
      trend: "Active & regulated",
      accent: "from-amber-400/20 to-amber-500/10 border-amber-400/40 text-amber-100",
    },
    {
      label: "Critical Issues",
      value: summary.criticalIssues,
      trend: summary.criticalIssues ? "Needs triage" : "All clear",
      accent: summary.criticalIssues
        ? "from-rose-400/20 to-rose-500/10 border-rose-400/40 text-rose-100"
        : "from-emerald-400/10 to-emerald-500/10 border-emerald-400/40 text-emerald-100",
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={clsx(
            "rounded-2xl border bg-gradient-to-br p-5 shadow-lg shadow-black/30 transition hover:-translate-y-1 hover:shadow-blue-900/40",
            stat.accent,
          )}
        >
          <p className="text-xs uppercase tracking-[0.3em] text-white/60">{stat.label}</p>
          <p className="mt-3 text-3xl font-semibold">{stat.value}</p>
          <p className="mt-2 text-xs text-white/70">{stat.trend}</p>
        </div>
      ))}
    </div>
  );
};

const IntegrityAlerts = ({
  unmappedFixtures,
  staleMappings,
}: {
  unmappedFixtures: Fixture[];
  staleMappings: BookmakerMapping[];
}) => {
  if (!unmappedFixtures.length && !staleMappings.length) {
    return (
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-5 py-4 text-sm text-emerald-100">
        All fixtures are mapped to bookmakers and pricing feeds have synced within the last 24 hours.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {Boolean(unmappedFixtures.length) && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">
          <p className="font-medium">Fixture mapping required</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {unmappedFixtures.slice(0, 4).map((fixture) => (
              <li key={fixture.id}>
                {fixture.venue} · {format(new Date(fixture.kickoff), "PPp")}
              </li>
            ))}
          </ul>
          {unmappedFixtures.length > 4 && (
            <p className="mt-2 text-xs opacity-80">
              +{unmappedFixtures.length - 4} additional fixtures require bookmaker mappings.
            </p>
          )}
        </div>
      )}

      {Boolean(staleMappings.length) && (
        <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">
          <p className="font-medium">Stale pricing feeds detected</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {staleMappings.slice(0, 4).map((mapping) => (
              <li key={mapping.id}>
                {mapping.bookmaker} · Fixture #{mapping.fixtureId.slice(0, 8)} · Last sync{" "}
                {format(new Date(mapping.lastSynced), "PPp")}
              </li>
            ))}
          </ul>
          {staleMappings.length > 4 && (
            <p className="mt-2 text-xs opacity-80">
              +{staleMappings.length - 4} mappings exceeded the 24h freshness threshold.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const formContainerClasses =
  "rounded-2xl border border-white/10 bg-white/[0.02] p-5 shadow-inner shadow-black/40 backdrop-blur";

const competitionSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3),
  sport: z.enum(sports),
  region: z.string().min(2),
  governingBody: z.string().min(2),
  season: z.string().min(4),
  tier: z.enum(tiers),
  notes: z.string().optional(),
});

const competitionDefaultValues: z.infer<typeof competitionSchema> = {
  id: undefined,
  name: "",
  sport: sports[0],
  region: "",
  governingBody: "",
  season: "",
  tier: tiers[0],
  notes: "",
};

const CompetitionPanel = () => {
  const { competitions, upsertCompetition, remove } = useData();
  const { register, handleSubmit, reset, setValue, formState } = useForm<z.infer<typeof competitionSchema>>({
    resolver: zodResolver(competitionSchema),
    defaultValues: competitionDefaultValues,
  });

  const onSubmit = handleSubmit((values) => {
    upsertCompetition(values);
    reset(competitionDefaultValues);
  });

  const handleEdit = (competition: Competition) => {
    Object.entries(competition).forEach(([key, value]) => {
      setValue(key as keyof Competition, value as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Competition Details</h2>
        <p className="mt-1 text-xs text-slate-400">Capture competition metadata to support fixture integrity.</p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormTextField label="Competition Name" {...register("name")} error={formState.errors.name?.message} />
          <FormSelect
            label="Sport"
            options={sports.map((sport) => ({ label: sport, value: sport }))}
            {...register("sport")}
          />
          <FormTextField label="Region" {...register("region")} error={formState.errors.region?.message} />
          <FormTextField
            label="Governing Body"
            {...register("governingBody")}
            error={formState.errors.governingBody?.message}
          />
          <FormTextField label="Season" {...register("season")} error={formState.errors.season?.message} />
          <FormSelect
            label="Tier"
            options={tiers.map((tier) => ({ label: tier, value: tier }))}
            {...register("tier")}
          />
          <FormTextarea label="Notes" rows={3} {...register("notes")} />
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Competition
            </button>
            <button
              type="button"
              onClick={() => reset(competitionDefaultValues)}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Active Competitions</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Season</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {competitions.map((competition) => (
                <tr key={competition.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                  <td className="px-4 py-3 font-medium text-slate-100">{competition.name}</td>
                  <td className="px-4 py-3">{competition.sport}</td>
                  <td className="px-4 py-3">{competition.region}</td>
                  <td className="px-4 py-3">{competition.season}</td>
                  <td className="flex justify-end gap-2 px-4 py-3">
                    <TableButton onClick={() => handleEdit(competition)}>Edit</TableButton>
                    <TableButton onClick={() => remove("competitions", competition.id)} tone="danger">
                      Delete
                    </TableButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const TeamPanel = () => {
  const { teams, competitions, upsertTeam, remove } = useData();
  const schema = useMemo(
    () =>
      z.object({
        id: z.string().optional(),
        name: z.string().min(3),
        competitionId: z.string().min(1),
        shortName: z.string().min(2).max(5),
        venue: z.string().min(3),
        manager: z.string().min(3),
        founded: z.coerce.number().min(1800).max(new Date().getFullYear()),
        primaryColor: z.string().min(4),
        secondaryColor: z.string().min(4),
        isActive: z.coerce.boolean(),
      }),
    [],
  );

  const { register, handleSubmit, reset, setValue, formState, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      id: undefined,
      name: "",
      competitionId: competitions[0]?.id ?? "",
      shortName: "",
      venue: "",
      manager: "",
      founded: 1900,
      primaryColor: "#000000",
      secondaryColor: "#ffffff",
      isActive: true,
    },
  });

  const competitionId = watch("competitionId") as string | undefined;
  const isActiveValue = watch("isActive") as boolean | undefined;

  useEffect(() => {
    if (competitions.length && !competitionId) {
      setValue("competitionId", competitions[0].id);
    }
  }, [competitions, competitionId, setValue]);

  const onSubmit = handleSubmit((values) => {
    upsertTeam({ ...values, founded: Number(values.founded) });
    reset({
      id: undefined,
      name: "",
      competitionId: competitions[0]?.id ?? "",
      shortName: "",
      venue: "",
      manager: "",
      founded: 1900,
      primaryColor: "#000000",
      secondaryColor: "#ffffff",
      isActive: true,
    });
  });

  const handleEdit = (team: Team) => {
    Object.entries(team).forEach(([key, value]) => {
      setValue(key as keyof Team, value as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Team Profile</h2>
        <p className="mt-1 text-xs text-slate-400">
          Maintain accurate team metadata for mapping to fixture and betting feeds.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormTextField label="Team Name" {...register("name")} error={formState.errors.name?.message} />
          <FormSelect
            label="Competition"
            options={competitions.map((competition) => ({
              label: `${competition.name} (${competition.sport})`,
              value: competition.id,
            }))}
            {...register("competitionId")}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormTextField label="Short Name" {...register("shortName")} error={formState.errors.shortName?.message} />
            <FormTextField
              label="Founded"
              type="number"
              {...register("founded")}
              error={formState.errors.founded?.message as string | undefined}
            />
          </div>
          <FormTextField label="Home Venue" {...register("venue")} error={formState.errors.venue?.message} />
          <FormTextField label="Manager" {...register("manager")} error={formState.errors.manager?.message} />
          <div className="grid grid-cols-2 gap-4">
            <FormColorField label="Primary Color" {...register("primaryColor")} />
            <FormColorField label="Secondary Color" {...register("secondaryColor")} />
          </div>
          <label className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/70">
            <input
              type="checkbox"
              {...register("isActive")}
              checked={Boolean(isActiveValue)}
              className="h-4 w-4 rounded border-white/10 bg-slate-900 accent-blue-500"
            />
            Active Team
          </label>
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Team
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Registered Teams</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Competition</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => {
                const competition = competitions.find((competition) => competition.id === team.competitionId);
                return (
                  <tr key={team.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                    <td className="px-4 py-3 font-medium text-slate-100">{team.name}</td>
                    <td className="px-4 py-3">{competition ? competition.name : "—"}</td>
                    <td className="px-4 py-3">{team.manager}</td>
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]",
                          team.isActive ? "bg-emerald-500/20 text-emerald-200" : "bg-rose-500/10 text-rose-200",
                        )}
                      >
                        {team.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="flex justify-end gap-2 px-4 py-3">
                      <TableButton onClick={() => handleEdit(team)}>Edit</TableButton>
                      <TableButton onClick={() => remove("teams", team.id)} tone="danger">
                        Delete
                      </TableButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const PlayerPanel = () => {
  const { players, teams, upsertPlayer, remove } = useData();
  const schema = useMemo(
    () =>
      z.object({
        id: z.string().optional(),
        teamId: z.string().min(1),
        fullName: z.string().min(3),
        position: z.string().min(2),
        nationality: z.string().min(2),
        status: z.enum(["Active", "Injured", "Suspended", "Unavailable"]),
        dateOfBirth: z.string(),
        shirtNumber: z.coerce.number().min(0),
        remarks: z.string().optional(),
      }),
    [],
  );

  const { register, handleSubmit, reset, setValue, formState, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      id: undefined,
      teamId: teams[0]?.id ?? "",
      fullName: "",
      position: "",
      nationality: "",
      status: "Active" as Player["status"],
      dateOfBirth: "",
      shirtNumber: 0,
      remarks: "",
    },
  });

  const teamId = watch("teamId") as string | undefined;

  useEffect(() => {
    if (teams.length && !teamId) {
      setValue("teamId", teams[0].id);
    }
  }, [teams, teamId, setValue]);

  const onSubmit = handleSubmit((values) => {
    upsertPlayer({ ...values, shirtNumber: Number(values.shirtNumber) });
    reset({
      id: undefined,
      teamId: teams[0]?.id ?? "",
      fullName: "",
      position: "",
      nationality: "",
      status: "Active",
      dateOfBirth: "",
      shirtNumber: 0,
      remarks: "",
    });
  });

  const handleEdit = (player: Player) => {
    Object.entries(player).forEach(([key, value]) => {
      setValue(key as keyof Player, value as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Player Register</h2>
        <p className="mt-1 text-xs text-slate-400">
          Maintain eligibility information to support player prop markets and squad accuracy.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormSelect
            label="Team"
            options={teams.map((team) => ({ label: team.name, value: team.id }))}
            {...register("teamId")}
          />
          <FormTextField label="Full Name" {...register("fullName")} error={formState.errors.fullName?.message} />
          <FormTextField label="Position" {...register("position")} error={formState.errors.position?.message} />
          <FormTextField
            label="Nationality"
            {...register("nationality")}
            error={formState.errors.nationality?.message}
          />
          <FormSelect
            label="Status"
            options={["Active", "Injured", "Suspended", "Unavailable"].map((status) => ({
              label: status,
              value: status,
            }))}
            {...register("status")}
          />
          <FormTextField
            label="Date of Birth"
            type="date"
            {...register("dateOfBirth")}
            error={formState.errors.dateOfBirth?.message}
          />
          <FormTextField
            label="Shirt Number"
            type="number"
            {...register("shirtNumber")}
            error={formState.errors.shirtNumber?.message as string | undefined}
          />
          <FormTextarea label="Remarks" rows={3} {...register("remarks")} />
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Player
            </button>
            <button
              type="button"
              onClick={() =>
                reset({
                  id: undefined,
                  teamId: teams[0]?.id ?? "",
                  fullName: "",
                  position: "",
                  nationality: "",
                  status: "Active",
                  dateOfBirth: "",
                  shirtNumber: 0,
                  remarks: "",
                })
              }
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Player Directory</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => {
                const team = teams.find((team) => team.id === player.teamId);
                return (
                  <tr key={player.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                    <td className="px-4 py-3 font-medium text-slate-100">{player.fullName}</td>
                    <td className="px-4 py-3">{team ? team.name : "—"}</td>
                    <td className="px-4 py-3">{player.position}</td>
                    <td className="px-4 py-3">
                      <StatusPill status={player.status} />
                    </td>
                    <td className="flex justify-end gap-2 px-4 py-3">
                      <TableButton onClick={() => handleEdit(player)}>Edit</TableButton>
                      <TableButton onClick={() => remove("players", player.id)} tone="danger">
                        Delete
                      </TableButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const fixtureSchema = z.object({
  id: z.string().optional(),
  competitionId: z.string().min(1, "Competition is required"),
  homeTeamId: z.string().min(1, "Home team is required"),
  awayTeamId: z.string().min(1, "Away team is required"),
  kickoff: z.string().min(1, "Kick-off time is required"),
  venue: z.string().min(3, "Venue is required"),
  timezone: z.string().min(2, "Timezone is required"),
  status: z.enum(["Scheduled", "Delayed", "Postponed", "Cancelled", "Completed"]),
  coverage: z.enum(["Full", "Limited", "Score Only", "None"]),
  notes: z.string().optional(),
});

type FixtureFormField = keyof Pick<
  Fixture,
  "id" | "competitionId" | "homeTeamId" | "awayTeamId" | "kickoff" | "venue" | "timezone" | "status" | "coverage" | "notes"
>;

const FixturePanel = () => {
  const { fixtures, competitions, teams, upsertFixture, remove, mappings } = useData();
  const { register, handleSubmit, reset, setValue, watch, formState } = useForm({
    resolver: zodResolver(fixtureSchema),
    defaultValues: {
      id: undefined,
      competitionId: competitions[0]?.id ?? "",
      homeTeamId: teams[0]?.id ?? "",
      awayTeamId: teams[1]?.id ?? "",
      kickoff: "",
      venue: "",
      timezone: "UTC",
      status: "Scheduled" as Fixture["status"],
      coverage: "Full" as Fixture["coverage"],
      notes: "",
    },
  });

  const selectedCompetition = watch("competitionId") as string | undefined;
  const filteredTeams = useMemo(
    () => teams.filter((team) => team.competitionId === selectedCompetition),
    [teams, selectedCompetition],
  );

  useEffect(() => {
    if (competitions.length && !selectedCompetition) {
      setValue("competitionId", competitions[0].id);
    }
  }, [competitions, selectedCompetition, setValue]);

  useEffect(() => {
    if (filteredTeams.length) {
      const homeTeam = watch("homeTeamId") as string | undefined;
      const awayTeam = watch("awayTeamId") as string | undefined;
      if (filteredTeams.length && !filteredTeams.some((team) => team.id === homeTeam)) {
        setValue("homeTeamId", filteredTeams[0].id);
      }
      if (filteredTeams.length > 1 && !filteredTeams.some((team) => team.id === awayTeam) && filteredTeams[1]) {
        setValue("awayTeamId", filteredTeams[1].id);
      }
    }
  }, [filteredTeams, setValue, watch]);

  const onSubmit = handleSubmit((values) => {
    upsertFixture(values);
    reset({
      id: undefined,
      competitionId: competitions[0]?.id ?? "",
      homeTeamId: teams[0]?.id ?? "",
      awayTeamId: teams[1]?.id ?? "",
      kickoff: "",
      venue: "",
      timezone: "UTC",
      status: "Scheduled",
      coverage: "Full",
      notes: "",
    });
  });

  const handleEdit = (fixture: Fixture) => {
    const editableFields: FixtureFormField[] = [
      "id",
      "competitionId",
      "homeTeamId",
      "awayTeamId",
      "kickoff",
      "venue",
      "timezone",
      "status",
      "coverage",
      "notes",
    ];
    editableFields.forEach((field) => {
      setValue(field, fixture[field] as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[400px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Fixture Builder</h2>
        <p className="mt-1 text-xs text-slate-400">
          Ensure every scheduled event is complete with location, participants, and operational metadata.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormSelect
            label="Competition"
            options={competitions.map((competition) => ({
              label: `${competition.name} · ${competition.season}`,
              value: competition.id,
            }))}
            {...register("competitionId")}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormSelect
              label="Home Team"
              options={filteredTeams.map((team) => ({ label: team.name, value: team.id }))}
              {...register("homeTeamId")}
            />
            <FormSelect
              label="Away Team"
              options={filteredTeams.map((team) => ({ label: team.name, value: team.id }))}
              {...register("awayTeamId")}
            />
          </div>
          <FormTextField
            label="Kick-off"
            type="datetime-local"
            {...register("kickoff")}
            error={formState.errors.kickoff?.message}
          />
          <FormTextField label="Venue" {...register("venue")} error={formState.errors.venue?.message} />
          <FormTextField label="Timezone" {...register("timezone")} error={formState.errors.timezone?.message} />
          <div className="grid grid-cols-2 gap-4">
            <FormSelect
              label="Status"
              options={["Scheduled", "Delayed", "Postponed", "Cancelled", "Completed"].map((status) => ({
                label: status,
                value: status,
              }))}
              {...register("status")}
            />
            <FormSelect
              label="Coverage"
              options={["Full", "Limited", "Score Only", "None"].map((coverage) => ({
                label: coverage,
                value: coverage,
              }))}
              {...register("coverage")}
            />
          </div>
          <FormTextarea label="Notes" rows={3} {...register("notes")} />
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Fixture
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Fixture Register</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Kick-off</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Coverage</th>
                <th className="px-4 py-3">Integrity</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fixtures.map((fixture) => {
                const competition = competitions.find((competition) => competition.id === fixture.competitionId);
                const homeTeam = teams.find((team) => team.id === fixture.homeTeamId);
                const awayTeam = teams.find((team) => team.id === fixture.awayTeamId);
                const mapping = mappings.find((mapping) => mapping.fixtureId === fixture.id);
                const hasIssues =
                  fixture.integrityFlags.missingParticipants ||
                  fixture.integrityFlags.missingVenue ||
                  fixture.integrityFlags.kickoffInPast ||
                  fixture.integrityFlags.unmappedBookmakers;

                return (
                  <tr key={fixture.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {homeTeam?.name ?? "TBD"} vs {awayTeam?.name ?? "TBD"}
                      <span className="block text-[11px] uppercase tracking-[0.2em] text-white/50">
                        {competition?.name}
                      </span>
                    </td>
                    <td className="px-4 py-3">{format(new Date(fixture.kickoff), "PPp")}</td>
                    <td className="px-4 py-3">{fixture.venue}</td>
                    <td className="px-4 py-3">{fixture.coverage}</td>
                    <td className="px-4 py-3">
                      <span
                        className={clsx(
                          "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]",
                          hasIssues ? "bg-rose-500/10 text-rose-200" : "bg-emerald-500/20 text-emerald-200",
                        )}
                      >
                        {hasIssues ? "Review" : mapping ? "Healthy" : "Awaiting Mapping"}
                      </span>
                    </td>
                    <td className="flex justify-end gap-2 px-4 py-3">
                      <TableButton onClick={() => handleEdit(fixture)}>Edit</TableButton>
                      <TableButton onClick={() => remove("fixtures", fixture.id)} tone="danger">
                        Delete
                      </TableButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const mappingSchema = z.object({
  id: z.string().optional(),
  fixtureId: z.string().min(1),
  bookmaker: z.string().min(2),
  externalEventId: z.string().min(4),
  marketClassification: z.enum(marketClassifications),
  pricingOwner: z.string().min(2),
  priceStatus: z.enum(["Pending", "In Review", "Approved", "Rejected"]),
  issues: z.string().optional(),
});

type MappingFormField = keyof Pick<
  BookmakerMapping,
  "id" | "fixtureId" | "bookmaker" | "externalEventId" | "marketClassification" | "pricingOwner" | "priceStatus" | "issues"
>;

const MappingPanel = () => {
  const { mappings, fixtures, upsertMapping, remove } = useData();
  const { register, handleSubmit, reset, setValue, formState, watch } = useForm({
    resolver: zodResolver(mappingSchema),
    defaultValues: {
      id: undefined,
      fixtureId: fixtures[0]?.id ?? "",
      bookmaker: bookmakerVendors[0],
      externalEventId: "",
      marketClassification: marketClassifications[0],
      pricingOwner: pricingOwners[0],
      priceStatus: "Pending" as BookmakerMapping["priceStatus"],
      issues: "",
    },
  });

  const fixtureId = watch("fixtureId") as string | undefined;

  useEffect(() => {
    if (fixtures.length && !fixtureId) {
      setValue("fixtureId", fixtures[0].id);
    }
  }, [fixtures, fixtureId, setValue]);

  const onSubmit = handleSubmit((values) => {
    upsertMapping(values);
    reset({
      id: undefined,
      fixtureId: fixtures[0]?.id ?? "",
      bookmaker: bookmakerVendors[0],
      externalEventId: "",
      marketClassification: marketClassifications[0],
      pricingOwner: pricingOwners[0],
      priceStatus: "Pending",
      issues: "",
    });
  });

  const handleEdit = (mapping: BookmakerMapping) => {
    const editable: MappingFormField[] = [
      "id",
      "fixtureId",
      "bookmaker",
      "externalEventId",
      "marketClassification",
      "pricingOwner",
      "priceStatus",
      "issues",
    ];
    editable.forEach((field) => {
      setValue(field, mapping[field] as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Bookmaker Mapping</h2>
        <p className="mt-1 text-xs text-slate-400">
          Align internal fixtures with bookmaker event identifiers to ensure pricing accuracy.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormSelect
            label="Fixture"
            options={fixtures.map((fixture) => ({
              label: `${fixture.venue} · ${format(new Date(fixture.kickoff), "PPp")}`,
              value: fixture.id,
            }))}
            {...register("fixtureId")}
          />
          <FormSelect
            label="Bookmaker"
            options={bookmakerVendors.map((bookmaker) => ({ label: bookmaker, value: bookmaker }))}
            {...register("bookmaker")}
          />
          <FormTextField
            label="External Event ID"
            {...register("externalEventId")}
            error={formState.errors.externalEventId?.message}
          />
          <FormSelect
            label="Market Classification"
            options={marketClassifications.map((market) => ({ label: market, value: market }))}
            {...register("marketClassification")}
          />
          <FormSelect
            label="Pricing Owner"
            options={pricingOwners.map((owner) => ({ label: owner, value: owner }))}
            {...register("pricingOwner")}
          />
          <FormSelect
            label="Pricing Status"
            options={["Pending", "In Review", "Approved", "Rejected"].map((status) => ({
              label: status,
              value: status,
            }))}
            {...register("priceStatus")}
          />
          <FormTextarea label="Issues / Notes" rows={3} {...register("issues")} />
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Mapping
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Mapping Ledger</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Fixture</th>
                <th className="px-4 py-3">Bookmaker</th>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Sync</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mappings.map((mapping) => {
                const fixture = fixtures.find((fixture) => fixture.id === mapping.fixtureId);
                return (
                  <tr key={mapping.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {fixture ? format(new Date(fixture.kickoff), "MMM d • p") : "Unlinked"}
                      <span className="block text-[11px] uppercase tracking-[0.2em] text-white/50">
                        {fixture?.venue}
                      </span>
                    </td>
                    <td className="px-4 py-3">{mapping.bookmaker}</td>
                    <td className="px-4 py-3">{mapping.marketClassification}</td>
                    <td className="px-4 py-3">
                      <MappingStatus status={mapping.priceStatus} />
                    </td>
                    <td className="px-4 py-3">{format(new Date(mapping.lastSynced), "PPp")}</td>
                    <td className="flex justify-end gap-2 px-4 py-3">
                      <TableButton onClick={() => handleEdit(mapping)}>Edit</TableButton>
                      <TableButton onClick={() => remove("mappings", mapping.id)} tone="danger">
                        Delete
                      </TableButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const issueSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["Data", "Mapping", "Pricing", "Integrity"]),
  entity: z.enum(["Fixture", "Competition", "Team", "Player", "Mapping"]),
  referenceId: z.string().min(2),
  summary: z.string().min(5),
  severity: z.enum(severityOptions),
  resolved: z.boolean(),
  resolutionNote: z.string().optional(),
});

type IssueFormField = keyof z.infer<typeof issueSchema>;

const IssuePanel = () => {
  const { issues, upsertIssue, remove } = useData();
  const { register, handleSubmit, reset, setValue, watch } = useForm({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      id: undefined,
      type: "Data" as IssueLog["type"],
      entity: "Fixture" as IssueLog["entity"],
      referenceId: "",
      summary: "",
      severity: "Low" as IssueLog["severity"],
      resolved: false,
      resolutionNote: "",
    },
  });

  const onSubmit = handleSubmit((values) => {
    upsertIssue(values);
    reset({
      id: undefined,
      type: "Data",
      entity: "Fixture",
      referenceId: "",
      summary: "",
      severity: "Low",
      resolved: false,
      resolutionNote: "",
    });
  });

  const handleEdit = (issue: IssueLog) => {
    const fields: IssueFormField[] = ["id", "type", "entity", "referenceId", "summary", "severity", "resolved", "resolutionNote"];
    fields.forEach((field) => {
      setValue(field, issue[field] as never, { shouldValidate: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px,1fr]">
      <div className={formContainerClasses}>
        <h2 className="text-lg font-semibold text-blue-100">Operational Issue Tracking</h2>
        <p className="mt-1 text-xs text-slate-400">
          Document discrepancies and operational blockers to maintain transparent audit trails.
        </p>
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4 text-sm text-slate-200">
          <FormSelect
            label="Type"
            options={["Data", "Mapping", "Pricing", "Integrity"].map((type) => ({ label: type, value: type }))}
            {...register("type")}
          />
          <FormSelect
            label="Entity"
            options={["Fixture", "Competition", "Team", "Player", "Mapping"].map((entity) => ({
              label: entity,
              value: entity,
            }))}
            {...register("entity")}
          />
          <FormTextField label="Reference ID" {...register("referenceId")} />
          <FormTextarea label="Summary" rows={3} {...register("summary")} />
          <FormSelect
            label="Severity"
            options={severityOptions.map((severity) => ({ label: severity, value: severity }))}
            {...register("severity")}
          />
          <label className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/70">
            <input
              type="checkbox"
              {...register("resolved")}
              checked={Boolean(watch("resolved") as boolean | undefined)}
              className="h-4 w-4 rounded border-white/10 bg-slate-900 accent-blue-500"
            />
            Mark as Resolved
          </label>
          <FormTextarea label="Resolution Note" rows={3} {...register("resolutionNote")} />
          <div className="mt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-500 py-2 text-sm font-semibold text-white shadow transition hover:bg-blue-400"
            >
              Save Issue
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-blue-400/40 hover:text-blue-100"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-white/50">Issue Ledger</h3>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="min-w-full text-left text-xs leading-relaxed text-slate-200">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Resolved</th>
                <th className="px-4 py-3">Detected</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => (
                <tr key={issue.id} className="border-b border-white/5 bg-white/2 hover:bg-blue-500/10">
                  <td className="px-4 py-3 font-medium text-slate-100">
                    {issue.summary}
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-white/50">
                      Ref: {issue.referenceId}
                    </span>
                  </td>
                  <td className="px-4 py-3">{issue.type}</td>
                  <td className="px-4 py-3">
                    <span
                      className={clsx(
                        "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]",
                        issue.severity === "Critical"
                          ? "bg-rose-500/20 text-rose-200"
                          : issue.severity === "High"
                            ? "bg-amber-500/20 text-amber-200"
                            : "bg-emerald-500/20 text-emerald-200",
                      )}
                    >
                      {issue.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3">{issue.resolved ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">{format(new Date(issue.detectedAt), "PPp")}</td>
                  <td className="flex justify-end gap-2 px-4 py-3">
                    <TableButton onClick={() => handleEdit(issue)}>Edit</TableButton>
                    <TableButton onClick={() => remove("issues", issue.id)} tone="danger">
                      Delete
                    </TableButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

type FormFieldProps = {
  label: string;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>;

const FormTextField = forwardRef<HTMLInputElement, FormFieldProps>(({ label, error, className, ...props }, ref) => (
  <label className="flex flex-col gap-2 text-xs uppercase tracking-[0.2em] text-white/60">
    {label}
    <input
      {...props}
      ref={ref}
      className={clsx(
        "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-100 shadow-inner shadow-black/40 focus:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
        className,
      )}
    />
    {error && <span className="text-[11px] text-rose-300">{error}</span>}
  </label>
));
FormTextField.displayName = "FormTextField";

type FormSelectProps = {
  label: string;
  options: { label: string; value: string }[];
} & SelectHTMLAttributes<HTMLSelectElement>;

const FormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  ({ label, options, className, ...props }, ref) => (
    <label className="flex flex-col gap-2 text-xs uppercase tracking-[0.2em] text-white/60">
      {label}
      <select
        {...props}
        ref={ref}
        className={clsx(
          "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-100 shadow-inner shadow-black/40 focus:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
          className,
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-slate-900 text-slate-100">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  ),
);
FormSelect.displayName = "FormSelect";

type FormTextareaProps = {
  label: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(({ label, className, ...props }, ref) => (
  <label className="flex flex-col gap-2 text-xs uppercase tracking-[0.2em] text-white/60">
    {label}
    <textarea
      {...props}
      ref={ref}
      className={clsx(
        "w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-100 shadow-inner shadow-black/40 focus:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
        className,
      )}
    />
  </label>
));
FormTextarea.displayName = "FormTextarea";

const FormColorField = forwardRef<HTMLInputElement, FormFieldProps>(({ label, className, ...props }, ref) => (
  <label className="flex flex-col gap-2 text-xs uppercase tracking-[0.2em] text-white/60">
    {label}
    <input
      type="color"
      {...props}
      ref={ref}
      className={clsx(
        "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] p-1 text-sm text-slate-100 shadow-inner shadow-black/40 focus:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
        className,
      )}
    />
  </label>
));
FormColorField.displayName = "FormColorField";

const TableButton = ({ tone = "default", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "default" | "danger" }) => (
  <button
    {...props}
    className={clsx(
      "rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.2em] transition",
      tone === "danger"
        ? "border border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
        : "border border-blue-400/40 bg-blue-500/10 text-blue-100 hover:bg-blue-500/20",
      className,
    )}
  />
);

const StatusPill = ({ status }: { status: Player["status"] }) => {
  const color = {
    Active: "bg-emerald-500/20 text-emerald-200",
    Injured: "bg-amber-500/20 text-amber-200",
    Suspended: "bg-rose-500/20 text-rose-200",
    Unavailable: "bg-slate-500/20 text-slate-200",
  }[status];

  return (
    <span className={clsx("rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]", color)}>
      {status}
    </span>
  );
};

const MappingStatus = ({ status }: { status: BookmakerMapping["priceStatus"] }) => {
  const color = {
    Pending: "bg-amber-500/20 text-amber-200",
    "In Review": "bg-blue-500/20 text-blue-100",
    Approved: "bg-emerald-500/20 text-emerald-200",
    Rejected: "bg-rose-500/20 text-rose-200",
  }[status];

  return (
    <span className={clsx("rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]", color)}>
      {status}
    </span>
  );
};
