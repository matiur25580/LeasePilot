/**
 * Builds a tenant-scoped optimistic concurrency filter for Mongoose updates.
 * The timestamp is captured from the document read during validation. MongoDB
 * applies the write only if no other update has changed that document since.
 */
export function optimisticTenantUpdateFilter(
  documentId: string,
  organizationId: string,
  observedUpdatedAt: Date
) {
  return {
    _id: documentId,
    organizationId,
    updatedAt: observedUpdatedAt
  } as const;
}
