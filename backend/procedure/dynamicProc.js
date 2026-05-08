import { db } from "../server.js";
export async function callSP(spName, params = []) {
  try {
    // Create placeholders (?, ?, ?)
    const placeholders = params.map(() => "?").join(", ");

    // CALL sp_name(?, ?, ?)
    const query = `CALL ${spName}(${placeholders})`;

    const [rows] = await db.query(query, params);

    // MySQL returns result sets as nested arrays
    return rows;
  } catch (error) {
    console.error(`Error calling stored procedure ${spName}:`, error);
    throw error;
  }
}

//...
