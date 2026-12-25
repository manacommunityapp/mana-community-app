import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { fmtLocalDate } from '../calendar/calendarDateUtils';
import { extractApiErrorMessage } from '../../../services/admin/emailAdminService';
import { wellnessService } from '../../../services/wellness/wellnessService';
import type { ChallengeType, WellnessChallengeDto } from '../../../types/wellness';

const TYPES: { value: ChallengeType; label: string; unit: string }[] = [
  { value: 'WALKING', label: 'Walking', unit: 'km' },
  { value: 'HYDRATION', label: 'Drinking water', unit: 'glasses' },
  { value: 'NUTRITION', label: 'Healthy eating', unit: 'meals' },
  { value: 'FITNESS', label: 'Fitness', unit: 'workouts' },
  { value: 'YOGA', label: 'Yoga', unit: 'sessions' },
  { value: 'CUSTOM', label: 'Something else', unit: 'times' },
];

export const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-3 text-sm';

/** Adds a challenge for the admin's own society. */
export default function ChallengeForm({ onSaved, onClose }: {
  onSaved: (challenge: WellnessChallengeDto) => void;
  onClose: () => void;
}) {
  const today = fmtLocalDate(new Date());
  const [type, setType] = useState<ChallengeType>('WALKING');
  const [unit, setUnit] = useState(TYPES[0].unit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    setSaving(true);
    setError('');
    try {
      onSaved(await wellnessService.createChallenge({
        title: value('title'),
        description: value('description') || undefined,
        challengeType: type,
        startDate: value('startDate'),
        endDate: value('endDate'),
        targetValue: Number(value('targetValue')),
        targetUnit: unit.trim() || undefined,
        maxParticipants: value('maxParticipants') ? Number(value('maxParticipants')) : undefined,
        badgeName: value('badgeName') || undefined,
      }));
    } catch (err) {
      setError(extractApiErrorMessage(err, 'The challenge was not saved.'));
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a challenge</DialogTitle>
          <DialogDescription>Everyone in your society can see it and join.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="challenge-title">Name</Label>
            <Input id="challenge-title" name="title" required maxLength={255} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="challenge-type">Kind</Label>
            <select id="challenge-type" className={selectClass} value={type} onChange={(e) => {
              const next = TYPES.find((t) => t.value === e.target.value) ?? TYPES[0];
              setType(next.value);
              setUnit(next.unit);
            }}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="challenge-start">Starts</Label>
              <Input id="challenge-start" name="startDate" type="date" required defaultValue={today} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="challenge-end">Ends</Label>
              <Input id="challenge-end" name="endDate" type="date" required min={today} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="challenge-target">Target</Label>
              <Input id="challenge-target" name="targetValue" type="number" required min={1} max={1000000} step={1} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="challenge-unit">Counted in</Label>
              <Input id="challenge-unit" value={unit} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUnit(e.target.value)} maxLength={50} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="challenge-max">Most people (optional)</Label>
              <Input id="challenge-max" name="maxParticipants" type="number" min={1} max={100000} step={1} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="challenge-badge">Badge name (optional)</Label>
              <Input id="challenge-badge" name="badgeName" maxLength={100} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="challenge-description">Details (optional)</Label>
            <Textarea id="challenge-description" name="description" rows={3} maxLength={2000} />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Close</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add challenge'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
