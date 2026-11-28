"use client";
import { useState } from "react";
import { useData, update } from "@/lib/store";
import { uid } from "@/lib/domain/dates";
import { Button, ConfirmModal, Input } from "./ui";

export function AreasEditor() {
  const d = useData();
  const [name, setName] = useState("");
  const [del, setDel] = useState<string | null>(null);
  return (
    <div>
      <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>
        Категории можно переименовывать, добавлять и удалять.
      </p>
      {d.areas.map((a) => (
        <div key={a.id} className="flex gap-2 items-center mb-2" data-testid="area-item">
          <span aria-hidden>{a.emoji}</span>
          <Input
            aria-label={`Название направления ${a.name}`}
            value={a.name}
            onChange={(e) =>
              update((x) => {
                const t = x.areas.find((y) => y.id === a.id);
                if (t) t.name = e.target.value;
              })
            }
          />
          <Button size="sm" aria-label={`Удалить направление ${a.name}`} onClick={() => setDel(a.id)}>
            ✕
          </Button>
        </div>
      ))}
      <form
        className="flex gap-2 mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (n) {
            update((x) => void x.areas.push({ id: uid(), name: n, emoji: "⭐", color: "#6b7280" }));
            setName("");
          }
        }}
      >
        <Input
          aria-label="Новое направление"
          placeholder="Новое направление"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button variant="primary" type="submit">
          Добавить
        </Button>
      </form>
      {del && (
        <ConfirmModal
          message="Удалить направление? Цели останутся, но потеряют категорию."
          onNo={() => setDel(null)}
          onYes={() => {
            update((x) => {
              x.areas = x.areas.filter((a) => a.id !== del);
              x.goals.forEach((g) => {
                if (g.areaId === del) g.areaId = "";
              });
            });
            setDel(null);
          }}
        />
      )}
    </div>
  );
}
