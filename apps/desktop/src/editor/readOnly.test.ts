import { afterEach, describe, expect, it } from 'vitest';
import { createTestEditor } from './testEditor';
import { replaceInEditor } from '../utils/findInEditor';

describe('read-only documents', () => {
  const editors: ReturnType<typeof createTestEditor>[] = [];
  const setup = () => {
    const editor = createTestEditor();
    editors.push(editor);
    editor.commands.insertContent('Keep this text');
    editor.setEditable(false, false);
    return editor;
  };
  afterEach(() => editors.splice(0).forEach((editor) => editor.destroy()));

  it('blocks formatting, insertion and direct transactions without blocking selection', () => {
    const editor = setup();
    const original = editor.getJSON();
    editor.commands.selectAll();
    expect(editor.state.selection.empty).toBe(false);
    editor.commands.toggleBold();
    editor.commands.insertPageBreak();
    editor.view.dispatch(editor.state.tr.insertText('Changed', 1, 5));
    expect(editor.getJSON()).toEqual(original);
  });

  it('blocks undo and resumes editing without losing history', () => {
    const editor = setup();
    editor.commands.undo();
    expect(editor.getText()).toBe('Keep this text');
    editor.setEditable(true, false);
    editor.commands.undo();
    expect(editor.getText()).toBe('');
    editor.commands.redo();
    expect(editor.getText()).toBe('Keep this text');
  });

  it('does not report a successful replacement when editing is restricted', () => {
    const editor = setup();
    expect(replaceInEditor(editor, 'text', 'document', true)).toBe(0);
    expect(editor.getText()).toBe('Keep this text');
  });
});
