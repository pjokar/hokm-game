import { start } from "./app.js";

const PORT = Number(process.env.PORT) || 3001;
start(PORT).then((port) => {
  console.log(`Server listening on http://localhost:${port}`);
});
