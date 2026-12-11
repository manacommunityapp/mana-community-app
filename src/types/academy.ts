export type LearningType =
  | 'WORKSHOP'
  | 'COURSE'
  | 'WEBINAR'
  | 'SKILL_SESSION'
  | 'KIDS_CLASS'
  | 'FITNESS_SESSION'
  | 'PROFESSIONAL_SESSION'
  | 'COACHING'
  | 'TUTORING'
  | 'DEMO'
  | 'COMMUNITY_TALK';

export type ProgramLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';

export type ProgramMode = 'IN_PERSON' | 'ONLINE' | 'HYBRID';

export type ProgramStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'FULL'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type InstructorStatus = 'APPLIED' | 'COMMUNITY_VERIFIED' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';

export type EnrollmentStatus = 'CONFIRMED' | 'WAITLISTED' | 'ATTENDED' | 'CANCELLED';

export type AttendanceStatus = 'SCHEDULED' | 'PRESENT' | 'ABSENT' | 'EXCUSED';

export type PricingType = 'FREE' | 'PAID';

export interface AcademyCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  icon?: string;
  displayOrder?: number;
  active: boolean;
}

export interface SportSpecialization {
  sport: string;
  certificationBody?: string;
  certificationNumber?: string;
  certifiedYear?: number;
  ageGroupsCoached?: string;
}

export interface AcademyInstructor {
  id: string;
  communityId: string;
  residentUserId: string;
  fullName: string;
  email?: string;
  phone?: string;
  profession?: string;
  bio?: string;
  profilePicUrl?: string;
  tower?: string;
  flatNumber?: string;
  skills?: string;
  experienceYears?: number;
  status: InstructorStatus;
  totalSessions: number;
  totalLearners: number;
  averageRating: number;
  reviewCount: number;
  approvedAt?: string;
  createdAt?: string;
  // Sports trainer fields
  sportSpecializations?: SportSpecialization[];
  isSportsTrainer?: boolean;
}

export type SlotType = 'INDIVIDUAL' | 'GROUP';
export type SlotStatus = 'OPEN' | 'BOOKED' | 'CANCELLED' | 'COMPLETED';

export interface TrainerSlot {
  id: string;
  trainerId: string;
  trainerName: string;
  sport: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  slotType: SlotType;
  maxCapacity: number;
  bookedCount: number;
  venueId?: number;
  venueName?: string;
  price: number;
  status: SlotStatus;
  notes?: string;
  createdAt?: string;
}

export interface TrainerSlotBooking {
  id: string;
  slotId: string;
  trainerId: string;
  userId: string;
  userName: string;
  trainerName?: string;
  tower?: string;
  flatNumber?: string;
  status: 'CONFIRMED' | 'CANCELLED';
  amountPaid: number;
  bookedAt?: string;
}

export interface AcademyProgramSession {
  id?: string;
  programId?: string;
  sessionOrder: number;
  title: string;
  description?: string;
  sessionDate?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  meetingLink?: string;
  qrCheckInToken?: string;
  completed?: boolean;
}

export interface AcademyProgram {
  id: string;
  communityId: string;
  instructorId: string;
  instructorName: string;
  categoryId: string;
  categoryName?: string;
  title: string;
  summary?: string;
  description?: string;
  coverImageUrl?: string;
  learningType: LearningType;
  level: ProgramLevel;
  mode: ProgramMode;
  location?: string;
  onlineMeetingUrl?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  durationMinutes?: number;
  capacity: number;
  enrolledCount: number;
  waitlistCount: number;
  availableSeats: number;
  isFull: boolean;
  pricingType: PricingType;
  price: number;
  prerequisites?: string;
  targetAudience?: string;
  tags?: string;
  certificateEnabled?: boolean;
  status: ProgramStatus;
  averageRating: number;
  reviewCount: number;
  sessions: AcademyProgramSession[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademyEnrollment {
  id: string;
  programId: string;
  programTitle?: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  tower?: string;
  flatNumber?: string;
  seatNumber?: number;
  status: EnrollmentStatus;
  amountPaid: number;
  paymentId?: string;
  qrPassCode?: string;
  signedQrToken?: string;
  qrExpiresAt?: string;
  enrolledAt?: string;
  cancelledAt?: string;
  createdAt?: string;
}

export interface AcademyAttendance {
  id: string;
  sessionId: string;
  programId: string;
  userId: string;
  userName: string;
  tower?: string;
  flatNumber?: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkInMethod?: string;
  markedBy?: string;
  createdAt?: string;
}

export interface AcademyReview {
  id: string;
  programId: string;
  instructorId: string;
  userId: string;
  userName: string;
  overallRating: number;
  instructorRating?: number;
  contentRating?: number;
  reviewComment?: string;
  wouldRecommend?: boolean;
  createdAt?: string;
}

export interface AcademyCertificate {
  id: string;
  certificateNumber: string;
  programId: string;
  enrollmentId?: string;
  programTitle: string;
  categoryName?: string;
  instructorName: string;
  instructorDesignation?: string;
  userId: string;
  userName: string;
  recipientName?: string;
  recipientFlat?: string;
  issueDate: string;
  gradeScore?: string;
  skillsAcquired?: string[];
  verificationHash?: string;
  verificationUrl?: string;
  certificateUrl?: string;
  revoked?: boolean;
}

export interface AcademyRosterItem {
  id: string;
  enrollmentId: string;
  programId: string;
  programTitle?: string;
  userId: string;
  userName: string;
  studentName: string;
  tower?: string;
  flatNumber?: string;
  seatNumber: number;
  status: EnrollmentStatus;
  enrolledAt?: string;
  attendedCount: number;
  totalSessions: number;
  paymentStatus: 'FREE' | 'PAID';
  amount: number;
  checkedInToday: boolean;
  qrToken?: string;
}

export interface AcademyTeachingDashboard {
  activeWorkshops: number;
  totalStudents: number;
  hostedPrograms: AcademyProgram[];
  attendees: AcademyRosterItem[];
  stats: {
    totalGrossRevenue: number;
    platformFeeAmount: number;
    netPayoutAmount: number;
    pendingPayout: number;
    totalLearnersTaught: number;
    activeWorkshopsCount: number;
    completedWorkshopsCount: number;
  };
}

export interface AcademyAdminStats {
  totalPrograms: number;
  activePrograms: number;
  totalActiveWorkshops: number;
  totalResidentFaculty: number;
  totalEnrollments: number;
  totalCertificatesIssued: number;
  grossRevenueGmv: number;
  communityFundContribution: number;
  pendingInstructorApplications: number;
  pendingProgramApprovals: number;
}
