import React, { useEffect, useMemo, useState } from "react";
import { Calendar, CheckCircle2, Clock, Loader2, MapPin, XCircle } from "lucide-react";
import {
  jewelleryService,
  type JewelleryAppointment,
  type JewelleryVendor,
} from "../../../services/jewellery/jewelleryService";
import { showError, showSuccess } from "../../../utils/ToastUtils";

const PURPOSES = [
  { key: "BROWSE", label: "Browse Collection" },
  { key: "CUSTOM", label: "Custom Order" },
  { key: "BRIDAL", label: "Bridal Consultation" },
  { key: "REPAIR", label: "Repair / Polish" },
  { key: "VALUATION", label: "Gold Valuation" },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  COMPLETED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

function buildUpcomingDates() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    const iso = d.toISOString().split("T")[0];
    const dayName = i === 0 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" });
    const dateStr = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    return { iso, label: `${dayName}, ${dateStr}` };
  });
}

export function AppointmentsTab({
  vendors,
  preselectedVendorId,
}: {
  vendors: JewelleryVendor[];
  preselectedVendorId?: string;
}) {
  const upcomingDates = useMemo(() => buildUpcomingDates(), []);
  const [selectedVendorId, setSelectedVendorId] = useState(preselectedVendorId || "");
  const [bookingDate, setBookingDate] = useState(upcomingDates[0].iso);
  const [bookingTime, setBookingTime] = useState("");
  const [bookingPurpose, setBookingPurpose] = useState("BRIDAL");
  const [notes, setNotes] = useState("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const [appointments, setAppointments] = useState<JewelleryAppointment[]>([]);
  const [loadingAppts, setLoadingAppts] = useState(false);
  const [listTab, setListTab] = useState<"UPCOMING" | "PAST">("UPCOMING");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    if (preselectedVendorId) {
      setSelectedVendorId(String(preselectedVendorId));
      setBookingSuccess(false);
    }
  }, [preselectedVendorId]);

  const loadAppointments = async () => {
    setLoadingAppts(true);
    try {
      const list = await jewelleryService.getMyAppointments();
      setAppointments(list);
    } finally {
      setLoadingAppts(false);
    }
  };

  useEffect(() => {
    void loadAppointments();
  }, []);

  useEffect(() => {
    if (!selectedVendorId || !bookingDate) {
      setAvailableSlots([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    jewelleryService
      .getAvailableSlots(selectedVendorId, bookingDate)
      .then((slots) => {
        if (cancelled) return;
        setAvailableSlots(slots);
        if (!slots.includes(bookingTime)) {
          setBookingTime(slots[0] ?? "");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedVendorId, bookingDate]);

  const selectedVendor = vendors.find((v) => String(v.id) === String(selectedVendorId)) || null;

  const handleConfirmBooking = async () => {
    if (!selectedVendorId || !bookingDate || !bookingTime) {
      showError("Please select a jeweller, consultation date, and available time slot.");
      return;
    }
    setSubmitting(true);
    setBookingSuccess(false);
    try {
      await jewelleryService.bookAppointment({
        vendorId: selectedVendorId,
        date: bookingDate,
        time: bookingTime,
        purpose: bookingPurpose,
        notes: notes.trim() || undefined,
      });
      setBookingSuccess(true);
      setNotes("");
      showSuccess(`Consultation booked with ${selectedVendor?.shopName || "jeweller"}!`);
      await loadAppointments();
      const updatedSlots = await jewelleryService.getAvailableSlots(selectedVendorId, bookingDate);
      setAvailableSlots(updatedSlots);
      setBookingTime(updatedSlots[0] ?? "");
    } catch (err: any) {
      showError(err?.message || "Could not book consultation. Please pick another slot.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingId) return;
    try {
      await jewelleryService.cancelAppointment(cancellingId, cancelReason.trim() || undefined);
      showSuccess("Appointment cancelled.");
      setCancellingId(null);
      setCancelReason("");
      await loadAppointments();
    } catch (err: any) {
      showError(err?.message || "Failed to cancel appointment.");
    }
  };

  const upcomingAppts = appointments.filter((a) => ["PENDING", "CONFIRMED"].includes(a.status));
  const pastAppts = appointments.filter((a) => ["COMPLETED", "CANCELLED"].includes(a.status));
  const displayedAppts = listTab === "UPCOMING" ? upcomingAppts : pastAppts;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
      {/* Left: Book Consultation Form */}
      <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#4F46E5]" />
            Book Consultation
          </h2>
          <p className="text-xs text-[#7C7E8C] mt-1">
            Schedule an in-store trial or video consultation with verified master jewellers
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider">Select Jeweller</label>
            <select
              value={selectedVendorId}
              onChange={(e) => {
                setSelectedVendorId(e.target.value);
                setBookingSuccess(false);
              }}
              className="w-full mt-1.5 p-2.5 sm:p-3 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm text-[#0D0D2B] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
            >
              <option value="">Choose a verified jeweller…</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.shopName} ({v.address})
                </option>
              ))}
            </select>
          </div>

          {/* Interactive 7-day Date Chips + Manual Date Picker */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider">Consultation Date</label>
              <input
                type="date"
                value={bookingDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setBookingDate(e.target.value)}
                className="text-xs px-2.5 py-1 rounded-lg border border-[#EBEFF2] bg-[#F9FAFC] text-[#44475B]"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 mt-2">
              {upcomingDates.map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setBookingDate(d.iso)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    bookingDate === d.iso
                      ? "border-[#A7F3D0] bg-[#E6FAF5] text-[#008767]"
                      : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Available Time Slots */}
          <div>
            <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider flex items-center gap-2">
              <span>Available Time Slots</span>
              {loadingSlots && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F46E5]" />}
            </label>
            {!selectedVendorId ? (
              <p className="text-xs text-[#7C7E8C] mt-2">Select a jeweller to view available slots.</p>
            ) : availableSlots.length === 0 && !loadingSlots ? (
              <p className="text-xs text-rose-600 mt-2">No open slots on this date. Please choose another day.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setBookingTime(slot)}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      bookingTime === slot
                        ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA]"
                        : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Consultation Purpose Chips */}
          <div>
            <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider">Consultation Purpose</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {PURPOSES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setBookingPurpose(p.key)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    bookingPurpose === p.key
                      ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                      : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider">Notes (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Looking for a necklace and matching jhumka set..."
              className="w-full mt-1.5 p-3 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm text-[#0D0D2B] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
            />
          </div>

          <button
            type="button"
            onClick={handleConfirmBooking}
            disabled={submitting || !selectedVendorId || !bookingDate || !bookingTime}
            className="w-full py-3 rounded-xl bg-[#4F46E5] text-white font-bold text-xs sm:text-sm hover:bg-[#4338CA] disabled:opacity-50 transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#00D09C]" />
            {submitting ? "Booking..." : "Confirm Appointment"}
          </button>

          {bookingSuccess && (
            <div className="p-3.5 rounded-2xl bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#008767] flex-shrink-0" />
              <span>Your consultation has been confirmed. The jeweller has reserved your private slot.</span>
            </div>
          )}
        </div>
      </div>

      {/* Right: My Appointments List */}
      <div className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#EBEFF2] pb-3 gap-2 flex-wrap">
          <h3 className="font-extrabold text-[#0D0D2B] text-base tracking-tight">My Consultations</h3>
          <div className="flex items-center gap-1 bg-[#F0F4FF] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setListTab("UPCOMING")}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                listTab === "UPCOMING" ? "bg-white text-[#4F46E5] shadow-2xs" : "text-[#7C7E8C]"
              }`}
            >
              Upcoming ({upcomingAppts.length})
            </button>
            <button
              type="button"
              onClick={() => setListTab("PAST")}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                listTab === "PAST" ? "bg-white text-[#4F46E5] shadow-2xs" : "text-[#7C7E8C]"
              }`}
            >
              Past ({pastAppts.length})
            </button>
          </div>
        </div>

        {loadingAppts ? (
          <div className="py-10 text-center text-xs text-[#7C7E8C] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" /> Loading appointments…
          </div>
        ) : displayedAppts.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#7C7E8C]">
            No {listTab.toLowerCase()} consultations found.
          </div>
        ) : (
          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {displayedAppts.map((appt) => (
              <div
                key={appt.id}
                className="p-4 rounded-2xl border border-[#EBEFF2] bg-[#F9FAFC] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-[#0D0D2B] truncate">{appt.vendorName}</h4>
                    <p className="text-[11px] text-[#7C7E8C] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" /> <span className="truncate">{appt.shopAddress}</span>
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${
                      STATUS_BADGE[appt.status] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#44475B] font-semibold">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#4F46E5]" /> {appt.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#008767]" /> {appt.time}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-[#EBEFF2] text-[10px] font-bold text-[#4F46E5]">
                    {appt.purpose}
                  </span>
                </div>

                {appt.notes && <p className="text-xs text-[#7C7E8C] italic">"{appt.notes}"</p>}

                {["PENDING", "CONFIRMED"].includes(appt.status) && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setCancellingId(appt.id)}
                      className="px-3 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Appointment
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      {cancellingId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#EBEFF2] space-y-3">
            <h4 className="text-base font-extrabold text-[#0D0D2B] tracking-tight">Cancel Consultation?</h4>
            <p className="text-xs text-[#7C7E8C]">
              Let the jeweller know why you need to cancel so they can release the slot.
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (optional, e.g. Rescheduling to weekend)"
              className="w-full p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs"
            />
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCancellingId(null);
                  setCancelReason("");
                }}
                className="flex-1 py-2 rounded-xl border border-[#EBEFF2] text-xs font-semibold text-[#44475B] cursor-pointer"
              >
                Keep Slot
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
