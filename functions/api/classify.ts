import { handleClassification } from "../../server/handler";

type Bindings = {
  JEV_ENABLED?: string;
  TYPESAFE_API_KEY?: string;
  ROUTER_QUOTA?: { prepare(sql: string): { first(): Promise<unknown> } };
};

// A single atomic counter across edge locations. No task, IP, account or browser identifiers.
export const reserveSql = `INSERT INTO router_checks (day, used) VALUES (date('now'), 1)
  ON CONFLICT(day) DO UPDATE SET used = used + 1 WHERE used < 1000 RETURNING used`;

export function onRequest({ request, env }: { request: Request; env: Bindings }) {
  return handleClassification(request,
    env.JEV_ENABLED === "true" && env.ROUTER_QUOTA ? env.TYPESAFE_API_KEY : undefined,
    async () => Boolean(await env.ROUTER_QUOTA?.prepare(reserveSql).first()),
  );
}
