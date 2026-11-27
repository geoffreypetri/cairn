import { describe, expect, it } from 'vitest';
import { createTemplate } from '../src/template';

describe('createTemplate', () => {
  it('génère le modèle avec le nom du dossier en titre', () => {
    const { content } = createTemplate('suivi-pv');
    expect(content).toBe('# suivi-pv\n\n**Statut** : actif\n**Description** : \n');
  });

  it('place le curseur en fin de ligne Description', () => {
    const { content, cursor } = createTemplate('suivi-pv');
    expect(content.slice(0, cursor).endsWith('**Description** : ')).toBe(true);
    expect(content[cursor]).toBe('\n');
  });
});
