/** Posts that are only scaffolding and never published. */
const DRAFTS = new Set(["dummy"]);

export const isPublishedPost = ({ id }: { id: string }) => !DRAFTS.has(id);
