import { RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router } from "./routes";
import { ToastContainer } from "react-toastify";
import { Toaster } from "sonner";
import "react-toastify/dist/ReactToastify.css";
import { ConsentBanner } from "./components/commons/privacy/ConsentBanner";
import { PendingSyncBanner } from "./components/commons/PendingSyncBanner";
import { initRequestQueueSync } from "../lib/requestQueue";
import { replayQueuedRequest } from "../services/common/replayQueuedRequest";
import { showApiError } from "./components/commons/ApiErrorToast";
import { SampleDataBanner } from "./components/commons/SampleDataBanner";
import { LoginWelcomeToast } from "./components/commons/login/LoginWelcomeToast";

// Replay queued writes on start-up and when the browser comes back online
initRequestQueueSync(replayQueuedRequest);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 2 * 60 * 1000, // 2 minutes fresh cache — avoids redundant refetches on navigation
      gcTime: 10 * 60 * 1000,   // 10 minutes garbage-collection retention
      retry: 1,
    },
    mutations: {
      onError: (err) => showApiError(err),
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <SampleDataBanner />
      <LoginWelcomeToast />
      <Toaster position="top-right" richColors closeButton />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
      />
      {/* DPDP Act 2023 s.6 — consent banner for non-essential trackers */}
      <ConsentBanner />
      <PendingSyncBanner />
    </QueryClientProvider>
  );
}

