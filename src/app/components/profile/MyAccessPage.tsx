import { MyAccessView, PageHeader } from "@manacommunityapp/ui-kit";
import { myAccessService } from "../../../services/admin/accessControlService";

export function MyAccessPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 text-left">
      <PageHeader title="My access" description="Ask for a role in your society. An administrator decides, and you get a notification." />
      <MyAccessView client={myAccessService} />
    </div>
  );
}
