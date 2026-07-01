import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';

/**
 * Minimal JSON-file backed store. Reads are served from an in-memory cache;
 * writes are persisted atomically (write-to-temp then rename) so a crash
 * mid-write cannot corrupt the data file.
 */
export class PassStore {
  #file;
  #cache = null;

  constructor(file) {
    this.#file = file;
  }

  async #load() {
    if (this.#cache) return this.#cache;
    try {
      const raw = await readFile(this.#file, 'utf8');
      const parsed = JSON.parse(raw);
      this.#cache = Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      if (err.code === 'ENOENT') {
        this.#cache = [];
      } else {
        throw err;
      }
    }
    return this.#cache;
  }

  async #persist() {
    await mkdir(dirname(this.#file), { recursive: true });
    const tmp = `${this.#file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.#cache, null, 2), 'utf8');
    await rename(tmp, this.#file);
  }

  async list() {
    const passes = await this.#load();
    return [...passes].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }

  async get(id) {
    const passes = await this.#load();
    return passes.find((p) => p.id === id) ?? null;
  }

  async add(pass) {
    const passes = await this.#load();
    passes.push(pass);
    await this.#persist();
    return pass;
  }

  async remove(id) {
    const passes = await this.#load();
    const idx = passes.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    passes.splice(idx, 1);
    await this.#persist();
    return true;
  }
}
