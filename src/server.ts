import app from "./app";
import config from "./config";
import { initDB } from "./config/db";

const main = async () => {
  try {
    await initDB();

    app.listen(config.port, "0.0.0.0", () => {
      console.log(`Server is running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

main();
