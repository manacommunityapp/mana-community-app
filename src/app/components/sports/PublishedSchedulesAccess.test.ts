import { describe, it, expect } from 'vitest';
import { getScheduleTabSlug, parseScheduleTabParam } from '../../../utils/sportsScheduleFilterUtils';
import {
  formatRecentResultScore,
  compareFixtureWinner,
  findFixturesForMyEvent,
} from './SportsSchedule';
import {
  resolveConfigSport,
  extractScheduleSportsAndFormats,
  groupPublishedMatches,
} from './admin/ScheduleAdminTab';
import type { ConfigInfo } from '../../../services/sports/tournamentService';

export function resolveScheduleTab(
  tabParam: string | null,
  isSportsAdminOnly: boolean,
  isAdmin: boolean,
  hasEventId: boolean
): string {
  if ((tabParam === 'published' || tabParam === 'schedule' || tabParam === 'fixtures') && isSportsAdminOnly) {
    return 'Published Schedules';
  }
  if (tabParam === 'setup' && isAdmin) return 'Setup Schedule';
  if (tabParam === 'config' && isAdmin) return 'Config';
  if (tabParam === 'manual' && isAdmin) return 'Manual';
  if (hasEventId && isAdmin) return 'Setup Schedule';
  return 'Overview';
}

export function isSportsAdminRole(userRoleSet: Set<string>): boolean {
  return (
    userRoleSet.has('SPORTS_ADMIN') ||
    userRoleSet.has('SUPER_ADMIN') ||
    userRoleSet.has('SUPERADMIN') ||
    userRoleSet.has('SUPER_ADMINISTRATOR') ||
    userRoleSet.has('ADMIN') ||
    userRoleSet.has('COMMUNITY_ADMIN') ||
    userRoleSet.has('COMMUNITYADMIN') ||
    userRoleSet.has('COMMUNITY_ADMINISTRATOR')
  );
}

describe('Published Schedules Access Control', () => {
  it('allows Admin and Sports Admin to resolve Published Schedules from tabParam', () => {
    expect(resolveScheduleTab('published', true, true, false)).toBe('Published Schedules');
    expect(resolveScheduleTab('schedule', true, true, false)).toBe('Published Schedules');
    expect(resolveScheduleTab('fixtures', true, true, false)).toBe('Published Schedules');
  });

  it('prevents regular users/residents from resolving Published Schedules from tabParam', () => {
    expect(resolveScheduleTab('published', false, false, false)).toBe('Overview');
    expect(resolveScheduleTab('schedule', false, false, false)).toBe('Overview');
    expect(resolveScheduleTab('fixtures', false, false, false)).toBe('Overview');
  });

  it('identifies Admin and Sports Admin roles correctly', () => {
    expect(isSportsAdminRole(new Set(['SPORTS_ADMIN']))).toBe(true);
    expect(isSportsAdminRole(new Set(['COMMUNITY_ADMIN']))).toBe(true);
    expect(isSportsAdminRole(new Set(['ADMIN']))).toBe(true);
    expect(isSportsAdminRole(new Set(['SUPER_ADMIN']))).toBe(true);
    expect(isSportsAdminRole(new Set(['RESIDENT']))).toBe(false);
    expect(isSportsAdminRole(new Set(['MEMBER']))).toBe(false);
    expect(isSportsAdminRole(new Set(['USER']))).toBe(false);
  });
});

export function getEligibleConfigActions(status: string): { canEdit: boolean; canPublish: boolean; canDelete: boolean } {
  const isDraft = status.toUpperCase() === 'DRAFT';
  return {
    canEdit: true,
    canPublish: isDraft,
    canDelete: isDraft,
  };
}

export interface TestMatchFixture {
  matchId: number;
  configId: number;
  configStatus: string;
  status: string;
}

export function filterFixturesForViewer(fixtures: TestMatchFixture[], isAdmin: boolean): TestMatchFixture[] {
  if (isAdmin) return fixtures;
  return fixtures.filter(f => f.configStatus.toUpperCase() !== 'DRAFT' && f.status.toUpperCase() !== 'DRAFT');
}

export function filterConfigsForViewer<T extends { status: string }>(configs: T[], isAdmin: boolean): T[] {
  if (isAdmin) return configs;
  return configs.filter(c => c.status.toUpperCase() !== 'DRAFT');
}

describe('Tournament Configuration Draft Lifecycle & Action Permissions', () => {
  it('allows Publish and Delete ONLY for DRAFT tournament configurations', () => {
    const draftActions = getEligibleConfigActions('DRAFT');
    expect(draftActions.canEdit).toBe(true);
    expect(draftActions.canPublish).toBe(true);
    expect(draftActions.canDelete).toBe(true);
  });

  it('disallows Publish and Delete for ACTIVE, LIVE, and COMPLETED configurations', () => {
    for (const status of ['ACTIVE', 'LIVE', 'COMPLETED', 'CANCELLED']) {
      const actions = getEligibleConfigActions(status);
      expect(actions.canEdit).toBe(true);
      expect(actions.canPublish).toBe(false);
      expect(actions.canDelete).toBe(false);
    }
  });
});

describe('Player Match Fixture Visibility Restrictions', () => {
  const sampleConfigs = [
    { id: 1, name: 'Box Cricket Cup', status: 'DRAFT' },
    { id: 2, name: 'Badminton League', status: 'ACTIVE' },
    { id: 3, name: 'Table Tennis Open', status: 'COMPLETED' },
  ];

  const sampleFixtures: TestMatchFixture[] = [
    { matchId: 101, configId: 1, configStatus: 'DRAFT', status: 'DRAFT' },
    { matchId: 102, configId: 1, configStatus: 'DRAFT', status: 'SCHEDULED' },
    { matchId: 201, configId: 2, configStatus: 'ACTIVE', status: 'PUBLISHED' },
    { matchId: 202, configId: 2, configStatus: 'ACTIVE', status: 'DRAFT' },
    { matchId: 301, configId: 3, configStatus: 'COMPLETED', status: 'COMPLETED' },
  ];

  it('hides all draft configs from non-admin players and residents', () => {
    const playerConfigs = filterConfigsForViewer(sampleConfigs, false);
    expect(playerConfigs.map(c => c.id)).toEqual([2, 3]);
    expect(playerConfigs.some(c => c.status === 'DRAFT')).toBe(false);
  });

  it('allows admins to view draft configs for configuration management', () => {
    const adminConfigs = filterConfigsForViewer(sampleConfigs, true);
    expect(adminConfigs.map(c => c.id)).toEqual([1, 2, 3]);
  });

  it('hides match fixtures from draft configurations or with draft status from players', () => {
    const playerFixtures = filterFixturesForViewer(sampleFixtures, false);
    expect(playerFixtures.map(f => f.matchId)).toEqual([201, 301]);
    expect(playerFixtures.every(f => f.configStatus !== 'DRAFT' && f.status !== 'DRAFT')).toBe(true);
  });

  it('retains all fixtures for organizers and admins', () => {
    const adminFixtures = filterFixturesForViewer(sampleFixtures, true);
    expect(adminFixtures.length).toBe(5);
  });
});

describe('Published Schedules <-> Setup Schedule URL Param Transitions', () => {
  it('resolves tab=published to Published Schedules and transitions to Setup Schedule for tab=setup&eventId=9', () => {
    expect(parseScheduleTabParam('published', { isAdmin: true, isSportsAdminOnly: true })).toBe('Published Schedules');
    expect(getScheduleTabSlug('Published Schedules')).toBe('published');
    expect(parseScheduleTabParam('setup', { isAdmin: true, isSportsAdminOnly: true, eventId: '9' })).toBe('Setup Schedule');
    expect(getScheduleTabSlug('Setup Schedule')).toBe('setup');
  });

  it('blocks non-admins from Setup Schedule and Published Schedules even with eventId', () => {
    expect(parseScheduleTabParam('setup', { isAdmin: false, isSportsAdminOnly: false, eventId: '9' })).toBe('Overview');
    expect(parseScheduleTabParam('published', { isAdmin: false, isSportsAdminOnly: false })).toBe('Overview');
  });
});

describe('SportsSchedule Overview & My Matches Helpers', () => {
  it('sanitizes missing or NaN result scores to em-dash', () => {
    expect(formatRecentResultScore(undefined)).toBe('—');
    expect(formatRecentResultScore('')).toBe('—');
    expect(formatRecentResultScore('NaN')).toBe('—');
    expect(formatRecentResultScore('undefined')).toBe('—');
    expect(formatRecentResultScore('142/4')).toBe('142/4');
  });

  it('determines winning side by winnerTeamId, winnerName, or parsed score', () => {
    expect(compareFixtureWinner({ winnerTeamId: 10, teamAId: 10, teamBId: 11 })).toBe('A');
    expect(compareFixtureWinner({ winnerTeamId: 11, teamAId: 10, teamBId: 11 })).toBe('B');
    expect(compareFixtureWinner({ winnerName: 'Breeze Blasters', team1: 'Imperial Strikers', team2: 'Breeze Blasters' })).toBe('B');
    expect(compareFixtureWinner({ score1: '142/4', score2: '128/8' })).toBe('A');
    expect(compareFixtureWinner({ score1: '15', score2: '21' })).toBe('B');
    expect(compareFixtureWinner({ score1: '21', score2: '21' })).toBeNull();
  });

  it('links registered My Matches entries to matching fixtures by player, partner, or event name', () => {
    const fixtures = [
      { id: -1, eventName: 'Men Singles Badminton', name: 'Open — QF #1', sport: 'Badminton', team1: 'Sandeep K', team2: 'Vikram M' },
      { id: -2, eventName: 'Box Cricket League', name: 'LEPL — Match #2', sport: 'Cricket', team1: 'Breeze Blasters', team2: 'Royals' },
    ];
    expect(
      findFixturesForMyEvent({ name: 'Men Singles Badminton', sport: 'Badminton', playerName: 'Sandeep K' }, fixtures)
    ).toHaveLength(1);
    expect(
      findFixturesForMyEvent({ name: 'Box Cricket League', sport: 'Cricket', playerName: 'Aarav' }, fixtures)
    ).toHaveLength(1);
    expect(
      findFixturesForMyEvent({ name: 'Table Tennis Open', sport: 'Table Tennis', playerName: 'Other' }, fixtures)
    ).toHaveLength(0);
  });
});

describe('Published Schedules Sport/Format Filters & Match Grouping', () => {
  const sampleConfigs = [
    {
      id: 1,
      tournamentName: 'LEPL 2026 Cricket Championship',
      tournamentType: 'GROUP_AND_KNOCKOUT',
      eventName: 'LEPL Cricket',
      eventId: 10,
      sportName: 'Cricket',
      totalTeams: 8,
      status: 'ACTIVE',
      operationalPhase: 'RUNNING',
      totalMatches: 15,
      liveMatches: 1,
    },
    {
      id: 2,
      tournamentName: 'Monsoon Badminton Smash',
      tournamentType: 'SINGLE_ELIMINATION',
      eventName: 'Badminton Singles',
      eventId: 11,
      totalTeams: 16,
      status: 'ACTIVE',
      operationalPhase: 'SCHEDULED',
      totalMatches: 15,
    },
    {
      id: 3,
      tournamentName: 'Weekend Box Cricket Cup',
      tournamentType: 'ROUND_ROBIN',
      eventName: 'Box Cricket',
      eventId: 12,
      sportName: 'Cricket',
      totalTeams: 6,
      status: 'DRAFT',
      operationalPhase: 'SCHEDULE_DRAFT',
      totalMatches: 15,
    },
  ] as ConfigInfo[];

  it('extracts sorted unique sports and tournament formats across configs', () => {
    expect(resolveConfigSport(sampleConfigs[1])).toBe('Badminton');
    const opts = extractScheduleSportsAndFormats(sampleConfigs);
    expect(opts.sports).toEqual(['Badminton', 'Cricket']);
    expect(opts.formats).toEqual(['GROUP_AND_KNOCKOUT', 'ROUND_ROBIN', 'SINGLE_ELIMINATION']);
  });

  const sampleRows = [
    { id: 1, matchNumber: 1, round: 'FINAL', scheduledAt: '2026-12-22T18:00:00Z', venueName: 'LE Box Cricket Arena' },
    { id: 2, matchNumber: 2, round: 'GROUP_A', scheduledAt: '2026-12-20T10:00:00Z', venueName: 'Clubhouse Court 1' },
    { id: 3, matchNumber: 3, round: 'SEMI_FINAL', scheduledAt: '2026-12-20T15:00:00Z', venueName: 'LE Box Cricket Arena' },
    { id: 4, matchNumber: 4, round: 'QUARTER_FINAL', scheduledAt: null, venueName: null },
  ];

  it('groups matches by STAGE in competitive progression order', () => {
    const groups = groupPublishedMatches(sampleRows, 'STAGE');
    expect(groups.map(g => g.key)).toEqual(['GROUP', 'QUARTER_FINAL', 'SEMI_FINAL', 'FINAL']);
    expect(groups.map(g => g.label)).toEqual(['Group Stage', 'Quarter Finals', 'Semi Finals', 'Grand Final']);
  });

  it('groups matches by DATE chronologically with Date TBD last', () => {
    const groups = groupPublishedMatches(sampleRows, 'DATE');
    expect(groups.map(g => g.key)).toEqual(['2026-12-20', '2026-12-22', 'TBD_DATE']);
    expect(groups[0].matches).toHaveLength(2);
  });

  it('groups matches by VENUE alphabetically with Venue TBD last', () => {
    const groups = groupPublishedMatches(sampleRows, 'VENUE');
    expect(groups.map(g => g.label)).toEqual(['Clubhouse Court 1', 'LE Box Cricket Arena', 'Venue TBD']);
    expect(groups[1].matches).toHaveLength(2);
  });

  it('returns single flat group when groupBy is NONE', () => {
    const groups = groupPublishedMatches(sampleRows, 'NONE');
    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe('ALL');
    expect(groups[0].matches).toHaveLength(4);
  });
});


