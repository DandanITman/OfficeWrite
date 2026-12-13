import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

/** Contenteditable alone does not stop commands, undo or asynchronous inserts. */
export const ReadOnlyGuard = Extension.create({
  name: 'readOnlyGuard',
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [new Plugin({
      filterTransaction: (transaction) => !transaction.docChanged || editor.isEditable,
    })];
  },
});
