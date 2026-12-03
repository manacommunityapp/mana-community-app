import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EducationS3UploadField } from './EducationS3UploadField';

interface Props {
  institutionId: number;
  communityId?: number;
  mode: 'family' | 'groups' | 'career' | 'ecosystem';
  students: EducationRecord[];
  sections: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationCommunityPanel({ institutionId, communityId = 0, mode, students, sections }: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const [studentId, setStudentId] = useState<number>(0);
  const sid = studentId || Number(students[0]?.id ?? 0);

  // Messaging & Buddy
  const [staffMsg, setStaffMsg] = useState({ subject: '', body: '' });
  const [parentReply, setParentReply] = useState({ staffUserId: '', subject: '', body: '' });
  const [buddyQ, setBuddyQ] = useState('');
  const [buddyAnswer, setBuddyAnswer] = useState('');

  // Parent groups
  const [groupForm, setGroupForm] = useState({ name: '', description: '', sectionId: '' });
  const [selectedGroupId, setSelectedGroupId] = useState<number>(0);
  const [postBody, setPostBody] = useState('');

  // Career & Alumni
  const [alumForm, setAlumForm] = useState({ graduationYear: '2026', qualification: '', currentOrganization: '', visibility: 'NETWORK', availableToMentor: true });
  const [connectProfileId, setConnectProfileId] = useState('');
  const [employerForm, setEmployerForm] = useState({ name: '', contactEmail: '' });
  const [jobForm, setJobForm] = useState({ employerId: '', title: '', description: '', employmentType: 'FULL_TIME', applicationDeadline: '' });
  const [applyJobId, setApplyJobId] = useState('');
  const [resumeMediaId, setResumeMediaId] = useState('');
  const [reviewAppId, setReviewAppId] = useState('');
  const [reviewAppStatus, setReviewAppStatus] = useState('SHORTLISTED');

  // Ecosystem: Sports, Marketplace & Inter-Community Network
  const [leagueDivisionFilter, setLeagueDivisionFilter] = useState('');
  const [leagueForm, setLeagueForm] = useState({ name: '', sport: 'CRICKET', division: 'SCHOOL' });
  const [leagueId, setLeagueId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [matchForm, setMatchForm] = useState({ homeParticipantId: '', awayParticipantId: '', venue: '' });
  const [scoreForm, setScoreForm] = useState({ matchId: '', homeScore: '', awayScore: '' });
  const [listingForm, setListingForm] = useState({ category: 'BOOK', title: '', price: '' });
  const [orderId, setOrderId] = useState('');
  const [orderPayRef, setOrderPayRef] = useState('');
  const [netPostForm, setNetPostForm] = useState({ postType: 'ANNOUNCEMENT', title: '', body: '', visibility: 'NETWORK' });
  const [selectedNetPostId, setSelectedNetPostId] = useState<number>(0);
  const [netCommentBody, setNetCommentBody] = useState('');

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const parentInboxQ = useQuery({ queryKey: ['education', 'parent-inbox'], queryFn: educationService.parentInbox, enabled: mode === 'family', retry: false });
  const staffInboxQ = useQuery({ queryKey: ['education', institutionId, 'staff-inbox'], queryFn: () => educationService.staffInbox(institutionId), enabled: mode === 'family' && institutionId > 0, retry: false });
  const groupsQ = useQuery({ queryKey: ['education', institutionId, 'parent-groups'], queryFn: () => educationService.parentGroups(institutionId), enabled: mode === 'groups' && institutionId > 0, retry: false });
  const gid = selectedGroupId || Number(groupsQ.data?.[0]?.id ?? 0);
  const postsQ = useQuery({ queryKey: ['education', 'group-posts', gid], queryFn: () => educationService.parentGroupPosts(gid), enabled: mode === 'groups' && gid > 0, retry: false });
  const alumniQ = useQuery({ queryKey: ['education', institutionId, 'alumni'], queryFn: () => educationService.alumni(institutionId), enabled: mode === 'career' && institutionId > 0, retry: false });
  const networkQ = useQuery({ queryKey: ['education', 'alumni-network'], queryFn: educationService.alumniNetwork, enabled: mode === 'career', retry: false });
  const jobsQ = useQuery({ queryKey: ['education', institutionId, 'jobs'], queryFn: () => educationService.jobs(institutionId), enabled: mode === 'career' && institutionId > 0, retry: false });
  const jobAppsQ = useQuery({ queryKey: ['education', institutionId, 'job-apps', applyJobId], queryFn: () => educationService.jobApplications(institutionId, Number(applyJobId)), enabled: mode === 'career' && !!applyJobId && institutionId > 0, retry: false });
  const leaguesQ = useQuery({ queryKey: ['education', 'leagues', leagueDivisionFilter], queryFn: () => educationService.sportsLeagues(leagueDivisionFilter || undefined), enabled: mode === 'ecosystem', retry: false });
  const activeLid = Number(leagueId || leaguesQ.data?.[0]?.id || 0);
  const participantsQ = useQuery({ queryKey: ['education', 'league-part', activeLid], queryFn: () => educationService.sportsParticipants(activeLid), enabled: mode === 'ecosystem' && activeLid > 0, retry: false });
  const matchesQ = useQuery({ queryKey: ['education', 'league-matches', activeLid], queryFn: () => educationService.sportsMatches(activeLid), enabled: mode === 'ecosystem' && activeLid > 0, retry: false });
  const standingsQ = useQuery({ queryKey: ['education', 'league-standings', activeLid], queryFn: () => educationService.sportsStandings(activeLid), enabled: mode === 'ecosystem' && activeLid > 0, retry: false });
  const listingsQ = useQuery({ queryKey: ['education', 'marketplace'], queryFn: () => educationService.marketplaceListings(), enabled: mode === 'ecosystem', retry: false });
  const netPostsQ = useQuery({ queryKey: ['education', 'network-posts'], queryFn: () => educationService.networkPosts(), enabled: mode === 'ecosystem', retry: false });
  const npid = selectedNetPostId || Number(netPostsQ.data?.[0]?.id ?? 0);
  const netCommentsQ = useQuery({ queryKey: ['education', 'network-comments', npid], queryFn: () => educationService.networkComments(npid), enabled: mode === 'ecosystem' && npid > 0, retry: false });

  const sendMsg = useEducationMutation(() => educationService.sendParentMessage(institutionId, sid, staffMsg), 'Message sent to guardians.');
  const replyParent = useEducationMutation(() => educationService.sendParentReply({ studentId: sid, staffUserId: Number(parentReply.staffUserId), subject: parentReply.subject, body: parentReply.body }), 'Reply sent to school.');
  const askBuddy = useMutation({
    mutationFn: () => educationService.askBuddy(institutionId, sid, buddyQ),
    onSuccess: (res) => { setBuddyAnswer(String(res.answer ?? '')); setMsg('Mana Buddy answered.'); },
    onError: (e: Error) => setMsg(e.message),
  });

  const createGroup = useEducationMutation(() => educationService.createParentGroup(institutionId, { name: groupForm.name, description: groupForm.description, ...(groupForm.sectionId ? { sectionId: Number(groupForm.sectionId) } : {}) }), 'Parent group created.');
  const joinGroup = useEducationMutation(() => educationService.joinParentGroup(gid), 'Joined group.');
  const postGroup = useEducationMutation(() => educationService.postParentGroup(gid, postBody), 'Post published.');

  const addAlum = useEducationMutation(() => educationService.addAlumnus(institutionId, sid, { ...alumForm, graduationYear: Number(alumForm.graduationYear) }), 'Alumnus added.');
  const connectAlum = useEducationMutation(() => educationService.connectAlumni(Number(connectProfileId), 'Let us connect!'), 'Connection request sent.');
  const addEmployer = useEducationMutation(() => educationService.createEmployer(institutionId, employerForm), 'Employer added.');
  const addJob = useEducationMutation(() => educationService.createJob(institutionId, { employerId: Number(jobForm.employerId), title: jobForm.title, description: jobForm.description, applicationDeadline: jobForm.applicationDeadline }), 'Job posted.');
  const applyJob = useEducationMutation(() => educationService.applyJob(institutionId, Number(applyJobId), sid, resumeMediaId ? { resumeMediaId } : {}), 'Placement application submitted.');
  const reviewPlacementApp = useEducationMutation(() => educationService.updatePlacementApplicationStatus(institutionId, Number(reviewAppId), reviewAppStatus), 'Application status updated.');

  const addLeague = useEducationMutation(() => educationService.createSportsLeague(leagueForm), 'Sports league created.');
  const joinLeague = useEducationMutation(() => educationService.inviteSportsInstitution(activeLid, institutionId, { teamName }), 'Institution registered in league.');
  const acceptLeague = useEducationMutation((() => {
    const mine = (leaguesQ.data ?? []).find((l) => Number(l.id) === activeLid);
    return educationService.respondSportsLeague(Number(mine?.participant_id), 'ACCEPTED');
  }), 'League participation accepted.');
  const addMatch = useEducationMutation(() => educationService.createSportsMatch(activeLid, { homeParticipantId: Number(matchForm.homeParticipantId), awayParticipantId: Number(matchForm.awayParticipantId), venue: matchForm.venue }), 'Match scheduled.');
  const scoreMatch = useEducationMutation(() => educationService.scoreSportsMatch(Number(scoreForm.matchId), { homeScore: Number(scoreForm.homeScore), awayScore: Number(scoreForm.awayScore) }), 'Match score recorded.');
  const addListing = useEducationMutation(() => educationService.createMarketplaceListing(institutionId, { ...listingForm, price: Number(listingForm.price) }), 'Marketplace listing published.');
  const buyListing = useMutation({ mutationFn: (listingId: number) => educationService.orderMarketplaceListing(listingId, 1), onSuccess: async (res) => { setOrderId(String(res.id ?? '')); setMsg(`Order #${res.id} placed.`); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });
  const completeOrder = useEducationMutation(() => educationService.updateMarketplaceOrder(Number(orderId), 'COMPLETED', orderPayRef), 'Order completed.');
  const addNetPost = useEducationMutation(() => educationService.createNetworkPost(institutionId, netPostForm), 'Network post published.');
  const addNetComment = useEducationMutation(() => educationService.addNetworkComment(npid, netCommentBody), 'Comment posted.');

  return (
    <div className="mt-6 space-y-4">
      {students.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-50 p-3">
          <span className="text-xs font-semibold text-slate-600">Active student context</span>
          <select value={sid} onChange={(e) => setStudentId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-1.5 text-sm">
            {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')} {val(s, 'family_name', 'familyName')}</option>)}
          </select>
        </div>
      )}
      {msg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{msg}</div>}

      {mode === 'family' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Parent-Staff Messaging</h4>
            <div className="text-xs text-slate-600">Parent inbox: {(parentInboxQ.data ?? []).length} Â· Staff inbox: {(staffInboxQ.data ?? []).length}</div>
            <div className="grid gap-2">
              <input placeholder="Subject (staff â†’ guardians)" value={staffMsg.subject} onChange={(e) => setStaffMsg((p) => ({ ...p, subject: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Message body" value={staffMsg.body} onChange={(e) => setStaffMsg((p) => ({ ...p, body: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!institutionId || !sid || !staffMsg.subject || !staffMsg.body} onClick={() => sendMsg.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Send to guardians</button>
            </div>
            <div className="grid gap-2 border-t pt-2 sm:grid-cols-3">
              <input placeholder="Staff user ID" value={parentReply.staffUserId} onChange={(e) => setParentReply((p) => ({ ...p, staffUserId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Subject" value={parentReply.subject} onChange={(e) => setParentReply((p) => ({ ...p, subject: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Reply" value={parentReply.body} onChange={(e) => setParentReply((p) => ({ ...p, body: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!sid || !parentReply.staffUserId || !parentReply.subject || !parentReply.body} onClick={() => replyParent.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold sm:col-span-3">Send parent reply</button>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Mana Buddy AI Study Assistant</h4>
            <p className="text-xs text-slate-500">Grounded in the studentâ€™s published tasks and scheduled exams (requires configured AI `ChatClient`).</p>
            <textarea rows={3} placeholder="Ask Mana Buddy about homework, exams, or study topics..." value={buddyQ} onChange={(e) => setBuddyQ(e.target.value)} className="w-full rounded-lg border p-3 text-sm" />
            <button disabled={!institutionId || !sid || !buddyQ.trim() || askBuddy.isPending} onClick={() => askBuddy.mutate()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Ask Mana Buddy</button>
            {buddyAnswer && <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-800 whitespace-pre-wrap">{buddyAnswer}</div>}
          </div>
        </div>
      )}

      {mode === 'groups' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Parent Community Groups</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Group name" value={groupForm.name} onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={groupForm.sectionId} onChange={(e) => setGroupForm((p) => ({ ...p, sectionId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">All parents</option>{sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')}</option>)}</select>
              <button disabled={!institutionId || !groupForm.name} onClick={() => createGroup.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Create group</button>
            </div>
            <div className="space-y-1 text-xs">
              {(groupsQ.data ?? []).map((g) => (
                <button key={g.id} onClick={() => setSelectedGroupId(Number(g.id))} className={`flex w-full justify-between rounded px-3 py-2 text-left ${gid === Number(g.id) ? 'bg-blue-50 font-semibold' : 'bg-slate-50'}`}>
                  <span>{val(g, 'name')}</span><span>{val(g, 'member_count')} members</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <div className="flex items-center justify-between"><h4 className="font-bold">Group Feed</h4><button disabled={!gid} onClick={() => joinGroup.mutate()} className="rounded-lg border px-3 py-1 text-xs font-semibold">Join group</button></div>
            <div className="flex gap-2">
              <input placeholder="Write a parent group post..." value={postBody} onChange={(e) => setPostBody(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!gid || !postBody.trim()} onClick={() => postGroup.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Post</button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2 text-xs">
              {(postsQ.data ?? []).map((p) => <div key={p.id} className="rounded bg-slate-50 p-2"><strong>{val(p, 'author_email')}:</strong> {val(p, 'body')}</div>)}
            </div>
          </div>
        </div>
      )}

      {mode === 'career' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Alumni Directory ({(alumniQ.data ?? []).length}) & Network ({(networkQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Grad year" value={alumForm.graduationYear} onChange={(e) => setAlumForm((p) => ({ ...p, graduationYear: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Organization" value={alumForm.currentOrganization} onChange={(e) => setAlumForm((p) => ({ ...p, currentOrganization: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!sid} onClick={() => addAlum.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add alumnus</button>
            </div>
            <div className="flex gap-2">
              <input placeholder="Alumni profile ID to connect" value={connectProfileId} onChange={(e) => setConnectProfileId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!connectProfileId} onClick={() => connectAlum.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Connect</button>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
              {(networkQ.data ?? []).map((a) => <div key={a.id} className="rounded bg-slate-50 px-2 py-1">#{a.id} {val(a, 'given_name')} {val(a, 'family_name')} Â· {val(a, 'institution_name')} ({val(a, 'graduation_year')})</div>)}
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Placements & Jobs ({(jobsQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Employer name" value={employerForm.name} onChange={(e) => setEmployerForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Contact email" value={employerForm.contactEmail} onChange={(e) => setEmployerForm((p) => ({ ...p, contactEmail: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!employerForm.name} onClick={() => addEmployer.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add employer</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input placeholder="Employer ID" value={jobForm.employerId} onChange={(e) => setJobForm((p) => ({ ...p, employerId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Job / Internship title" value={jobForm.title} onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={jobForm.employmentType} onChange={(e) => setJobForm((p) => ({ ...p, employmentType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="FULL_TIME">FULL_TIME</option><option value="INTERNSHIP">INTERNSHIP</option><option value="PART_TIME">PART_TIME</option><option value="CONTRACT">CONTRACT</option></select>
              <input type="date" value={jobForm.applicationDeadline} onChange={(e) => setJobForm((p) => ({ ...p, applicationDeadline: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Description" value={jobForm.description} onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" />
              <button disabled={!jobForm.employerId || !jobForm.title || !jobForm.applicationDeadline} onClick={() => addJob.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Create role / internship</button>
            </div>
            <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
              {(jobsQ.data ?? []).map((j) => <div key={j.id} className="flex justify-between rounded bg-slate-50 px-2 py-1"><span>#{j.id} {val(j, 'title')} Â· {val(j, 'employment_type')}</span><span>{val(j, 'employer_name')}</span></div>)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EducationS3UploadField
                communityId={communityId}
                moduleId={String(institutionId)}
                label="Upload resume (PDF/Doc) to S3"
                accept=".pdf,.doc,.docx"
                onUploaded={(mediaId) => setResumeMediaId(mediaId)}
              />
              {resumeMediaId && <span className="text-xs text-emerald-700">Resume S3 ID: {resumeMediaId}</span>}
            </div>
            <div className="flex gap-2">
              <input placeholder="Job ID to apply / inspect" value={applyJobId} onChange={(e) => setApplyJobId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!sid || !applyJobId} onClick={() => applyJob.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Apply</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
              <input placeholder="Application ID" value={reviewAppId} onChange={(e) => setReviewAppId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={reviewAppStatus} onChange={(e) => setReviewAppStatus(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="SHORTLISTED">SHORTLISTED</option><option value="INTERVIEW">INTERVIEW</option><option value="OFFERED">OFFERED</option><option value="ACCEPTED">ACCEPTED</option><option value="REJECTED">REJECTED</option></select>
              <button disabled={!reviewAppId} onClick={() => reviewPlacementApp.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Update applicant</button>
            </div>
            {(jobAppsQ.data?.length ?? 0) > 0 && <div className="text-xs text-slate-600">Applicants: {(jobAppsQ.data ?? []).map((a) => `#${a.id} ${val(a, 'given_name')} (${val(a, 'status')})`).join(' Â· ')}</div>}
          </div>
        </div>
      )}

      {mode === 'ecosystem' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold">Inter-School & Inter-College Sports ({(leaguesQ.data ?? []).length})</h4>
              <select value={leagueDivisionFilter} onChange={(e) => setLeagueDivisionFilter(e.target.value)} className="rounded-lg border px-2 py-1 text-xs"><option value="">All divisions</option><option value="SCHOOL">SCHOOL</option><option value="COLLEGE">COLLEGE</option><option value="OPEN">OPEN</option></select>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="League name" value={leagueForm.name} onChange={(e) => setLeagueForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Sport" value={leagueForm.sport} onChange={(e) => setLeagueForm((p) => ({ ...p, sport: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={leagueForm.division} onChange={(e) => setLeagueForm((p) => ({ ...p, division: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="SCHOOL">SCHOOL</option><option value="COLLEGE">COLLEGE</option><option value="OPEN">OPEN</option></select>
              <button disabled={!leagueForm.name} onClick={() => addLeague.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Create</button>
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              {(leaguesQ.data ?? []).map((l) => (
                <button key={l.id} onClick={() => setLeagueId(String(l.id))} className={`rounded border px-2 py-1 ${activeLid === Number(l.id) ? 'border-blue-700 bg-blue-50 font-semibold' : 'bg-slate-50'}`}>
                  #{l.id} {val(l, 'name')} Â· {val(l, 'division')}
                </button>
              ))}
            </div>
            <div className="flex gap-2 border-t pt-2">
              <input placeholder="Your team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} className="flex-1 rounded-lg border px-3 py-1.5 text-xs" />
              <button disabled={!activeLid || !institutionId || !teamName} onClick={() => joinLeague.mutate()} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Join league</button>
              <button disabled={!activeLid} onClick={() => acceptLeague.mutate()} className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold">Accept</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <input placeholder="Home Part. ID" value={matchForm.homeParticipantId} onChange={(e) => setMatchForm((p) => ({ ...p, homeParticipantId: e.target.value }))} className="rounded-lg border px-3 py-1.5 text-xs" />
              <input placeholder="Away Part. ID" value={matchForm.awayParticipantId} onChange={(e) => setMatchForm((p) => ({ ...p, awayParticipantId: e.target.value }))} className="rounded-lg border px-3 py-1.5 text-xs" />
              <button disabled={!activeLid || !matchForm.homeParticipantId || !matchForm.awayParticipantId} onClick={() => addMatch.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Schedule match</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <input placeholder="Match ID" value={scoreForm.matchId} onChange={(e) => setScoreForm((p) => ({ ...p, matchId: e.target.value }))} className="rounded-lg border px-3 py-1.5 text-xs" />
              <input placeholder="Home" value={scoreForm.homeScore} onChange={(e) => setScoreForm((p) => ({ ...p, homeScore: e.target.value }))} className="rounded-lg border px-3 py-1.5 text-xs" />
              <input placeholder="Away" value={scoreForm.awayScore} onChange={(e) => setScoreForm((p) => ({ ...p, awayScore: e.target.value }))} className="rounded-lg border px-3 py-1.5 text-xs" />
              <button disabled={!scoreForm.matchId || scoreForm.homeScore === ''} onClick={() => scoreMatch.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Score</button>
            </div>
            {(participantsQ.data?.length ?? 0) > 0 && <div className="text-xs text-slate-600">Teams ({(participantsQ.data ?? []).length}) Â· Matches ({(matchesQ.data ?? []).length})</div>}
            {(standingsQ.data?.length ?? 0) > 0 && (
              <div className="space-y-1 text-xs">
                {(standingsQ.data ?? []).map((st) => <div key={st.participant_id} className="flex justify-between rounded bg-slate-50 px-2 py-1"><span>#{st.participant_id} {val(st, 'team_name', 'institution_name')}</span><span>{val(st, 'won')}W/{val(st, 'played')}P Â· {val(st, 'points')} pts</span></div>)}
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3">
            <h4 className="font-bold">Education Marketplace ({(listingsQ.data ?? []).length} listings)</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <select value={listingForm.category} onChange={(e) => setListingForm((p) => ({ ...p, category: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="BOOK">BOOK</option><option value="UNIFORM">UNIFORM</option><option value="EQUIPMENT">EQUIPMENT</option><option value="SERVICE">SERVICE</option><option value="OTHER">OTHER</option></select>
              <input placeholder="Title" value={listingForm.title} onChange={(e) => setListingForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Price" value={listingForm.price} onChange={(e) => setListingForm((p) => ({ ...p, price: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!institutionId || !listingForm.title || !listingForm.price} onClick={() => addListing.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Publish</button>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
              {(listingsQ.data ?? []).map((l) => <div key={l.id} className="flex items-center justify-between rounded bg-slate-50 px-2 py-1"><span>{val(l, 'title')} Â· â‚¹{val(l, 'price')} ({val(l, 'institution_name')})</span><button onClick={() => buyListing.mutate(Number(l.id))} className="font-semibold text-blue-700">Order</button></div>)}
            </div>
            <div className="flex gap-2 border-t pt-2">
              <input placeholder="Order ID" value={orderId} onChange={(e) => setOrderId(e.target.value)} className="w-24 rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Payment ref" value={orderPayRef} onChange={(e) => setOrderPayRef(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!orderId || !orderPayRef} onClick={() => completeOrder.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Complete</button>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 space-y-3 lg:col-span-2">
            <h4 className="font-bold">Inter-Community Education Network Feed ({(netPostsQ.data ?? []).length})</h4>
            <div className="grid gap-2 sm:grid-cols-4">
              <select value={netPostForm.postType} onChange={(e) => setNetPostForm((p) => ({ ...p, postType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="ANNOUNCEMENT">ANNOUNCEMENT</option><option value="EVENT">EVENT</option><option value="BEST_PRACTICE">BEST_PRACTICE</option><option value="COMPETITION">COMPETITION</option><option value="SEMINAR">SEMINAR</option></select>
              <input placeholder="Title" value={netPostForm.title} onChange={(e) => setNetPostForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <input placeholder="Share with schools & colleges..." value={netPostForm.body} onChange={(e) => setNetPostForm((p) => ({ ...p, body: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!institutionId || !netPostForm.title || !netPostForm.body} onClick={() => addNetPost.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Publish post</button>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                {(netPostsQ.data ?? []).map((p) => (
                  <button key={p.id} onClick={() => setSelectedNetPostId(Number(p.id))} className={`flex w-full justify-between rounded px-3 py-2 text-left ${npid === Number(p.id) ? 'bg-blue-50 font-semibold' : 'bg-slate-50'}`}>
                    <span>[{val(p, 'post_type')}] {val(p, 'title')} Â· {val(p, 'institution_name')}</span>
                    <span>{val(p, 'comment_count')} replies</span>
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input placeholder="Comment on selected network post..." value={netCommentBody} onChange={(e) => setNetCommentBody(e.target.value)} className="flex-1 rounded-lg border px-3 py-1.5 text-xs" />
                  <button disabled={!npid || !netCommentBody.trim()} onClick={() => addNetComment.mutate()} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Reply</button>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-xs">
                  {(netCommentsQ.data ?? []).map((c) => <div key={c.id} className="rounded bg-slate-50 p-2"><strong>{val(c, 'author_email')}:</strong> {val(c, 'body')}</div>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
