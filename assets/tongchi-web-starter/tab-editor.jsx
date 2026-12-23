import React from 'react';

export default function TabEditor({title, actions, children}) {
  return <section className="tc-tab-editor">
    <header><h2>{title}</h2></header>
    <div className="tc-tab-editor-body">{children}</div>
    <footer>{actions}</footer>
  </section>;
}

export function EditorMode({children,hidden=false}) {
  return <div className="tc-editor-mode" data-tc-editor-mode hidden={hidden}>{children}</div>;
}
