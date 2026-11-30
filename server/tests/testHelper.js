import { connectDB } from "../src/config/db.js";
import app from "../src/app.js";
import mongoose from "mongoose";
import { githubQueue } from "../src/queues/github.queue.js";
import { notificationQueue } from "../src/queues/notification.queue.js";

export async function createTestContext() {
  await connectDB();
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  const teardown = async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    try {
      await githubQueue.close();
    } catch (_) {}
    try {
      await notificationQueue.close();
    } catch (_) {}
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  };

  return { server, baseUrl, teardown };
}
