import { sequelize } from "../config/db.js";
import { isReadOnly } from "../middleware/readOnly.js";

export const getHealth = async (request, response) => {
  try {
    await sequelize.authenticate();
    response.status(200).json({
      success: true,
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Error en getHealth:", error.message);
    response.status(503).json({
      success: false,
      status: "error",
      database: "unreachable",
    });
  }
};

export const getSystemConfig = (request, response) => {
  response.status(200).json({
    success: true,
    data: { readOnly: isReadOnly() },
  });
};
