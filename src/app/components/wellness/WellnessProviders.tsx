import { useEffect, useState } from 'react';
import { Dumbbell, Star, MapPin, Video, Phone, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useAuth } from '../../../contexts/AuthContext';
import { extractApiErrorMessage } from '../../../services/admin/emailAdminService';
import { wellnessService } from '../../../services/wellness/wellnessService';
import ProviderForm from './ProviderForm';
import type { WellnessProviderDto, WellnessProviderType } from '../../../types/wellness';

const PROVIDER_TABS: { value: WellnessProviderType | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'DIETITIAN', label: 'Dietitians' },
  { value: 'NUTRITIONIST', label: 'Nutritionists' },
  { value: 'PERSONAL_TRAINER', label: 'Trainers' },
  { value: 'YOGA_INSTRUCTOR', label: 'Yoga' },
  { value: 'GYM', label: 'Gyms' },
];

export default function WellnessProviders() {
  const [tab, setTab] = useState<WellnessProviderType | 'ALL'>('ALL');
  const [providers, setProviders] = useState<WellnessProviderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const { isAdmin } = useAuth();

  useEffect(() => {
    loadProviders();
  }, [tab]);

  const loadProviders = async () => {
    setLoading(true);
    setError('');
    try {
      setProviders(await wellnessService.getProviders(tab === 'ALL' ? undefined : tab));
    } catch (e) {
      setProviders([]);
      setError(extractApiErrorMessage(e, 'This list could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  const remove = async (p: WellnessProviderDto) => {
    if (!window.confirm(`Remove ${p.name}? Members will no longer see them. Past requests are kept.`)) return;
    try {
      await wellnessService.removeProvider(p.id);
      await loadProviders();
    } catch (e) {
      setError(extractApiErrorMessage(e, 'This was not removed.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-purple-500" /> Wellness Providers
        </h1>
        {isAdmin && (
          <Button size="sm" className="gap-1" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add provider
          </Button>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {adding && <ProviderForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); loadProviders(); }} />}

      <Tabs value={tab} onValueChange={(v: string) => setTab(v as WellnessProviderType | 'ALL')}>
        <TabsList className="flex-wrap">
          {PROVIDER_TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500" />
            </div>
          ) : providers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {error ? 'Nothing to show.' : isAdmin ? 'None yet. Use Add provider to add your first dietitian or trainer.' : 'None yet. Your society\'s admin can add them.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {providers.map((p) => (
                <Card key={p.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0">
                        <Dumbbell className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold truncate">{p.name}</h3>
                          {p.verified && <Badge variant="secondary" className="text-[10px]">Verified</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{p.specialty ?? p.providerType.replace(/_/g, ' ')}</p>
                        {p.rating != null && (
                          <div className="flex items-center gap-1 mt-1">
                            <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                            <span className="text-sm font-medium">{p.rating}</span>
                            {p.totalReviews != null && (
                              <span className="text-xs text-muted-foreground">({p.totalReviews})</span>
                            )}
                          </div>
                        )}
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          {p.location && (
                            <span className="flex items-center gap-0.5">
                              <MapPin className="h-3 w-3" /> {p.location}
                            </span>
                          )}
                          {p.availableOnline && (
                            <span className="flex items-center gap-0.5">
                              <Video className="h-3 w-3" /> Online
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-3">
                          {p.consultationFee != null && (
                            <span className="font-semibold text-sm">₹{p.consultationFee}</span>
                          )}
                          {p.phone && (
                            <Button size="sm" variant="outline" className="gap-1" asChild>
                              <a href={`tel:${p.phone}`}><Phone className="h-3 w-3" /> {p.phone}</a>
                            </Button>
                          )}
                          {isAdmin && p.communityId != null && (
                            <Button size="sm" variant="ghost" aria-label={`Remove ${p.name}`} onClick={() => remove(p)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
