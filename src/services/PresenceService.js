class PresenceService {
    #online = new Map();
  
    add(userId, socketId) {
      if (!this.#online.has(userId)) this.#online.set(userId, new Set());
      this.#online.get(userId).add(socketId);
    }
  
    remove(userId, socketId) {
      const sockets = this.#online.get(userId);
      if (!sockets) return;
      sockets.delete(socketId);
      if (sockets.size === 0) this.#online.delete(userId);
    }
  
    isOnline(userId) {
      return this.#online.has(userId);
    }
  
    getAllOnline() {
      return [...this.#online.keys()];
    }
  }
  
  export default new PresenceService();