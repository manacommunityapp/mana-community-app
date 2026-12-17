import type { RouteObject } from "react-router";
import { useParams, useNavigate } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_SPORTS_MENU, VIEW_EVENT_REGISTRATIONS, VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD, VIEW_PLAYER_POOL, VIEW_AUCTION_RESULTS, CREATE_EDIT_SPORTS_MAIN } from "../../constants/permissions";

const SportsChallengesHub = lazyRoute(() => import("../components/sports/SportsChallengesHub"), "SportsChallengesHub");

const SportsRankingsHub = lazyRoute(() => import("../components/sports/SportsRankingsHub"), "SportsRankingsHub");

// Sports pages
const SportsLayout = lazyRoute(() => import("../components/sports/SportsLayout"), "SportsLayout");

const SportsDashboard = lazyRoute(() => import("../components/sports/SportsDashboard"), "SportsDashboard");

const SportsSchedule = lazyRoute(() => import("../components/sports/SportsSchedule"), "SportsSchedule");

const SportsAuction = lazyRoute(() => import("../components/sports/SportsAuction"), "SportsAuction");

const SportsAdmin = lazyRoute(() => import("../components/sports/admin/SportsAdmin"), "SportsAdmin");

const SportsRegister = lazyRoute(() => import("../components/sports/SportsRegister"), "SportsRegister");

const SportsMultiRegister = lazyRoute(() => import("../components/sports/SportsMultiRegister"), "SportsMultiRegister");

const MySports = lazyRoute(() => import("../components/sports/MySports"), "MySports");

const SportsAnalytics = lazyRoute(() => import("../components/sports/SportsAnalytics"), "SportsAnalytics");

const SportsTournamentBrowse = lazyRoute(() => import("../components/sports/SportsTournamentBrowse"), "SportsTournamentBrowse");

const SportsMyTeams = lazyRoute(() => import("../components/sports/SportsMyTeams"), "SportsMyTeams");

const SportsBadgeShowcase = lazyRoute(() => import("../components/sports/SportsBadgeShowcase"), "SportsBadgeShowcase");

const SportsMyAuctions = lazyRoute(() => import("../components/sports/SportsMyAuctions"), "SportsMyAuctions");

const SportsTeamRegistration = lazyRoute(() => import("../components/sports/SportsTeamRegistration"), "SportsTeamRegistration");

const SportsTrainers = lazyRoute(() => import("../components/sports/SportsTrainers"), "SportsTrainers");

const SportsVenueBrowse = lazyRoute(() => import("../components/sports/venues/SportsVenueBrowse"), "SportsVenueBrowse");

const SportsFeed = lazyRoute(() => import("../components/sports/SportsFeed"), "SportsFeed");
const SportsFanPicks = lazyRoute(() => import("../components/sports/SportsFanPicks"), "SportsFanPicks");
const SportsFanHub = lazyRoute(() => import("../components/sports/SportsFanHub"), "SportsFanHub");

const SportsMatchmaking = lazyRoute(() => import("../components/sports/SportsMatchmaking"), "SportsMatchmaking");

const SportsMessages = lazyRoute(() => import("../components/sports/SportsMessages"), "SportsMessages");

const SportsInsuranceWidget = lazyRoute(() => import("../components/sports/SportsInsuranceWidget"), "SportsInsuranceWidget");

const SportsVenueDetail = lazyRoute(() => import("../components/sports/venues/SportsVenueDetail"), "SportsVenueDetail");

function TeamRegisterPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  return <SportsTeamRegistration eventId={Number(eventId)} onClose={() => navigate(-1)} />;
}

const MatchDetailPage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "MatchDetailPage");

const MatchLivePage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "MatchLivePage");

const MatchScorePage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "MatchScorePage");

const GenericMatchLivePage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "GenericMatchLivePage");

const GenericMatchScorePage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "GenericMatchScorePage");

const LeaderboardPage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "LeaderboardPage");

const RaceResultsPage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "RaceResultsPage");

const RaceScorePage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "RaceScorePage");

const MatchStreamPage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "MatchStreamPage");

const MatchStreamControlPage = lazyRoute(() => import("../components/sports/pages/SportsRoutePages"), "MatchStreamControlPage");

export const sportsRoutes: RouteObject = {
        path: "sports",
        Component: SportsLayout,
        children: [
          { 
            index: true, 
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsDashboard /></PermissionGuard> 
          },
          { 
            path: "my-sports", 
            element: <PermissionGuard sportsAdminOnly permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><MySports /></PermissionGuard> 
          },
          {
            path: "tournaments",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsTournamentBrowse /></PermissionGuard>
          },
          {
            path: "my-teams",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsMyTeams /></PermissionGuard>
          },
          {
            path: "badges",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsBadgeShowcase /></PermissionGuard>
          },
          {
            path: "feed",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFeed /></PermissionGuard>
          },
          {
            path: "fan-picks",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFanPicks /></PermissionGuard>
          },
          {
            path: "fan-zone",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsFanHub /></PermissionGuard>
          },
          {
            path: "find-players",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsMatchmaking /></PermissionGuard>
          },
          {
            path: "messages",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsMessages /></PermissionGuard>
          },
          {
            path: "insurance",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsInsuranceWidget /></PermissionGuard>
          },
          {
            path: "my-auctions",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG]} requiredModule="SPORTS"><SportsMyAuctions /></PermissionGuard>
          },
          {
            path: "team-register/:eventId",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><TeamRegisterPage /></PermissionGuard>
          },
          {
            path: "register",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><MySports /></PermissionGuard>
          },
          {
            path: "register/:eventUuid",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><SportsRegister /></PermissionGuard>
          },
          {
            path: "register-tournament/:tournamentId",
            element: <PermissionGuard permission={VIEW_EVENT_REGISTRATIONS} requiredModule="SPORTS"><SportsMultiRegister /></PermissionGuard>
          },
          {
            path: "schedule",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsSchedule /></PermissionGuard>
          },
          {
            path: "schedule/:eventId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsSchedule /></PermissionGuard>
          },
          {
            path: "trainers",
            element: <PermissionGuard superAdminOnly requiredModule="SPORTS"><SportsTrainers /></PermissionGuard>
          },
          {
            path: "venues",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsVenueBrowse /></PermissionGuard>
          },
          {
            path: "venues/:venueId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsVenueDetail /></PermissionGuard>
          },
          {
            path: "auction",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD, VIEW_PLAYER_POOL, VIEW_EVENT_REGISTRATIONS, VIEW_AUCTION_RESULTS]} requiredModule="SPORTS"><SportsAuction /></PermissionGuard>
          },
          {
            path: "auction/:eventId",
            element: <PermissionGuard anyPermissions={[VIEW_LIVE_AUCTION, VIEW_AUCTION_CONFIG, VIEW_TEAMS_DASHBOARD, VIEW_PLAYER_POOL, VIEW_EVENT_REGISTRATIONS, VIEW_AUCTION_RESULTS]} requiredModule="SPORTS"><SportsAuction /></PermissionGuard>
          },
          { 
            path: "admin", 
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><SportsAdmin /></PermissionGuard> 
          },
          {
            path: "analytics",
            element: <PermissionGuard sportsAdminOnly requiredModule="SPORTS"><SportsAnalytics /></PermissionGuard>
          },
          {
            path: "match/:matchId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchDetailPage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/live",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchLivePage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><MatchScorePage /></PermissionGuard>,
          },
          {
            path: "match/generic/:matchId/live",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><GenericMatchLivePage /></PermissionGuard>,
          },
          {
            path: "match/generic/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><GenericMatchScorePage /></PermissionGuard>,
          },
          {
            path: "leaderboard",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><LeaderboardPage /></PermissionGuard>,
          },
          {
            path: "leaderboard/:tournamentId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><LeaderboardPage /></PermissionGuard>,
          },
          {
            path: "race/:matchId",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><RaceResultsPage /></PermissionGuard>,
          },
          {
            path: "race/:matchId/score",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><RaceScorePage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/stream",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><MatchStreamPage /></PermissionGuard>,
          },
          {
            path: "match/:matchId/stream/manage",
            element: <PermissionGuard permission={CREATE_EDIT_SPORTS_MAIN} requiredModule="SPORTS"><MatchStreamControlPage /></PermissionGuard>,
          },
          {
            path: "challenge",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsChallengesHub /></PermissionGuard>,
          },
          {
            path: "challenges",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsChallengesHub /></PermissionGuard>,
          },
          {
            path: "rankings",
            element: <PermissionGuard permission={VIEW_SPORTS_MENU} requiredModule="SPORTS"><SportsRankingsHub /></PermissionGuard>,
          },
        ],
      };
