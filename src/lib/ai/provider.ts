/**
 * Архитектурный задел ИИ-помощника (в релизе 1.0 реализации нет).
 * Правила:
 *  - вызов возможен только с явным согласием пользователя (consent);
 *  - провайдер возвращает предложения; применяет их только пользователь;
 *  - у ИИ нет операций удаления/изменения целей;
 *  - в запрос попадают только поля, перечисленные в `share`.
 */
export type AIFeature =
  | "goal-setting"
  | "task-decomposition"
  | "priority-advice"
  | "daily-analysis"
  | "weekly-analysis"
  | "obstacles"
  | "planning-advice"
  | "balance-analysis";

export interface AIRequest {
  feature: AIFeature;
  consent: true;
  share: Record<string, unknown>;
}
export interface Suggestion {
  id: string;
  title: string;
  body: string;
  /** Предлагаемое действие; выполняется только после подтверждения пользователя. */
  proposedAction?: { type: "create-task" | "create-goal" | "note"; payload: Record<string, unknown> };
}
export interface AIProvider {
  name: string;
  suggest(req: AIRequest): Promise<Suggestion[]>;
}
