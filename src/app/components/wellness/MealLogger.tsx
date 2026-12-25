import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, Search, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { fmtLocalDate } from '../calendar/calendarDateUtils';
import { extractApiErrorMessage } from '../../../services/admin/emailAdminService';
import { wellnessService } from '../../../services/wellness/wellnessService';
import type { MealItemDto, MealType, UnknownFoodDto } from '../../../types/wellness';

const MEAL_TYPES: { value: MealType; label: string; emoji: string }[] = [
  { value: 'BREAKFAST', label: 'Breakfast', emoji: '🌅' },
  { value: 'LUNCH', label: 'Lunch', emoji: '☀️' },
  { value: 'DINNER', label: 'Dinner', emoji: '🌙' },
  { value: 'SNACK', label: 'Snack', emoji: '🍪' },
];

const round1 = (n: number) => Math.round(n * 10) / 10;

function sum(items: MealItemDto[], key: 'calories' | 'protein' | 'carbs' | 'fat'): number {
  return round1(items.reduce((total, item) => total + (item[key] ?? 0), 0));
}

/** A food that is not in the list: the member picks a close match or types the calories. */
function UnknownFood({ food, onPick, onAdd, onSkip }: {
  food: UnknownFoodDto;
  onPick: (name: string) => void;
  onAdd: (calories: number) => void;
  onSkip: () => void;
}) {
  const [calories, setCalories] = useState('');
  const kcal = Number(calories);
  const ok = calories.trim() !== '' && Number.isInteger(kcal) && kcal >= 0 && kcal <= 10000;
  return (
    <div className="space-y-2 border-t border-amber-200 pt-3 dark:border-amber-800">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">{food.text}</p>
        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Leave out ${food.text}`} onClick={onSkip}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      {food.similar.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          Did you mean
          {food.similar.map((name) => (
            <Button key={name} size="sm" variant="outline" onClick={() => onPick(name)}>{name}</Button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          type="number" min={0} max={10000} value={calories}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCalories(e.target.value)}
          placeholder="Calories, if you know" aria-label={`Calories in ${food.text}`}
        />
        <Button variant="outline" disabled={!ok} onClick={() => onAdd(kcal)}>Add</Button>
      </div>
    </div>
  );
}

export default function MealLogger() {
  const navigate = useNavigate();
  const [mealType, setMealType] = useState<MealType>('LUNCH');
  const [textInput, setTextInput] = useState('');
  const [typed, setTyped] = useState<string[]>([]);
  const [items, setItems] = useState<MealItemDto[]>([]);
  const [notFound, setNotFound] = useState<UnknownFoodDto[]>([]);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tip, setTip] = useState('');

  const read = async (text: string): Promise<boolean> => {
    setReading(true);
    setError('');
    try {
      const meal = await wellnessService.analyzeMeal(text, mealType);
      setItems((prev) => [...prev, ...meal.items]);
      setNotFound((prev) => [...prev, ...(meal.notFound ?? [])]);
      if (meal.isJunkFood && meal.suggestions) setTip(meal.suggestions);
      return true;
    } catch (e) {
      setError(extractApiErrorMessage(e, 'Your meal could not be looked up.'));
      return false;
    } finally {
      setReading(false);
    }
  };

  const handleRead = async () => {
    const text = textInput.trim();
    if (text && await read(text)) {
      setTyped((prev) => [...prev, text]);
      setTextInput('');
    }
  };

  const dropUnknown = (food: UnknownFoodDto) => setNotFound((prev) => prev.filter((f) => f !== food));

  const handleSave = async () => {
    if (items.length === 0) return;
    setSaving(true);
    setError('');
    try {
      const now = new Date();
      await wellnessService.logMeal({
        mealType,
        mealDate: fmtLocalDate(now),
        mealTime: now.toTimeString().slice(0, 8),
        // Foods the member added themselves have no entry in the food list.
        sourceType: items.some((i) => i.foodCatalogId == null) ? 'MANUAL' : 'FOOD_DATABASE',
        originalInput: typed.join(', ').slice(0, 1000) || undefined,
        status: 'CONFIRMED',
        items,
      });
      navigate('/wellness/food-journal');
    } catch (e) {
      setError(extractApiErrorMessage(e, 'Your meal was not saved.'));
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold">Log a Meal</h1>

      {/* Meal Type */}
      <div className="flex gap-2 flex-wrap">
        {MEAL_TYPES.map((mt) => (
          <Button
            key={mt.value}
            variant={mealType === mt.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMealType(mt.value)}
          >
            {mt.emoji} {mt.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Describe your meal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            aria-label="What did you eat?"
            placeholder="Type each food and how much, e.g. 2 idlis, sambar and 1 cup tea"
            value={textInput}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setTextInput(e.target.value)}
            rows={3}
            maxLength={500}
          />
          <Button onClick={handleRead} disabled={reading || !textInput.trim()} className="gap-1">
            <Search className="h-4 w-4" />
            {reading ? 'Looking up...' : 'Look up these foods'}
          </Button>
        </CardContent>
      </Card>

      {error && <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      {/* Foods that are not in the list: never guessed */}
      {notFound.length > 0 && (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <div>
            <p className="text-sm font-semibold">Not found in the food list</p>
            <p className="text-xs text-muted-foreground">These are not counted unless you add them.</p>
          </div>
          {notFound.map((food, i) => (
            <UnknownFood
              key={`${food.text}-${i}`}
              food={food}
              onPick={async (name) => { if (await read(name)) dropUnknown(food); }}
              onAdd={(calories) => {
                setItems((prev) => [...prev, { foodName: food.text, quantity: 1, unit: 'serving', calories }]);
                dropUnknown(food);
              }}
              onSkip={() => dropUnknown(food)}
            />
          ))}
        </div>
      )}

      {tip && items.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{tip}</p>
        </div>
      )}

      {items.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Your meal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{item.foodName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} {item.unit}
                      {item.protein != null && ` · P: ${item.protein}g · C: ${item.carbs ?? 0}g · F: ${item.fat ?? 0}g`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{item.calories} kcal</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Remove ${item.foodName}`}
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              <div className="text-sm">
                <span className="font-bold text-lg">{sum(items, 'calories')}</span> kcal total
                <span className="text-muted-foreground ml-2">
                  P: {sum(items, 'protein')}g · C: {sum(items, 'carbs')}g · F: {sum(items, 'fat')}g
                </span>
              </div>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Meal'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
