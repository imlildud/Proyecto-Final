import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

const Session = sequelize.define(
  "Session",
  {
    sessionId: {
      type: DataTypes.STRING(255),
      primaryKey: true,
      field: "sid",
    },
    sessionData: {
      type: DataTypes.JSON,
      allowNull: false,
      field: "sess",
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "expire",
    },
  },
  {
    tableName: "session",
    timestamps: false,
  }
);

export default Session;
