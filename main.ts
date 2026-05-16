import { Editor, MarkdownView, Plugin } from "obsidian";

export default class HighlightOnSelectPlugin extends Plugin {
  private popup: HTMLElement | null = null;

  async onload() {
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.removePopup();
        this.attachEditorListener();
      })
    );
    this.attachEditorListener();
  }

  onunload() {
    this.removePopup();
  }

  private attachEditorListener() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) return;

    const editorEl = view.containerEl.querySelector(".cm-editor") as HTMLElement;
    if (!editorEl) return;

    this.registerDomEvent(editorEl, "mouseup", (e: MouseEvent) => {
      // mouseup이 팝업 버튼 위에서 발생한 경우 무시
      if (this.popup && this.popup.contains(e.target as Node)) return;
      this.handleSelectionChange(view.editor);
    });
  }

  private handleSelectionChange(editor: Editor) {
    const selected = editor.getSelection();
    if (!selected || selected.trim() === "") {
      this.removePopup();
      return;
    }
    this.showPopup(editor, selected);
  }

  private showPopup(editor: Editor, selectedText: string) {
    this.removePopup();

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (!rect || rect.width === 0) return;

    const popup = document.createElement("div");
    popup.className = "highlight-on-select-popup";

    const btn = document.createElement("button");
    btn.className = "highlight-on-select-btn";
    btn.textContent = "하이라이트하기";

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.applyHighlight(editor, selectedText);
    });

    popup.appendChild(btn);
    document.body.appendChild(popup);
    this.popup = popup;

    this.positionPopup(popup, rect);
    this.registerDismissListeners(popup);
  }

  private positionPopup(popup: HTMLElement, rect: DOMRect) {
    const MARGIN = 8;
    const popupWidth = popup.offsetWidth || 130;
    const popupHeight = popup.offsetHeight || 32;

    let top = rect.top - popupHeight - MARGIN + window.scrollY;
    let left = rect.left + rect.width / 2 - popupWidth / 2 + window.scrollX;

    // 상단 공간이 부족하면 선택 영역 아래에 배치
    if (top < window.scrollY) {
      top = rect.bottom + MARGIN + window.scrollY;
    }

    // 화면 좌우 경계 초과 방지
    const maxLeft = window.innerWidth - popupWidth - MARGIN;
    left = Math.max(MARGIN, Math.min(left, maxLeft));

    popup.style.top = `${top}px`;
    popup.style.left = `${left}px`;
  }

  private registerDismissListeners(popup: HTMLElement) {
    const onMouseDown = (e: MouseEvent) => {
      if (!popup.contains(e.target as Node)) {
        this.removePopup();
        document.removeEventListener("mousedown", onMouseDown, true);
        document.removeEventListener("scroll", onScroll, true);
        document.removeEventListener("keydown", onKeyDown, true);
      }
    };

    const onScroll = () => {
      this.removePopup();
      document.removeEventListener("mousedown", onMouseDown, true);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        this.removePopup();
        document.removeEventListener("mousedown", onMouseDown, true);
        document.removeEventListener("scroll", onScroll, true);
        document.removeEventListener("keydown", onKeyDown, true);
      }
    };

    document.addEventListener("mousedown", onMouseDown, true);
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("keydown", onKeyDown, true);
  }

  private applyHighlight(editor: Editor, selectedText: string) {
    editor.replaceSelection(`==${selectedText}==`);
    this.removePopup();
  }

  private removePopup() {
    if (this.popup) {
      this.popup.remove();
      this.popup = null;
    }
  }
}
