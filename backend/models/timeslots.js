const TimeSlot = sequelize.define("TimeSlot", {
  time: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  meetingLink: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});
