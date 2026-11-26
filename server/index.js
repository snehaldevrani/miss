require("dotenv").config();
const dns = require("node:dns");
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const topologyRoutes = require("./routes/topology.routes");
const labRoutes = require("./routes/lab.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();
const mongoDnsServers = process.env.MONGO_DNS_SERVERS?.split(",").map(server => server.trim()).filter(Boolean);
if (mongoDnsServers?.length) dns.setServers(mongoDnsServers);
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "PacketPlay API", timestamp: new Date().toISOString() }));
app.use("/api/auth", authRoutes);
app.use("/api/topologies", topologyRoutes);
app.use("/api/lab", labRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/admin", require("./routes/admin.routes"));
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  connectDB().then(async () => {
    app.listen(PORT, () => console.log(`PacketPlay API running on :${PORT}`));
    const User = require("./models/User");
    const bcrypt = require("bcryptjs");
    const exists = await User.findOne({ role: "admin" });
    if (!exists) {
      await User.create({ name: "Admin", email: "admin@packetplay.io", password: await bcrypt.hash("Admin1234!", 10), role: "admin" });
      console.log("Default admin created: admin@packetplay.io / Admin1234!");
    }
  }).catch(err => { console.error("Startup failed:", err.message); process.exit(1); });
}
module.exports = app;