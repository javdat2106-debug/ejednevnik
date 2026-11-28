"use client";
import { useSyncExternalStore } from "react";
import { AppDataSchema, emptyData, type AppData } from "./schema";
import { clearEmergency, loadRaw, saveEmergency, saveRaw, takeEmergency } from "./storage";

type Listener = () => void;

class Store {
  private data: AppData = emptyData();
  private listeners = new Set<Listener>();
  private _ready = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private initPromise: Promise<void> | null = null;

  get ready() {
    return this._ready;
  }
  getSnapshot = () => this.data;
  getReady = () => this._ready;
  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  private emit() {
    this.listeners.forEach((l) => l());
  }

  init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = (async () => {
        const raw = await loadRaw();
        if (raw) {
          const parsed = AppDataSchema.safeParse(raw);
          if (parsed.success) this.data = parsed.data;
          else console.warn("Сохранённые данные не прошли проверку, используется пустое состояние");
        }
        const em = takeEmergency();
        if (em) {
          const parsedEm = AppDataSchema.safeParse(em);
          if (parsedEm.success) {
            this.data = parsedEm.data;
            this.scheduleSave();
          } else clearEmergency();
        }
        this._ready = true;
        this.emit();
      })();
    }
    return this.initPromise;
  }

  update(fn: (draft: AppData) => void) {
    const draft = structuredClone(this.data);
    fn(draft);
    this.data = draft;
    this.emit();
    this.scheduleSave();
  }

  replace(data: AppData) {
    this.data = data;
    this.emit();
    this.scheduleSave();
  }

  private scheduleSave() {
    this.dirty = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), 100);
  }

  async flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.dirty) return;
    this.dirty = false;
    await saveRaw(this.data);
    if (!this.dirty) clearEmergency();
  }

  /** Вызывается при закрытии/скрытии страницы: гарантированно синхронное сохранение. */
  emergencySave() {
    if (this.dirty) saveEmergency(this.data);
  }
}

export const store = new Store();

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    store.emergencySave();
    void store.flush();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      store.emergencySave();
      void store.flush();
    }
  });
}

export function useData(): AppData {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
export function useReady(): boolean {
  return useSyncExternalStore(store.subscribe, store.getReady, () => false);
}
export const update = (fn: (d: AppData) => void) => store.update(fn);
