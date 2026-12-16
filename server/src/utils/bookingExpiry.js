import Booking from "../models/Booking.js";
import DarshanSlot from "../models/DarshanSlot.js";

const indiaDate = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

const indiaTime = () => new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
}).format(new Date());

export async function expireCompletedBookings() {
  const today = indiaDate();
  const nowTime = indiaTime();
  const candidates = await Booking.find({
    status: "confirmed",
    visitDate: { $lte: new Date(`${today}T00:00:00.000Z`) },
  }).populate("slot", "visitDate endTime");

  for (const booking of candidates) {
    const bookingDate = booking.visitDate.toISOString().slice(0, 10);
    const slot = booking.slot;
    const hasEnded = bookingDate < today || (bookingDate === today && slot && slot.endTime <= nowTime);
    if (!hasEnded) continue;

    const result = await Booking.updateOne(
      { _id: booking._id, status: "confirmed" },
      { $set: { status: "expired" } },
    );
    if (result.modifiedCount && slot) {
      await DarshanSlot.updateOne(
        { _id: slot._id, bookedCount: { $gte: booking.quantity } },
        { $inc: { bookedCount: -booking.quantity } },
      );
    }
  }
}
