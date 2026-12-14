import type { RouteObject } from "react-router";
import { lazyRoute } from "../lazyRoute";
import { PermissionGuard } from "../components/commons/guards/PermissionGuard";
import { VIEW_JOBS } from "../../constants/permissions";
import { Chat } from "./shared";

const Events = lazyRoute(() => import("../components/events/Events.legacy"), "Events");

// CPN (Community Professional Network) pages
const CPNHub = lazyRoute(() => import("../components/cpn/CPNHub"), "CPNHub");

const CPNFeed = lazyRoute(() => import("../components/cpn/CPNFeed"), "CPNFeed");

const CPNJobs = lazyRoute(() => import("../components/cpn/CPNJobs"), "CPNJobs");

const CPNMentorship = lazyRoute(() => import("../components/cpn/CPNMentorship"), "CPNMentorship");

const CPNAIAssistant = lazyRoute(() => import("../components/cpn/CPNAIAssistant"), "CPNAIAssistant");

const MyProfessionalProfile = lazyRoute(() => import("../components/cpn/MyProfessionalProfile"), "MyProfessionalProfile");

const ProfessionalDirectory = lazyRoute(() => import("../components/cpn/ProfessionalDirectory"), "ProfessionalDirectory");

const CPNReferrals = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNReferrals");

const CPNFreelance = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNFreelance");

const CPNLearning = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNLearning");

const CPNCompanies = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNCompanies");

const CPNBusiness = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNBusiness");

const CPNStartups = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNStartups");

const CPNCollaborate = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNCollaborate");

const CPNResume = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNResume");

const CPNGamification = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNGamification");

const CPNAnalytics = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNAnalytics");

const CPNNetwork = lazyRoute(() => import("../components/cpn/CPNSubViews"), "CPNNetwork");

export const cpnRoutes: RouteObject = {
        path: "cpn",
        element: <PermissionGuard permission={VIEW_JOBS} requiredModule="JOBS"><CPNHub /></PermissionGuard>,
        children: [
          { index: true, element: <CPNFeed /> },
          { path: "feed", element: <CPNFeed /> },
          { path: "directory", element: <ProfessionalDirectory /> },
          { path: "profile", element: <MyProfessionalProfile /> },
          { path: "network", element: <CPNNetwork /> },
          { path: "jobs", element: <CPNJobs /> },
          { path: "referrals", element: <CPNReferrals /> },
          { path: "freelance", element: <CPNFreelance /> },
          { path: "mentorship", element: <CPNMentorship /> },
          { path: "learning", element: <CPNLearning /> },
          { path: "companies", element: <CPNCompanies /> },
          { path: "business", element: <CPNBusiness /> },
          { path: "startups", element: <CPNStartups /> },
          { path: "events", element: <Events /> },
          { path: "collaborate", element: <CPNCollaborate /> },
          { path: "resume", element: <CPNResume /> },
          { path: "ai-assistant", element: <CPNAIAssistant /> },
          { path: "messages", element: <Chat /> },
          { path: "gamification", element: <CPNGamification /> },
          { path: "analytics", element: <CPNAnalytics /> },
        ]
      };
