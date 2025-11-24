/**
 * Message notification system for displaying user feedback
 */

class MessageManager {
  constructor(containerSelector) {
    this.container = Utils.getElement(containerSelector);
    if (!this.container) {
      console.warn(`Message container not found: ${containerSelector}`);
    }
  }

  /**
   * Display a message to the user
   * @param {string} text - Message text
   * @param {string} type - Message type (success, error, warning, info)
   * @param {number} duration - Display duration in milliseconds
   */
  show(text, type = "success", duration = 3500) {
    if (!this.container) return;

    const message = this._createMessageElement(text, type);
    this.container.appendChild(message);

    requestAnimationFrame(() => {
      message.classList.add("show");
    });

    setTimeout(() => {
      message.classList.remove("show");
      setTimeout(() => message.remove(), 500);
    }, duration);
  }

  /**
   * Create message DOM element
   * @private
   * @param {string} text - Message text
   * @param {string} type - Message type
   * @returns {HTMLElement} Message element
   */
  _createMessageElement(text, type) {
    const message = document.createElement("div");
    message.className = `message message-${type}`;
    message.textContent = text;
    return message;
  }
}
