/**
 * Simple LRU (Least Recently Used) cache with optional TTL support.
 *
 * Data-structure design:
 * - Hash map (Map) provides O(1) key -> node lookups.
 * - Doubly linked list tracks recency in O(1):
 *      head = most recently used
 *      tail = least recently used (eviction target)
 *
 * This implementation is intentionally "from scratch" to demonstrate
 * algorithms/data-structures skills for CS 499.
 */

class Node {
  constructor(key, value, expiresAt) {
    this.key = key;
    this.value = value;
    this.expiresAt = expiresAt; // number (ms since epoch) or null
    this.prev = null;
    this.next = null;
  }
}

class LRUCache {
  /**
   * @param {{ maxSize?: number, ttlMs?: number }} options
   */
  constructor(options = {}) {
    this.maxSize = Number.isInteger(options.maxSize) ? options.maxSize : 100;
    this.ttlMs = Number.isInteger(options.ttlMs) ? options.ttlMs : 0;

    this.map = new Map();
    this.head = null;
    this.tail = null;
  }

  _now() {
    return Date.now();
  }

  _isExpired(node) {
    return typeof node.expiresAt === 'number' && this._now() > node.expiresAt;
  }

  _removeNode(node) {
    if (!node) return;

    if (node.prev) node.prev.next = node.next;
    if (node.next) node.next.prev = node.prev;

    if (this.head === node) this.head = node.next;
    if (this.tail === node) this.tail = node.prev;

    node.prev = null;
    node.next = null;
  }

  _addToFront(node) {
    if (!node) return;

    node.prev = null;
    node.next = this.head;

    if (this.head) this.head.prev = node;
    this.head = node;

    if (!this.tail) this.tail = node;
  }

  _moveToFront(node) {
    if (!node || this.head === node) return;
    this._removeNode(node);
    this._addToFront(node);
  }

  _evictIfNeeded() {
    while (this.map.size > this.maxSize && this.tail) {
      const toRemove = this.tail;
      this.delete(toRemove.key);
    }
  }

  /**
   * Get a value from cache. O(1) average.
   * @param {string} key
   * @returns {any | undefined}
   */
  get(key) {
    const node = this.map.get(key);
    if (!node) return undefined;

    if (this._isExpired(node)) {
      this.delete(key);
      return undefined;
    }

    this._moveToFront(node);
    return node.value;
  }

  /**
   * Set a value in cache. O(1) average.
   * @param {string} key
   * @param {any} value
   */
  set(key, value) {
    const existing = this.map.get(key);
    const expiresAt = this.ttlMs > 0 ? this._now() + this.ttlMs : null;

    if (existing) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      this._moveToFront(existing);
      return;
    }

    const node = new Node(key, value, expiresAt);
    this._addToFront(node);
    this.map.set(key, node);
    this._evictIfNeeded();
  }

  /**
   * Delete a cache entry. O(1).
   * @param {string} key
   * @returns {boolean}
   */
  delete(key) {
    const node = this.map.get(key);
    if (!node) return false;

    this._removeNode(node);
    return this.map.delete(key);
  }

  /**
   * Clear entire cache. O(n).
   */
  clear() {
    this.map.clear();
    this.head = null;
    this.tail = null;
  }

  /**
   * @returns {number}
   */
  size() {
    return this.map.size;
  }
}

module.exports = { LRUCache };
