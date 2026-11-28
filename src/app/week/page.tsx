"use client";
import { PageTitle } from "@/components/ui";
import { PeriodReview } from "@/components/PeriodReview";
export default function WeekPage() {
  return (
    <>
      <PageTitle title="Неделя" subtitle="Главная цель, три результата, анализ и план следующей недели" />
      <PeriodReview kind="week" />
    </>
  );
}
