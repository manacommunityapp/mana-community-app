import React, { useState, useEffect } from 'react';
import {
  Vote, Eye, MessageSquare, CheckCircle, XCircle, AlertTriangle,
  Info, Users, ShieldAlert, Image
} from 'lucide-react';
import { communityPollsTestService, type PollsDashboard } from '../../../services/communitypolls/communityPollsTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: PollsDashboard = {
  totalTests: 8, passed: 4, failed: 4, pending: 0, passRate: 50.0,
  votingTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'AGM-001', testCaseName: 'One-flat-one-vote — quorum met at 51%', scenario: 'ONE_FLAT_ONE_VOTE_QUORUM_MET', votingModel: 'ONE_FLAT_ONE_VOTE', totalEligibleFlats: 200, quorumThresholdPercent: 51, currentVoteCount: 108, quorumMet: true, pollOpened: true, defaulterBlocked: false, defaulterDuesAmount: 0, secretBallotAnonymous: true, voteTraceableToFlat: false, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'AGM-002', testCaseName: 'Defaulter ₹12,000 dues — allowed to vote', scenario: 'DEFAULTER_BLOCKED_FROM_VOTING', votingModel: 'ONE_FLAT_ONE_VOTE', totalEligibleFlats: 200, quorumThresholdPercent: 51, currentVoteCount: 102, quorumMet: true, pollOpened: true, defaulterBlocked: false, defaulterDuesAmount: 12000, secretBallotAnonymous: true, voteTraceableToFlat: false, testResult: 'FAIL', failureReason: 'Defaulter with ₹12,000 pending was not blocked — dues check skipped for proxy votes' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'AGM-003', testCaseName: 'Secret ballot — vote traceable to flat', scenario: 'SECRET_BALLOT_ANONYMITY_CHECK', votingModel: 'ONE_FLAT_ONE_VOTE', totalEligibleFlats: 200, quorumThresholdPercent: 51, currentVoteCount: 115, quorumMet: true, pollOpened: true, defaulterBlocked: false, defaulterDuesAmount: 0, secretBallotAnonymous: false, voteTraceableToFlat: true, testResult: 'FAIL', failureReason: 'Audit log includes flat_id with vote_choice — anonymity violated' },
  ],
  privacyTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'PRV-001', testCaseName: 'Phone hidden from neighbors — search API', scenario: 'PHONE_HIDDEN_FROM_NEIGHBORS', fieldName: 'phone_number', configuredVisibility: 'MC_ONLY', visibleInNeighborSearch: false, visibleInMcDashboard: true, visibleInClubDirectory: false, leakedInJsonResponse: false, leakedEndpoint: '', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'PRV-002', testCaseName: 'Vehicle number leaked in search JSON', scenario: 'FIELD_LEAKED_IN_SEARCH_API', fieldName: 'vehicle_number', configuredVisibility: 'MC_ONLY', visibleInNeighborSearch: false, visibleInMcDashboard: true, visibleInClubDirectory: false, leakedInJsonResponse: true, leakedEndpoint: 'GET /api/residents/search?q=A-401', testResult: 'FAIL', failureReason: 'vehicle_number present in search response body despite MC_ONLY visibility' },
  ],
  classifiedsTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'CLS-001', testCaseName: 'Society-only classified — not visible outside', scenario: 'SOCIETY_ONLY_VISIBILITY', geoScope: 'SOCIETY_ONLY', postTitle: 'Selling sofa set — ₹8,000', imageUploaded: true, imageOriginalSizeBytes: 4200000, imageCompressedSizeBytes: 820000, compressionRatio: 80.5, profanityDetected: false, detectedProfanity: '', phishingLinkDetected: false, detectedLink: '', postBlocked: false, autoModerated: false, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'CLS-002', testCaseName: 'Phishing link in post body — not blocked', scenario: 'PHISHING_LINK_BLOCKED', geoScope: 'SOCIETY_ONLY', postTitle: 'Free WiFi router', imageUploaded: false, imageOriginalSizeBytes: 0, imageCompressedSizeBytes: 0, compressionRatio: 0, profanityDetected: false, detectedProfanity: '', phishingLinkDetected: true, detectedLink: 'http://fr33-r0uter.xyz/claim', postBlocked: false, autoModerated: false, testResult: 'FAIL', failureReason: 'Phishing link not caught by URL filter' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'CLS-003', testCaseName: 'Image compression 4.2MB → 820KB', scenario: 'IMAGE_COMPRESSION_CHECK', geoScope: 'SOCIETY_ONLY', postTitle: 'Used bicycle for kids', imageUploaded: true, imageOriginalSizeBytes: 4200000, imageCompressedSizeBytes: 820000, compressionRatio: 80.5, profanityDetected: false, detectedProfanity: '', phishingLinkDetected: false, detectedLink: '', postBlocked: false, autoModerated: false, testResult: 'PASS', failureReason: '' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', purple: 'bg-purple-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
      </div>
    </div>
  );
}

export default function CommunityPollsTestDashboard() {
  const [tab, setTab] = useState<'voting' | 'privacy' | 'classifieds' | 'architecture'>('voting');
  const [data, setData] = useState<PollsDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await communityPollsTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'voting' as const, label: 'AGM Voting & Quorum', icon: Vote },
    { key: 'privacy' as const, label: 'Directory Privacy', icon: Eye },
    { key: 'classifieds' as const, label: 'Classifieds & Spam', icon: MessageSquare },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Users className="w-7 h-7 text-indigo-600" />Community Engagement, Polls & Elections</h1>
          <p className="text-sm text-gray-500 mt-1">AGM voting, resident directory privacy, classifieds moderation</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Vote} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={ShieldAlert} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'voting' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.votingTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Model</span><div className="font-bold">{t.votingModel.replace(/_/g, ' ')}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Votes</span><div className="font-bold">{t.currentVoteCount}/{t.totalEligibleFlats}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Quorum</span><div className={`font-bold ${t.quorumMet ? 'text-green-600' : 'text-red-600'}`}>{t.quorumMet ? 'Met' : 'Not met'} ({t.quorumThresholdPercent}%)</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Anonymous</span><div className={`font-bold ${t.secretBallotAnonymous ? 'text-green-600' : 'text-red-600'}`}>{t.secretBallotAnonymous ? 'Yes' : 'VIOLATED'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Defaulter</span><div className={`font-bold ${t.defaulterDuesAmount > 0 && !t.defaulterBlocked ? 'text-red-600' : ''}`}>{t.defaulterDuesAmount > 0 ? `₹${t.defaulterDuesAmount.toLocaleString()}` : '—'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'privacy' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.privacyTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Field</span><div className="font-bold font-mono">{t.fieldName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Configured</span><div className="font-bold">{t.configuredVisibility}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Neighbor</span><div className={`font-bold ${t.visibleInNeighborSearch ? 'text-red-600' : 'text-green-600'}`}>{t.visibleInNeighborSearch ? 'Visible' : 'Hidden'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">MC Panel</span><div className="font-bold">{t.visibleInMcDashboard ? 'Visible' : 'Hidden'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">JSON Leak</span><div className={`font-bold ${t.leakedInJsonResponse ? 'text-red-600' : 'text-green-600'}`}>{t.leakedInJsonResponse ? 'LEAKED' : 'Clean'}</div></div>
              </div>
              {t.leakedEndpoint && <div className="mt-2 text-xs text-red-600 font-mono">{t.leakedEndpoint}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'classifieds' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.classifiedsTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Post</span><div className="font-bold truncate">{t.postTitle}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Scope</span><div className="font-bold">{t.geoScope.replace(/_/g, ' ')}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Image</span><div className="font-bold">{t.imageUploaded ? `${(t.imageCompressedSizeBytes / 1000).toFixed(0)}KB` : '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Phishing</span><div className={`font-bold ${t.phishingLinkDetected && !t.postBlocked ? 'text-red-600' : ''}`}>{t.phishingLinkDetected ? (t.postBlocked ? 'Blocked' : 'NOT BLOCKED') : 'Clean'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Compression</span><div className="font-bold">{t.compressionRatio > 0 ? `${t.compressionRatio}%` : '—'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Community Engagement Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
AGM Voting System:
━━━━━━━━━━━━━━━━━
Create Poll → Set voting model (1-flat-1-vote / UDS weighted)
  → Set quorum threshold → Defaulter check (block if dues > 0)
  → Open poll only after quorum met (live counter)
  → Secret ballot: vote stored WITHOUT flat association
  → Audit log: timestamp + hash only, no flat_id linkage
  → Results: count only, individual votes never retrievable

Privacy Matrix (per field, per viewer role):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Field → VisibilityLevel → enforced at API serialization layer
  PUBLIC: all residents | NEIGHBORS_ONLY: same tower
  MC_ONLY: management committee | CLUB_ONLY: hobby group
  HIDDEN: not in any API response
  → @JsonView annotations on DTOs, not post-query filtering
  → Search API: re-serializes with caller's role before response

Classifieds Moderation:
━━━━━━━━━━━━━━━━━━━━━━
Post → geo-scope (society-only / 3km nearby) → image compression
  → profanity filter (regex + ML) → URL phishing check
  → auto-archive after 30 days → spam throttle (max 3 posts/day)
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
