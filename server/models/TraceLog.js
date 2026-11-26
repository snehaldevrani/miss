const mongoose = require("mongoose");
const traceLogSchema = new mongoose.Schema({
  owner:       { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  delivered:   { type: Boolean, required: true },
  source:      { type: mongoose.Schema.Types.Mixed },
  destination: { type: mongoose.Schema.Types.Mixed },
  hops:        { type: Number, default: 0 },
  path:        [mongoose.Schema.Types.Mixed],
  hopTimings:  [mongoose.Schema.Types.Mixed],
  durationMs:  { type: Number, default: 0 },
  error:       { type: String, default: null },
  segment:     { type: String, default: "LAN" },
}, { timestamps: true });

module.exports = mongoose.model("TraceLog", traceLogSchema);
