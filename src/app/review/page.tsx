"use client";
import { useState } from "react";
import { PageTitle, Tabs } from "@/components/ui";
import { PeriodReview, type Kind } from "@/components/PeriodReview";
export default function ReviewPage() {
  const [k, setK] = useState<Kind>("month");
  return (
    <>
      <PageTitle title="Обзоры" subtitle="Месяц · квартал · год" />
      <Tabs<Kind>
        value={k}
        onChange={setK}
        items={[
          ["month", "Месяц"],
          ["quarter", "Квартал"],
          ["year", "Год"],
        ]}
      />
      <PeriodReview key={k} kind={k} />
    </>
  );
}
