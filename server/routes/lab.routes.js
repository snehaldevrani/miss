const router = require("express").Router();
const { Readable } = require("stream");
const packetService = require("../services/packet.service");
const { protect } = require("../middleware/auth.middleware");
const TraceLog = require("../models/TraceLog");

router.use(protect);

// deterministic timing: same device always gets same duration
function hopTimings(pathDevices) {
  let delay = 0;
  return pathDevices.map(d => {
    const seed = d.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const base = { pc: 25, router: 55, server: 110 }[d.type] || 40;
    const duration = base + (seed % Math.max(1, (base * 0.6) | 0));
    const op = { pc: "Send Packet", router: "Route Lookup", server: "Process Request" }[d.type] || "Forward";
    const t = { name: d.name || d.id, type: d.type || "pc", op, delay, duration,
                status: duration > 100 ? "slow" : "success" };
    delay += (duration * 0.4) | 0;
    return t;
  });
}

function ipSegment(ip = "") {
  if (ip.startsWith("192.168.")) return "192.168.x.x";
  if (ip.startsWith("10."))      return "10.x.x.x";
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return "172.16.x.x";
  return "External";
}

router.post("/trace", async (req, res, next) => {
  try {
    const { devices = [], links = [], source, destination } = req.body;
    const path = packetService.findPath(devices, links, source, destination);
    const byId = new Map(devices.map(d => [d.id, d]));
    const srcDev = byId.get(source) || {};
    const dstDev = byId.get(destination) || {};

    if (!path) {
      await TraceLog.create({
        owner: req.user.id, delivered: false,
        source: srcDev, destination: dstDev,
        hops: 0, path: [], hopTimings: [], durationMs: 0,
        error: "No connected path exists.",
        segment: ipSegment(srcDev.ip),
      });
      return res.status(404).json({ delivered: false, message: "Destination unreachable: no connected path exists.", path: null });
    }

    const pathDevices = path.map(id => byId.get(id));
    const timings = hopTimings(pathDevices);
    const durationMs = timings.reduce((s, t) => Math.max(s, t.delay + t.duration), 0);

    await TraceLog.create({
      owner: req.user.id, delivered: true,
      source: srcDev, destination: dstDev,
      hops: path.length - 1,
      path: pathDevices,
      hopTimings: timings,
      durationMs,
      segment: ipSegment(srcDev.ip),
    });

    res.json({ delivered: true, path: pathDevices, hops: path.length - 1,
               message: "Packet route found.", hopTimings: timings, durationMs });
  } catch (e) { next(e); }
});

router.get("/export/:id", async (req, res, next) => {
  try {
    const Topology = require("../models/Topology");
    const item = await Topology.findOne({ _id: req.params.id, owner: req.user.id }).lean();
    if (!item) return res.status(404).json({ message: "Topology not found." });
    const payload = JSON.stringify({ name: item.name, description: item.description,
      devices: item.devices, links: item.links, tags: item.tags }, null, 2);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="${item.name.replace(/[^a-z0-9-_]/gi, "_")}.json"`);
    Readable.from([payload]).pipe(res);
  } catch (e) { next(e); }
});

module.exports = router;
