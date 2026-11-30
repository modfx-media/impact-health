/**
 * The production database has one payload_migrations row: name `dev`, batch -1.
 * Payload's migrate() prompts while that row exists. This statement removes
 * that one row. It is not executed by the build.
 */
export const DEV_PUSH_MARKER_DELETE_SQL =
  "DELETE FROM payload_migrations WHERE name='dev' AND batch=-1;";

export type DevPushMarkerRow = {
  id: unknown;
  name: unknown;
  batch: unknown;
};

export function isDevPushBatch(batch: unknown): boolean {
  return Number(batch) === -1;
}

/**
 * Text for a failed production build. Does not delete the row and does not
 * tell anyone to answer the prompt.
 */
export function formatDevPushRefusal(rows: readonly DevPushMarkerRow[]): string {
  const listed = rows.map(
    (row) => `- id=${String(row.id)} name=${String(row.name)} batch=${String(row.batch)}`,
  );
  return [
    "Refusing to run Payload migrations.",
    "payload_migrations contains a dev-push marker (batch = -1). Payload writes that row when push runs outside production.",
    "migrate() then prompts: Would you like to proceed? (y/N). This build does not answer that prompt and does not pass a force or accept-data-loss flag.",
    "This build does not delete the marker.",
    "After the database backup, approve and run this one-row statement, then redeploy:",
    DEV_PUSH_MARKER_DELETE_SQL,
    "Marker rows:",
    ...listed,
  ].join("\n");
}
