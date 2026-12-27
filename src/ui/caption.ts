/** What a film says, over its picture. Screen readers read it out. */
export class Caption {
  readonly element = document.createElement('p');
  private readonly text = document.createElement('span');

  constructor() {
    this.element.className = 'caption';
    this.element.setAttribute('role', 'status');
    this.element.append(this.text);
  }

  /** Shows a line, or nothing. It may be told the same again and again. */
  show(line: { readonly text: string; readonly title?: true } | null): void {
    const text = line?.text ?? '';
    if (this.text.textContent === text) return;
    this.text.textContent = text;
    this.element.classList.toggle('title', line?.title === true);
    // A new line fades in anew.
    this.text.style.animation = 'none';
    void this.text.offsetWidth;
    this.text.style.animation = '';
  }
}
