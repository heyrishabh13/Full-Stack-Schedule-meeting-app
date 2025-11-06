const Booking = require("./booking");
const TimeSlot = require("./timeslots");

TimeSlot.hasMany(Booking);
Booking.belongsTo(TimeSlot);

module.exports = {
  Booking,
  TimeSlot,
};
