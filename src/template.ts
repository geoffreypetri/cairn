/** Contenu initial de index.md pour un nouveau projet. */
export function createTemplate(name: string): { content: string; cursor: number } {
  const before = `# ${name}\n\n**Statut** : actif\n**Description** : `;
  return { content: before + '\n', cursor: before.length };
}
