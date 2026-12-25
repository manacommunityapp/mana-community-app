export type GoalType = 'WEIGHT_LOSS' | 'WEIGHT_GAIN' | 'MAINTAIN' | 'MUSCLE_GAIN' | 'GENERAL_WELLNESS';
export type ExerciseCategory = 'CARDIO' | 'STRENGTH' | 'FLEXIBILITY' | 'YOGA' | 'SPORTS' | 'HIIT' | 'BALANCE';
export type WorkoutSource = 'MANUAL' | 'WEARABLE' | 'AI_TEXT' | 'SPORTS_BOOKING';
export type ActivityLevel = 'SEDENTARY' | 'LIGHTLY_ACTIVE' | 'MODERATELY_ACTIVE' | 'VERY_ACTIVE' | 'EXTRA_ACTIVE';
export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
export type MealSourceType = 'AI_PHOTO' | 'AI_TEXT' | 'AI_VOICE' | 'MANUAL' | 'FOOD_DATABASE';
export type MealLogStatus = 'DRAFT' | 'CONFIRMED';
export type ChallengeType = 'WALKING' | 'HYDRATION' | 'NUTRITION' | 'FITNESS' | 'YOGA' | 'CUSTOM';
export type ChallengeStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type SharingPreference = 'PUBLIC' | 'FRIENDS_ONLY' | 'PRIVATE';
export type CoachingStyle = 'GENTLE' | 'MOTIVATIONAL' | 'STRICT' | 'DATA_FOCUSED';
export type WellnessProviderType = 'DIETITIAN' | 'NUTRITIONIST' | 'PERSONAL_TRAINER' | 'YOGA_INSTRUCTOR' | 'GYM';

export interface WellnessProfileDto {
  id?: number;
  userId?: number;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  age?: number;
  gender?: string;
  activityLevel?: ActivityLevel;
  goalType?: GoalType;
  coachingStyle?: CoachingStyle;
  dailyCalorieTarget?: number;
  dailyProteinTarget?: number;
  dailyCarbsTarget?: number;
  dailyFatTarget?: number;
  dailyWaterTargetMl?: number;
  sharingPreference?: SharingPreference;
  dietaryRestrictions?: string;
  allergies?: string;
  healthConditions?: string;
}

export interface MealItemDto {
  id?: number;
  foodName: string;
  foodNameLocal?: string;
  quantity?: number;
  unit?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  foodCatalogId?: number;
}

export interface MealLogDto {
  id?: number;
  userId?: number;
  mealType: MealType;
  mealDate: string;
  mealTime?: string;
  sourceType?: MealSourceType;
  originalInput?: string;
  photoUrl?: string;
  totalCalories?: number;
  totalProtein?: number;
  totalCarbs?: number;
  totalFat?: number;
  totalFiber?: number;
  aiConfidence?: number;
  status?: MealLogStatus;
  notes?: string;
  items?: MealItemDto[];
}

export interface WaterLogDto {
  id?: number;
  userId?: number;
  logDate: string;
  logTime?: string;
  amountMl: number;
  notes?: string;
}

export interface DailyNutritionSummaryDto {
  date: string;
  totalCalories: number;
  calorieTarget: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalWaterMl: number;
  waterTargetMl: number;
  mealCount: number;
  meals: MealLogDto[];
  caloriesBurned: number;
  netCalories: number;
  workoutCount: number;
}

export interface WellnessChallengeDto {
  id: number;
  title: string;
  description?: string;
  challengeType: ChallengeType;
  status: ChallengeStatus;
  startDate: string;
  endDate: string;
  targetValue?: number;
  targetUnit?: string;
  maxParticipants?: number;
  communityId?: number;
  createdByUserId?: number;
  badgeName?: string;
  badgeIcon?: string;
  participantCount?: number;
  /** Whether the signed-in member has joined, and how far they are. */
  joined?: boolean;
  myProgress?: number;
}

export interface ChallengeParticipantDto {
  id: number;
  userId: number;
  userName?: string;
  currentProgress: number;
  joinedDate?: string;
  completed: boolean;
  completedDate?: string;
  badgeEarned: boolean;
}

export interface WellnessProviderDto {
  id: number;
  name: string;
  providerType: WellnessProviderType;
  specialty?: string;
  description?: string;
  experienceYears?: number;
  rating?: number;
  totalReviews?: number;
  consultationFee?: number;
  availableOnline?: boolean;
  availableInPerson?: boolean;
  location?: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  communityId?: number;
  verified?: boolean;
  active?: boolean;
}

export interface AiMealAnalysisRequest {
  text?: string;
  photoBase64?: string;
  mealType: MealType;
}

/** Something typed that is not in the food list. Nothing is guessed for it. */
export interface UnknownFoodDto {
  text: string;
  similar: string[];
}

export interface AiMealAnalysisResponse {
  items: MealItemDto[];
  notFound?: UnknownFoodDto[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  confidence?: number;
  suggestions?: string;
  junkFoodScore?: number;
  isJunkFood?: boolean;
}

export type AccountabilityAlertType = 'CALORIE_OVERAGE' | 'MISSED_DAY' | 'JUNK_FOOD' | 'BUDDY_CHANGES';

export interface AccountabilityAlertDto {
  id: number;
  alertType: AccountabilityAlertType;
  partnerUserId?: number;
  triggeredAt: string;
  message: string;
  isRead: boolean;
  dataJson?: string;
}

export interface FoodCatalogItem {
  id: number;
  name: string;
  nameLocal?: string;
  category?: string;
  cuisine?: string;
  servingSize?: string;
  servingUnit?: string;
  caloriesPerServing?: number;
  proteinPerServing?: number;
  carbsPerServing?: number;
  fatPerServing?: number;
  fiberPerServing?: number;
  isVegetarian?: boolean;
  isVegan?: boolean;
  region?: string;
  verified?: boolean;
}

export interface WorkoutLogDto {
  id?: number;
  userId?: number;
  exerciseCatalogId?: number;
  exerciseName: string;
  exerciseCategory?: ExerciseCategory;
  workoutDate: string;
  startTime?: string;
  durationMin?: number;
  caloriesBurned?: number;
  sets?: number;
  repsPerSet?: number;
  weightKg?: number;
  distanceKm?: number;
  source?: WorkoutSource;
  notes?: string;
  metValue?: number;
}

export interface ExerciseCatalogItem {
  id: number;
  name: string;
  nameLocal?: string;
  category: ExerciseCategory;
  description?: string;
  metValue: number;
  musclesTargeted?: string;
  isEquipmentNeeded?: boolean;
  isBodyweight?: boolean;
  verified?: boolean;
}

export interface BodyMetricLogDto {
  id?: number;
  userId?: number;
  loggedDate?: string;
  weightKg?: number;
  bodyFatPct?: number;
  muscleMassKg?: number;
  bmi?: number;
  waistCm?: number;
  chestCm?: number;
  hipCm?: number;
  source?: string;
  notes?: string;
}

export interface ActivityGoalDto {
  id?: number;
  userId?: number;
  dailyStepsTarget?: number;
  activeMinutesTarget?: number;
  weeklyWorkoutsTarget?: number;
}

export interface FitnessStreakDto {
  userId?: number;
  currentStreakDays: number;
  longestStreakDays: number;
  lastActivityDate?: string;
  totalActiveDays: number;
  weeklyWorkoutsCompleted: number;
  weeklyWorkoutsTarget: number;
  todaySteps?: number;
  stepGoal?: number;
}

export interface StepLogDto {
  id?: number;
  userId?: number;
  logDate?: string;
  stepCount?: number;
  distanceKm?: number;
  activeMinutes?: number;
  source?: 'MANUAL' | 'HEALTH_CONNECT' | 'WEARABLE';
  deviceId?: number;
}

export type WearableType = 'APPLE_WATCH' | 'FITBIT' | 'GARMIN' | 'SAMSUNG_GALAXY_WATCH' | 'GENERIC_BLUETOOTH' | 'MANUAL';

export interface WearableDeviceDto {
  id: number;
  userId?: number;
  deviceType: WearableType;
  deviceIdentifier: string;
  deviceName?: string;
  firmwareVersion?: string;
  isActive?: boolean;
  lastSyncAt?: string;
  registeredAt?: string;
}

export interface DailyFitnessSummaryDto {
  date: string;
  // Nutrition
  totalCalories: number;
  calorieTarget: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalWaterMl: number;
  waterTargetMl: number;
  mealCount: number;
  // Exercise
  caloriesBurned: number;
  netCalories: number;
  workoutCount: number;
  totalWorkoutMinutes: number;
  // Steps
  stepCount: number;
  stepGoal: number;
  stepGoalMet: boolean;
  distanceKm?: number;
  activeMinutes?: number;
  activeMinutesGoal: number;
  // Streak
  currentStreakDays: number;
  longestStreakDays: number;
  weeklyWorkoutsCompleted: number;
  weeklyWorkoutsTarget: number;
  // Body
  latestWeightKg?: number;
  latestBmi?: number;
  // Score
  fitnessScore: number;
}

export interface WeeklyFitnessPointDto {
  date: string;
  caloriesConsumed: number;
  caloriesBurned: number;
  stepCount: number;
  workoutCount: number;
  fitnessScore: number;
}

export type ProgramDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type ProgramGoal = 'WEIGHT_LOSS' | 'STRENGTH' | 'ENDURANCE' | 'FLEXIBILITY' | 'GENERAL';
export type EnrollmentStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ABANDONED';

export interface TrainerProgramDayDto {
  id?: number;
  programId?: number;
  weekNumber: number;
  dayNumber: number;
  dayName?: string;
  isRestDay: boolean;
  focus?: string;
  exercises?: string;
  totalDurationMin?: number;
  notes?: string;
}

export interface TrainerProgramDto {
  id?: number;
  title: string;
  description?: string;
  difficulty: ProgramDifficulty;
  targetGoal?: ProgramGoal;
  durationWeeks: number;
  isPublic?: boolean;
  createdByUserId?: number;
  thumbnailUrl?: string;
  days?: TrainerProgramDayDto[];
  enrolled?: boolean;
  enrollmentStatus?: EnrollmentStatus;
  currentWeek?: number;
  currentDay?: number;
}

export interface UserProgramEnrollmentDto {
  id: number;
  programId: number;
  programTitle?: string;
  programDifficulty?: ProgramDifficulty;
  programDurationWeeks?: number;
  startDate: string;
  currentWeek: number;
  currentDay: number;
  status: EnrollmentStatus;
  todaysDay?: TrainerProgramDayDto;
}

export interface SportsWorkoutRequest {
  bookingId?: number;
  sportType?: string;
  durationMin?: number;
  workoutDate?: string;
  notes?: string;
}

export interface ProgramExercise {
  exerciseName: string;
  sets?: number;
  reps?: number;
  durationMin?: number;
  notes?: string;
}
