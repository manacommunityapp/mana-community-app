import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  HeartPulse,
  Link2,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Trash2,
  Unlink,
  Watch,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { healthGuardService } from '../../../services/healthguard/healthGuardService';
import type {
  HealthDataConsentDto,
  HealthDataScope,
  HealthObservationDto,
  HealthProviderStatusDto,
} from '../../../types/healthguard';

const STATUS_BADGE: Record<HealthProviderStatusDto['status'], string> = {
  CONNECTED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  STALE: 'bg-amber-100 text-amber-800 border-amber-200',
  SYNCING: 'bg-blue-100 text-blue-800 border-blue-200',
  ERROR: 'bg-red-100 text-red-800 border-red-200',
  DISCONNECTED: 'bg-slate-100 text-slate-700 border-slate-200',
  UNCONFIGURED: 'bg-amber-50 text-amber-800 border-amber-300',
};

const SCOPE_LABELS: Record<HealthDataScope, string> = {
  STEPS: 'Steps',
  WORKOUTS: 'Workouts',
  HEART_RATE: 'Heart rate',
  SPO2: 'Blood oxygen (SpO₂)',
  SLEEP: 'Sleep',
};

function formatDateTime(iso?: string) {
  if (!iso) return 'Never synced';
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function unwrap<T>(res: unknown, fallback: T): T {
  if (res && typeof res === 'object' && 'data' in (res as Record<string, unknown>)) {
    return ((res as { data: T }).data ?? fallback) as T;
  }
  return (res as T) ?? fallback;
}

export function ConnectedHealthOverview() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [providers, setProviders] = useState<HealthProviderStatusDto[]>([]);
  const [consents, setConsents] = useState<HealthDataConsentDto[]>([]);
  const [observations, setObservations] = useState<HealthObservationDto[]>([]);
  const [providerFilter, setProviderFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const loadAll = useCallback(async (selectedProvider = providerFilter) => {
    setLoading(true);
    try {
      const to = new Date().toISOString();
      const from = new Date(Date.now() - 7 * 86_400_000).toISOString();
      const [provRes, consentRes, obsRes] = await Promise.all([
        healthGuardService.getWearableProviders(),
        healthGuardService.getHealthConsents(),
        healthGuardService.getHealthObservations(from, to, selectedProvider || undefined),
      ]);
      setProviders(unwrap<HealthProviderStatusDto[]>(provRes, []));
      setConsents(unwrap<HealthDataConsentDto[]>(consentRes, []));
      setObservations(unwrap<HealthObservationDto[]>(obsRes, []));
    } catch {
      setBanner({ kind: 'error', text: 'Could not load wearable provider status from the server.' });
    } finally {
      setLoading(false);
    }
  }, [providerFilter]);

  // Complete OAuth callback if vendor redirected back with ?provider=...&code=...&state=...
  useEffect(() => {
    const cbProvider = searchParams.get('provider');
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    if (cbProvider && code && state) {
      const redirectUri = `${window.location.origin}/healthguard/connected-health?provider=${encodeURIComponent(cbProvider)}`;
      setBusyKey(`oauth:${cbProvider}`);
      healthGuardService
        .completeProviderOAuth(cbProvider, code, state, redirectUri)
        .then(() => {
          setBanner({ kind: 'info', text: `${cbProvider} connected and initial sync started.` });
          setSearchParams({}, { replace: true });
          return loadAll();
        })
        .catch(() => {
          setBanner({ kind: 'error', text: `Could not complete ${cbProvider} OAuth connection.` });
          setSearchParams({}, { replace: true });
        })
        .finally(() => setBusyKey(null));
      return;
    }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (nextProvider: string) => {
    setProviderFilter(nextProvider);
    loadAll(nextProvider);
  };

  const handleConnectOAuth = async (provider: string) => {
    setBusyKey(`connect:${provider}`);
    setBanner(null);
    try {
      const redirectUri = `${window.location.origin}/healthguard/connected-health?provider=${encodeURIComponent(provider)}`;
      const res = unwrap(await healthGuardService.createProviderConnectUrl(provider, redirectUri), null as any);
      if (res?.authorizationUrl) {
        window.location.assign(res.authorizationUrl);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || `Unable to start ${provider} OAuth flow.`;
      setBanner({ kind: 'error', text: msg });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSync = async (provider: string) => {
    setBusyKey(`sync:${provider}`);
    setBanner(null);
    try {
      const res = unwrap(await healthGuardService.syncWearableProvider(provider), null as any);
      if (res?.status === 'FAILED') {
        setBanner({ kind: 'error', text: res.error || `${provider} sync failed.` });
      } else {
        setBanner({
          kind: 'info',
          text: `${provider} sync finished (${res?.recordsIngested ?? 0} observation(s) ingested).`,
        });
      }
      await loadAll();
    } catch (err: any) {
      setBanner({ kind: 'error', text: err?.response?.data?.message || `Sync failed for ${provider}.` });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDisconnect = async (provider: string) => {
    setBusyKey(`disconnect:${provider}`);
    setBanner(null);
    try {
      await healthGuardService.disconnectWearableProvider(provider);
      setBanner({ kind: 'info', text: `${provider} disconnected and active consents revoked.` });
      await loadAll();
    } catch {
      setBanner({ kind: 'error', text: `Failed to disconnect ${provider}.` });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevokeConsent = async (provider: string, scope: string) => {
    setBusyKey(`revoke:${provider}:${scope}`);
    try {
      await healthGuardService.revokeHealthConsent(provider, scope);
      await loadAll();
    } catch {
      setBanner({ kind: 'error', text: `Could not revoke ${scope} consent for ${provider}.` });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteObservations = async (scope: HealthDataScope) => {
    setBusyKey(`delete:${scope}`);
    try {
      const res = unwrap(await healthGuardService.deleteHealthObservations(scope), { deleted: 0 });
      setBanner({ kind: 'info', text: `Deleted ${res.deleted ?? 0} stored ${SCOPE_LABELS[scope]} observation(s).` });
      await loadAll();
    } catch {
      setBanner({ kind: 'error', text: `Could not delete stored ${SCOPE_LABELS[scope]} observations.` });
    } finally {
      setBusyKey(null);
    }
  };

  const connectedCount = useMemo(
    () => providers.filter((p) => p.status === 'CONNECTED' || p.status === 'STALE').length,
    [providers],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/healthguard')} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> HealthGuard
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/wellness/devices')} className="gap-1.5">
            <Watch className="h-4 w-4" /> Wearable Devices
          </Button>
          <Button variant="outline" size="sm" onClick={() => loadAll()} disabled={loading} className="gap-1.5">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      <header className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
          <HeartPulse className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Connected Health & Wearable Sync</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage cloud wearable connections, mobile health-bridge permissions, active consents, and recent observations ({connectedCount} connected).
          </p>
        </div>
      </header>

      {banner && (
        <section
          className={`rounded-xl border p-4 text-sm ${
            banner.kind === 'error'
              ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
          }`}
        >
          {banner.text}
        </section>
      )}

      {/* Provider Adapters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Link2 className="h-4 w-4 text-blue-600" /> Supported Health & Wearable Providers
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Cloud OAuth providers (Fitbit, Google Fit) sync directly on the server when OAuth credentials are configured; mobile bridges (Apple Health, Health Connect, Samsung Health) push consented records from the Mana mobile app.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && providers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading provider capabilities...</p>
          ) : (
            providers.map((p) => {
              const isConnected = p.status === 'CONNECTED' || p.status === 'STALE' || p.status === 'ERROR';
              const isCloud = p.connectionMode === 'CLOUD_OAUTH';
              return (
                <div key={p.provider} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isCloud ? (
                          <Cloud className="h-4 w-4 text-indigo-600" />
                        ) : (
                          <Smartphone className="h-4 w-4 text-blue-600" />
                        )}
                        <span className="text-sm font-semibold">{p.displayName}</span>
                        <Badge className={`text-[11px] border ${STATUS_BADGE[p.status]}`}>
                          {p.status}
                        </Badge>
                        {p.stale && (
                          <Badge className="text-[11px] border border-amber-300 bg-amber-50 text-amber-800">
                            Stale (&gt;24h)
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Mode: {isCloud ? 'Cloud OAuth2 + REST Sync' : 'Mobile OS Device Bridge'} · Last sync: {formatDateTime(p.lastSyncedAt)} · Records synced: {p.recordsSyncedTotal}
                      </p>
                      {p.grantedScopes.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Consented scopes: {p.grantedScopes.map((s) => SCOPE_LABELS[s] || s).join(', ')}
                        </p>
                      )}
                      {p.lastSyncError && (
                        <p className="flex items-center gap-1 text-xs text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {p.lastSyncError}
                        </p>
                      )}
                      {p.note && <p className="text-xs text-muted-foreground/90">{p.note}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      {isCloud && p.configured && !isConnected && (
                        <Button
                          size="sm"
                          onClick={() => handleConnectOAuth(p.provider)}
                          disabled={busyKey !== null}
                        >
                          {busyKey === `connect:${p.provider}` ? 'Redirecting...' : 'Connect'}
                        </Button>
                      )}
                      {isCloud && p.configured && isConnected && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSync(p.provider)}
                            disabled={busyKey !== null}
                            className="gap-1"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${busyKey === `sync:${p.provider}` ? 'animate-spin' : ''}`} />
                            Sync Now
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDisconnect(p.provider)}
                            disabled={busyKey !== null}
                            className="gap-1 text-red-600 hover:text-red-700"
                          >
                            <Unlink className="h-3.5 w-3.5" /> Disconnect
                          </Button>
                        </>
                      )}
                      {isCloud && !p.configured && (
                        <Badge className="border border-amber-300 bg-amber-50 text-amber-800 text-[11px]">
                          Server OAuth keys pending
                        </Badge>
                      )}
                      {!isCloud && isConnected && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDisconnect(p.provider)}
                          disabled={busyKey !== null}
                          className="gap-1 text-red-600 hover:text-red-700"
                        >
                          <Unlink className="h-3.5 w-3.5" /> Revoke Bridge
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Active Consents & Retention */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LockKeyhole className="h-4 w-4 text-emerald-600" /> Active Data Consents & Retention
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Revoking a scope stops future ingestion for that metric. Deleting stored observations permanently removes past records from HealthGuard.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {consents.length === 0 ? (
            <p className="text-xs text-muted-foreground">No active wearable data consents granted yet.</p>
          ) : (
            <div className="space-y-2">
              {consents.map((c) => (
                <div
                  key={`${c.provider}-${c.scope}`}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="font-medium">{c.provider}</span>
                    <span>· {SCOPE_LABELS[c.scope] || c.scope}</span>
                    <span className="text-muted-foreground">(v: {c.consentVersion})</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs text-red-600"
                    disabled={busyKey !== null}
                    onClick={() => handleRevokeConsent(c.provider, c.scope)}
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            {(Object.keys(SCOPE_LABELS) as HealthDataScope[]).map((scope) => (
              <Button
                key={scope}
                size="sm"
                variant="outline"
                disabled={busyKey !== null}
                onClick={() => handleDeleteObservations(scope)}
                className="h-7 gap-1 text-xs"
              >
                <Trash2 className="h-3 w-3" /> Clear {SCOPE_LABELS[scope]}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Observations */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-blue-600" /> Recent Synced Observations (7d)
            </CardTitle>
            <p className="text-xs text-muted-foreground">Normalized health records ingested from connected providers.</p>
          </div>
          <select
            aria-label="Filter observations by provider"
            value={providerFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs"
          >
            <option value="">All providers</option>
            {providers.map((p) => (
              <option key={p.provider} value={p.provider}>
                {p.displayName}
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent>
          {observations.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No synced health observations in the last 7 days.
            </p>
          ) : (
            <div className="space-y-2">
              {observations.slice(0, 20).map((obs) => (
                <div key={obs.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                  <div>
                    <p className="font-medium">
                      {obs.type} · {obs.numericValue ?? '—'} {obs.unit ?? ''}
                    </p>
                    <p className="text-muted-foreground">
                      {obs.provider} {obs.sourceApp ? `(${obs.sourceApp})` : ''} · {formatDateTime(obs.startedAt)}
                    </p>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Received {formatDateTime(obs.lastReceivedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SOS Safety Boundary */}
      <Card className="border-red-200 bg-red-50/40 dark:border-red-900 dark:bg-red-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-red-800 dark:text-red-300">
            <ShieldAlert className="h-4 w-4" /> Need immediate emergency help?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs leading-5 text-muted-foreground">
            Wearable readings are observations and notify you directly; manual SOS remains an explicit HealthGuard action unless clinically approved auto-escalation is enabled.
          </p>
          <Button variant="destructive" className="mt-3" onClick={() => navigate('/healthguard/sos')}>
            Open Emergency SOS
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
