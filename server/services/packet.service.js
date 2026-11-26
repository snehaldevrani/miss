const EventEmitter = require("events");
class PacketService extends EventEmitter {
  findPath(devices, links, source, destination) {
    const ids = new Set(devices.map(d => d.id));
    if (!ids.has(source) || !ids.has(destination)) return null;
    const queue = [[source]], visited = new Set([source]);
    while (queue.length) {
      const path = queue.shift(), current = path[path.length - 1];
      if (current === destination) {
        this.emit("packet:route-found", { source, destination, path });
        return path;
      }
      for (const [a,b] of links) {
        const next = a === current ? b : b === current ? a : null;
        if (next && !visited.has(next)) { visited.add(next); queue.push([...path, next]); }
      }
    }
    this.emit("packet:dropped", { source, destination, reason: "No connected path exists." });
    return null;
  }
}
module.exports = new PacketService();