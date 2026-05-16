'use strict';

var obsidian = require('obsidian');

class HighlightOnSelectPlugin extends obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.popup = null;
  }

  async onload() {
    this.registerEvent(
      this.app.workspace.on('active-leaf-change', () => {
        this.removePopup();
        this.attachEditorListener();
      })
    );
    this.attachEditorListener();
  }

  onunload() {
    this.removePopup();
  }

  attachEditorListener() {
    const view = this.app.workspace.getActiveViewOfType(obsidian.MarkdownView);
    if (!view) return;

    const editorEl = view.containerEl.querySelector('.cm-editor');
    if (!editorEl) return;

    this.registerDomEvent(editorEl, 'mouseup', (e) => {
      if (this.popup && this.popup.contains(e.target)) return;
      this.handleSelectionChange(view.editor);
    });
  }

  handleSelectionChange(editor) {
    const selected = editor.getSelection();
    if (!selected || selected.trim() === '') {
      this.removePopup();
      return;
    }
    this.showPopup(editor, selected);
  }

  showPopup(editor, selectedText) {
    this.removePopup();

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (!rect || rect.width === 0) return;

    // 버튼 클릭 시 selection이 해제되므로, 지금 위치를 미리 저장
    const from = editor.getCursor('from');
    const to = editor.getCursor('to');

    const popup = document.createElement('div');
    popup.className = 'highlight-on-select-popup';

    const btn = document.createElement('button');
    btn.className = 'highlight-on-select-btn';
    btn.textContent = '하이라이트하기';

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.applyHighlight(editor, selectedText, from, to);
    });

    popup.appendChild(btn);
    document.body.appendChild(popup);
    this.popup = popup;

    // 팝업이 DOM에 추가된 후 위치 계산
    requestAnimationFrame(() => {
      this.positionPopup(popup, rect);
    });

    this.registerDismissListeners(popup);
  }

  positionPopup(popup, rect) {
    const MARGIN = 8;
    const popupWidth = popup.offsetWidth || 130;
    const popupHeight = popup.offsetHeight || 36;

    let top = rect.top - popupHeight - MARGIN + window.scrollY;
    let left = rect.left + rect.width / 2 - popupWidth / 2 + window.scrollX;

    if (top < window.scrollY + MARGIN) {
      top = rect.bottom + MARGIN + window.scrollY;
    }

    const maxLeft = window.innerWidth - popupWidth - MARGIN;
    left = Math.max(MARGIN, Math.min(left, maxLeft));

    popup.style.top = top + 'px';
    popup.style.left = left + 'px';
  }

  registerDismissListeners(popup) {
    const cleanup = () => {
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };

    const onMouseDown = (e) => {
      if (!popup.contains(e.target)) {
        this.removePopup();
        cleanup();
      }
    };

    const onScroll = () => {
      this.removePopup();
      cleanup();
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        this.removePopup();
        cleanup();
      }
    };

    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('scroll', onScroll, true);
    document.addEventListener('keydown', onKeyDown, true);
  }

  applyHighlight(editor, selectedText, from, to) {
    editor.replaceRange('==' + selectedText + '==', from, to);
    this.removePopup();
  }

  removePopup() {
    if (this.popup) {
      this.popup.remove();
      this.popup = null;
    }
  }
}

module.exports = HighlightOnSelectPlugin;
