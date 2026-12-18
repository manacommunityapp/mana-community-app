import { CalendarType } from "../../../services/calendar/calendarService";

export interface CalendarTypeStyle {
  label: string;
  color: string;
  icon: string;
  pastelBg: string;
  pastelBorder: string;
  pastelText: string;
  bannerGradient: string;
}

export const CALENDAR_CONFIG: Record<CalendarType, CalendarTypeStyle> = {
  MY_CALENDAR: {
    label: "My Calendar",
    color: "#4F46E5",
    icon: "📅",
    pastelBg: "#EEF2FF",
    pastelBorder: "#C7D2FE",
    pastelText: "#3730A3",
    bannerGradient: "linear-gradient(135deg, #312E81 0%, #4F46E5 100%)",
  },
  FAMILY_CALENDAR: {
    label: "Family",
    color: "#7C3AED",
    icon: "👨‍👩‍👧",
    pastelBg: "#F3EAFF",
    pastelBorder: "#DDD6FE",
    pastelText: "#6D28D9",
    bannerGradient: "linear-gradient(135deg, #5B21B6 0%, #7C3AED 100%)",
  },
  COMMUNITY_CALENDAR: {
    label: "Community",
    color: "#059669",
    icon: "🏘️",
    pastelBg: "#E6F9F0",
    pastelBorder: "#A7F3D0",
    pastelText: "#047857",
    bannerGradient: "linear-gradient(135deg, #065F46 0%, #10B981 100%)",
  },
  SPORTS_CALENDAR: {
    label: "Sports",
    color: "#16A34A",
    icon: "⚽",
    pastelBg: "#EAFBE7",
    pastelBorder: "#BBF7D0",
    pastelText: "#15803D",
    bannerGradient: "linear-gradient(135deg, #14532D 0%, #16A34A 100%)",
  },
  PAYMENT_DUES: {
    label: "Payments",
    color: "#EA580C",
    icon: "💳",
    pastelBg: "#FFF1E2",
    pastelBorder: "#FED7AA",
    pastelText: "#C2410C",
    bannerGradient: "linear-gradient(135deg, #9A3412 0%, #EA580C 100%)",
  },
  APPOINTMENT_CALENDAR: {
    label: "Appointments",
    color: "#0284C7",
    icon: "🩺",
    pastelBg: "#E8F4FF",
    pastelBorder: "#BAE6FD",
    pastelText: "#0369A1",
    bannerGradient: "linear-gradient(135deg, #075985 0%, #0284C7 100%)",
  },
  STAFF_SCHEDULE: {
    label: "Staff",
    color: "#475569",
    icon: "🔧",
    pastelBg: "#F1F5F9",
    pastelBorder: "#CBD5E1",
    pastelText: "#334155",
    bannerGradient: "linear-gradient(135deg, #1E293B 0%, #475569 100%)",
  },
  TRIP_EVENT_CALENDAR: {
    label: "Trips & Events",
    color: "#DB2777",
    icon: "✈️",
    pastelBg: "#FCEAF4",
    pastelBorder: "#FBCFE8",
    pastelText: "#BE185D",
    bannerGradient: "linear-gradient(135deg, #9D174D 0%, #DB2777 100%)",
  },
};

export const ALL_CALENDAR_TYPES = Object.keys(CALENDAR_CONFIG) as CalendarType[];
