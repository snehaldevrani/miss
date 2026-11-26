const router = require("express").Router();
const { protect, adminOnly } = require("../middleware/auth.middleware");
const User = require("../models/User");
const Topology = require("../models/Topology");
const TraceLog = require("../models/TraceLog");

router.use(protect, adminOnly);

router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find().select("-password").lean();
    const withStats = await Promise.all(users.map(async u => {
      const [topologies, traces] = await Promise.all([
        Topology.countDocuments({ owner: u._id }),
        TraceLog.countDocuments({ owner: u._id }),
      ]);
      return { ...u, topologies, traces };
    }));
    res.json({ users: withStats, total: withStats.length });
  } catch (e) { next(e); }
});

router.put("/users/:id/role", async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["admin", "user"].includes(role))
      return res.status(400).json({ message: "Role must be admin or user." });
    if (req.params.id === req.user.id.toString())
      return res.status(400).json({ message: "Cannot change your own role." });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  } catch (e) { next(e); }
});

module.exports = router;
