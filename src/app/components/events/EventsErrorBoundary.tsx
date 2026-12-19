import { eventLog } from "../../../utils/eventLog";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/**
 * Catches render errors inside a single events page so one failing tab does not blank
 * the whole /events shell.
 */
export class EventsErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "Something went wrong while rendering this page.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env?.DEV) {
      // eslint-disable-next-line no-console
      eventLog.error("[events] render error", error, info.componentStack);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800">This events page hit an unexpected error</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md break-words">{this.state.message}</p>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Try again
        </button>
      </div>
    );
  }
}
