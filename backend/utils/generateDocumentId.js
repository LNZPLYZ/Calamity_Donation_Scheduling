import { randomUUID } from "node:crypto";

export default function generateDocumentId(prefix) {
  const year = new Date().getFullYear();
  const uniqueId = randomUUID().replace(/-/g, "").toUpperCase();

  return `${prefix}${year}${uniqueId}`;
}
