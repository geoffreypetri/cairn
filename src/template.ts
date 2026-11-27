/** Initial content of index.md for a new project. */
export function createTemplate(name: string): { content: string; cursor: number } {
  const before = `# ${name}\n\n**Status**: active\n**Description**: `;
  return { content: before + '\n', cursor: before.length };
}
