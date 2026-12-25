import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { extractApiErrorMessage } from '../../../services/admin/emailAdminService';
import { wellnessService } from '../../../services/wellness/wellnessService';
import { selectClass } from './ChallengeForm';
import type { WellnessProviderType } from '../../../types/wellness';

const TYPES: { value: WellnessProviderType; label: string }[] = [
  { value: 'DIETITIAN', label: 'Dietitian' },
  { value: 'NUTRITIONIST', label: 'Nutritionist' },
  { value: 'PERSONAL_TRAINER', label: 'Personal trainer' },
  { value: 'YOGA_INSTRUCTOR', label: 'Yoga instructor' },
  { value: 'GYM', label: 'Gym' },
];

/** Adds a dietitian, trainer or gym that only the admin's own society sees. */
export default function ProviderForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const number = (name: string) => (value(name) ? Number(value(name)) : undefined);
    setSaving(true);
    setError('');
    try {
      await wellnessService.addProvider({
        name: value('name'),
        providerType: value('providerType') as WellnessProviderType,
        specialty: value('specialty') || undefined,
        description: value('description') || undefined,
        phone: value('phone'),
        experienceYears: number('experienceYears'),
        consultationFee: number('consultationFee'),
        availableOnline: form.has('availableOnline'),
        availableInPerson: form.has('availableInPerson'),
        location: value('location') || undefined,
      });
      onSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'This was not saved.'));
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open: boolean) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a dietitian or trainer</DialogTitle>
          <DialogDescription>
            Only your society sees this. Members&apos; appointment requests come to your society&apos;s admins to confirm.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="provider-name">Name</Label>
              <Input id="provider-name" name="name" required maxLength={255} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="provider-type">What they do</Label>
              <select id="provider-type" name="providerType" className={selectClass}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="provider-phone">Phone</Label>
              <Input id="provider-phone" name="phone" type="tel" required maxLength={20} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="provider-specialty">Speciality (optional)</Label>
              <Input id="provider-specialty" name="specialty" maxLength={255} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="provider-fee">Fee per session, ₹ (optional)</Label>
              <Input id="provider-fee" name="consultationFee" type="number" min={0} max={1000000} step="any" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="provider-years">Years of experience (optional)</Label>
              <Input id="provider-years" name="experienceYears" type="number" min={0} max={80} step={1} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="provider-location">Place (optional)</Label>
            <Input id="provider-location" name="location" maxLength={500} />
          </div>
          <fieldset className="flex gap-4 text-sm">
            <legend className="mb-1 font-medium">Sessions</legend>
            <label className="flex items-center gap-2"><input type="checkbox" name="availableOnline" /> Online</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="availableInPerson" defaultChecked /> In person</label>
          </fieldset>
          <div className="space-y-1">
            <Label htmlFor="provider-description">About (optional)</Label>
            <Textarea id="provider-description" name="description" rows={3} maxLength={2000} />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Close</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
