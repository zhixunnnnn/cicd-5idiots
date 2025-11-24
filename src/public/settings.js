/**
 * Settings page functionality
 */

/**
 * Settings page functionality
 * Implements SOLID principles for maintainable and extensible code
 */

/**
 * Configuration constants for the settings page
 * Centralizes all configuration values to follow Single Responsibility Principle
 */
const SETTINGS_CONSTANTS = {
  SELECTORS: {
    CONTENT_SECTION: ".content-section",
    CATEGORY_LINK: ".category-link",
    SETTINGS_MAIN: ".settings-main",
    CUSTOM_DROPDOWN: ".custom-dropdown",
    CUSTOM_DROPDOWN_BUTTON: ".custom-dropdown-button",
    CUSTOM_DROPDOWN_MENU: ".custom-dropdown-menu",
    CUSTOM_DROPDOWN_OPTION: ".custom-dropdown-option",
    MAIN_HEADER: "#mainHeader",
    USER_CHIP: "#userChip",
    USER_DROPDOWN: "#userDropdown",
    USER_DROPDOWN_BACKDROP: "#userDropdownBackdrop",
    AVATAR_INPUT: "#avatarInput",
    AVATAR_PREVIEW: "#avatarPreview",
    MESSAGE_CONTAINER: "#messageContainer",
  },
  CLASSES: {
    ACTIVE: "active",
    REVEALED: "revealed",
    DROPDOWN_UP: "dropdown-up",
    DROPDOWN_OPEN: "dropdown-open",
    SELECTED: "selected",
    SCROLLED: "scrolled",
    INVISIBLE: "invisible",
    SHOW: "show",
  },
  ANIMATION: {
    SCROLL_THRESHOLD: 0.15,
    SCROLL_MARGIN: "0px 0px -50px 0px",
    STAGGER_DELAY: 80,
    STAGGER_INCREMENT: 50,
    MENU_HEIGHT_ESTIMATE: 200,
    SCROLL_OFFSET: 20,
    DEBOUNCE_DELAY: 50,
    SCROLL_COMPLETE_DELAY: 900,
  },
  API: {
    BASE_URL: "/api/user",
    ENDPOINTS: {
      SETTINGS: "/settings",
      PROFILE: "/profile",
      PREFERENCES: "/preferences",
      PASSWORD: "/password",
      ACCOUNT: "/account",
    },
  },
};

/**
 * API Service Layer
 * Handles all HTTP communication with the backend
 * Follows Dependency Inversion Principle by providing an abstraction
 */
class UserSettingsApiService {
  /**
   * Retrieves authentication token from localStorage
   * @returns {string|null} JWT token or null if not found
   */
  _getAuthToken() {
    return localStorage.getItem("token") || sessionStorage.getItem("token");
  }

  /**
   * Performs an authenticated HTTP request
   * @param {string} endpoint - API endpoint path
   * @param {Object} options - Fetch API options
   * @returns {Promise<Response>} Fetch response
   */
  async _authenticatedRequest(endpoint, options = {}) {
    const token = this._getAuthToken();
    if (!token) {
      throw new Error("Authentication required");
    }

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    };

    const response = await fetch(
      `${SETTINGS_CONSTANTS.API.BASE_URL}${endpoint}`,
      {
        ...options,
        headers,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `HTTP error! status: ${response.status}`
      );
    }

    return response.json();
  }

  /**
   * Fetches user settings from the backend
   * @returns {Promise<Object>} User settings object
   */
  async getUserSettings() {
    return this._authenticatedRequest(
      SETTINGS_CONSTANTS.API.ENDPOINTS.SETTINGS,
      {
        method: "GET",
      }
    );
  }

  /**
   * Updates user profile information
   * @param {Object} profileData - Object containing name and/or email
   * @returns {Promise<Object>} Updated user object
   */
  async updateProfile(profileData) {
    return this._authenticatedRequest(
      SETTINGS_CONSTANTS.API.ENDPOINTS.PROFILE,
      {
        method: "PUT",
        body: JSON.stringify(profileData),
      }
    );
  }

  /**
   * Updates user preferences
   * @param {Object} preferences - Object containing currency, measurementSystem, and/or timezone
   * @returns {Promise<Object>} Updated user object
   */
  async updatePreferences(preferences) {
    return this._authenticatedRequest(
      SETTINGS_CONSTANTS.API.ENDPOINTS.PREFERENCES,
      {
        method: "PUT",
        body: JSON.stringify(preferences),
      }
    );
  }

  /**
   * Updates user password
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Success response
   */
  async updatePassword(currentPassword, newPassword) {
    return this._authenticatedRequest(
      SETTINGS_CONSTANTS.API.ENDPOINTS.PASSWORD,
      {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword }),
      }
    );
  }

  /**
   * Deletes user account
   * @returns {Promise<Object>} Success response
   */
  async deleteAccount() {
    return this._authenticatedRequest(
      SETTINGS_CONSTANTS.API.ENDPOINTS.ACCOUNT,
      {
        method: "DELETE",
      }
    );
  }
}

class DropdownManager {
  constructor() {
    this.activeDropdown = null;
    this.messageManager = null;
  }

  initialize(messageManager) {
    this.messageManager = messageManager;
    const dropdowns = Utils.getElements(
      SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN
    );

    dropdowns.forEach((dropdown) => {
      this._initializeDropdown(dropdown);
    });

    this._setupGlobalEventListeners();
  }

  _initializeDropdown(dropdown) {
    const button = dropdown.querySelector(
      SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN_BUTTON
    );
    const menu = dropdown.querySelector(
      SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN_MENU
    );
    const options = dropdown.querySelectorAll(
      SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN_OPTION
    );
    const select = dropdown.querySelector("select.form-select");
    const valueSpan = button?.querySelector(".dropdown-value");

    if (!button || !menu || !select) {
      console.warn("Dropdown missing required elements", dropdown);
      return;
    }

    this._setInitialValue(select, valueSpan);
    this._markSelectedOption(options, select.value);
    this._setupDropdownEvents(
      dropdown,
      button,
      menu,
      options,
      select,
      valueSpan
    );
  }

  _setInitialValue(select, valueSpan) {
    const selectedOption = select.querySelector("option:checked");
    if (selectedOption && valueSpan) {
      valueSpan.textContent = selectedOption.textContent;
    }
  }

  _markSelectedOption(options, selectedValue) {
    options.forEach((option) => {
      if (option.dataset.value === selectedValue) {
        option.classList.add(SETTINGS_CONSTANTS.CLASSES.SELECTED);
      }
    });
  }

  _setupDropdownEvents(dropdown, button, menu, options, select, valueSpan) {
    button.addEventListener("click", (e) =>
      this._handleButtonClick(e, dropdown, button, menu)
    );

    options.forEach((option) => {
      option.addEventListener("click", (e) =>
        this._handleOptionClick(
          e,
          dropdown,
          button,
          menu,
          options,
          option,
          select,
          valueSpan
        )
      );
    });
  }

  _handleButtonClick(e, dropdown, button, menu) {
    e.stopPropagation();
    const isActive = button.classList.contains(
      SETTINGS_CONSTANTS.CLASSES.ACTIVE
    );

    this._closeAllDropdowns(button);

    if (isActive) {
      this._closeDropdown(dropdown, button, menu);
    } else {
      this._openDropdown(dropdown, button, menu);
    }
  }

  _handleOptionClick(
    e,
    dropdown,
    button,
    menu,
    options,
    clickedOption,
    select,
    valueSpan
  ) {
    e.stopPropagation();

    const value = clickedOption.dataset.value;
    const text = clickedOption.textContent.trim();

    this._updateSelectValue(select, value);
    this._updateButtonDisplay(valueSpan, text);
    this._updateSelectedState(options, clickedOption);
    this._closeDropdown(dropdown, button, menu);
    this._reinitializeIcons();
  }

  _updateSelectValue(select, value) {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  _updateButtonDisplay(valueSpan, text) {
    if (valueSpan) {
      valueSpan.textContent = text;
    }
  }

  _updateSelectedState(options, selectedOption) {
    options.forEach((opt) =>
      opt.classList.remove(SETTINGS_CONSTANTS.CLASSES.SELECTED)
    );
    selectedOption.classList.add(SETTINGS_CONSTANTS.CLASSES.SELECTED);
  }

  _openDropdown(dropdown, button, menu) {
    button.classList.add(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
    dropdown.classList.add(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_OPEN);

    const card = button.closest(".settings-card");
    if (card) card.classList.add(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_OPEN);

    this._determineDropdownDirection(button, menu);
    menu.classList.add(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
    this._scrollToSelectedOption(menu);
    this.activeDropdown = dropdown;
  }

  _closeDropdown(dropdown, button, menu) {
    button.classList.remove(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
    menu.classList.remove(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
    menu.classList.remove(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_UP);
    dropdown.classList.remove(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_OPEN);

    const card = button.closest(".settings-card");
    if (card) card.classList.remove(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_OPEN);

    if (this.activeDropdown === dropdown) {
      this.activeDropdown = null;
    }
  }

  _determineDropdownDirection(button, menu) {
    const buttonRect = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - buttonRect.bottom;

    if (
      spaceBelow < SETTINGS_CONSTANTS.ANIMATION.MENU_HEIGHT_ESTIMATE &&
      buttonRect.top > SETTINGS_CONSTANTS.ANIMATION.MENU_HEIGHT_ESTIMATE
    ) {
      menu.classList.add(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_UP);
    } else {
      menu.classList.remove(SETTINGS_CONSTANTS.CLASSES.DROPDOWN_UP);
    }
  }

  _scrollToSelectedOption(menu) {
    const selectedOption = menu.querySelector(
      `.${SETTINGS_CONSTANTS.CLASSES.SELECTED}`
    );
    if (selectedOption) {
      setTimeout(() => {
        selectedOption.scrollIntoView({
          block: "nearest",
          behavior: "auto",
        });
      }, 100);
    }
  }

  _closeAllDropdowns(exceptButton) {
    Utils.getElements(
      SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN_BUTTON
    ).forEach((btn) => {
      if (btn !== exceptButton) {
        const dropdown = btn.closest(
          SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN
        );
        const menu = dropdown?.querySelector(
          SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN_MENU
        );
        if (menu) {
          btn.classList.remove(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
          menu.classList.remove(SETTINGS_CONSTANTS.CLASSES.ACTIVE);
        }
      }
    });
  }

  _setupGlobalEventListeners() {
    document.addEventListener("click", (e) => {
      if (!e.target.closest(SETTINGS_CONSTANTS.SELECTORS.CUSTOM_DROPDOWN)) {
        this._closeAllDropdowns(null);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this._closeAllDropdowns(null);
      }
    });
  }

  _reinitializeIcons() {
    setTimeout(() => {
      if (window.lucide?.createIcons) {
        window.lucide.createIcons();
      }
    }, 100);
  }
}

class ScrollNavigationManager {
  constructor() {
    this.isScrolling = false;
    this.activeLinkTimeout = null;
    this.lastActiveIndex = -1;
  }

  initialize() {
    const mainContent = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.SETTINGS_MAIN
    );
    const sections = Utils.getElements(
      SETTINGS_CONSTANTS.SELECTORS.CONTENT_SECTION
    );

    if (!mainContent || sections.length === 0) return;

    this._setupScrollObserver();
    this._setupStaggeredAnimation();
    this._setupScrollListener(mainContent, sections);
    this._setInitialActiveState(mainContent, sections);
  }

  _setupScrollObserver() {
    const observerOptions = {
      threshold: SETTINGS_CONSTANTS.ANIMATION.SCROLL_THRESHOLD,
      rootMargin: SETTINGS_CONSTANTS.ANIMATION.SCROLL_MARGIN,
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add(SETTINGS_CONSTANTS.CLASSES.REVEALED);
        }
      });
    }, observerOptions);

    Utils.getElements(SETTINGS_CONSTANTS.SELECTORS.CONTENT_SECTION).forEach(
      (section) => {
        observer.observe(section);
      }
    );
  }

  _setupStaggeredAnimation() {
    const categoryLinks = Utils.getElements(
      SETTINGS_CONSTANTS.SELECTORS.CATEGORY_LINK
    );
    categoryLinks.forEach((link, index) => {
      setTimeout(() => {
        link.classList.add(SETTINGS_CONSTANTS.CLASSES.REVEALED);
      }, SETTINGS_CONSTANTS.ANIMATION.STAGGER_DELAY + index * SETTINGS_CONSTANTS.ANIMATION.STAGGER_INCREMENT);
    });
  }

  _setupScrollListener(mainContent, sections) {
    mainContent.addEventListener(
      "scroll",
      Utils.throttle(() => this._handleScroll(mainContent, sections), 16),
      { passive: true }
    );
  }

  _handleScroll(mainContent, sections) {
    if (this.isScrolling) return;

    const scrollTop = mainContent.scrollTop;
    const scrollMiddle = scrollTop + mainContent.clientHeight / 3;
    const currentActiveIndex = this._findActiveSectionIndex(
      sections,
      scrollTop,
      scrollMiddle
    );

    if (
      currentActiveIndex !== -1 &&
      currentActiveIndex !== this.lastActiveIndex
    ) {
      this.lastActiveIndex = currentActiveIndex;
      const activeSection = sections[currentActiveIndex];
      if (activeSection) {
        this._updateActiveLink(activeSection.id, currentActiveIndex);
      }
    }
  }

  _findActiveSectionIndex(sections, scrollTop, scrollMiddle) {
    for (let index = 0; index < sections.length; index++) {
      const section = sections[index];
      const sectionTop = section.offsetTop;
      const sectionBottom = sectionTop + section.offsetHeight;

      if (scrollMiddle >= sectionTop && scrollMiddle < sectionBottom) {
        return index;
      }
      if (scrollTop >= sectionTop - 100 && scrollTop < sectionTop + 100) {
        return index;
      }
    }
    return scrollTop < 50 ? 0 : -1;
  }

  _updateActiveLink(sectionId, index) {
    if (this.activeLinkTimeout) {
      clearTimeout(this.activeLinkTimeout);
    }

    this.activeLinkTimeout = setTimeout(() => {
      const categoryLinks = Utils.getElements(
        SETTINGS_CONSTANTS.SELECTORS.CATEGORY_LINK
      );
      const targetLinks = Utils.getElements(`[href="#${sectionId}"]`);

      categoryLinks.forEach((link, idx) => {
        const isTarget =
          Array.from(targetLinks).includes(link) || idx === index;
        link.classList.toggle(SETTINGS_CONSTANTS.CLASSES.ACTIVE, isTarget);
      });
    }, SETTINGS_CONSTANTS.ANIMATION.DEBOUNCE_DELAY);
  }

  _setInitialActiveState(mainContent, sections) {
    setTimeout(() => {
      const scrollTop = mainContent.scrollTop || 0;
      const scrollMiddle = scrollTop + mainContent.clientHeight / 3;
      const activeIndex = this._findActiveSectionIndex(
        sections,
        scrollTop,
        scrollMiddle
      );

      if (activeIndex >= 0 && sections[activeIndex]) {
        this._updateActiveLink(sections[activeIndex].id, activeIndex);
      }
    }, 100);
  }

  scrollToSection(sectionId) {
    const section = Utils.getElement(`#${sectionId}`);
    const mainContent = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.SETTINGS_MAIN
    );
    if (!section || !mainContent) return;

    const sectionTop = section.offsetTop - mainContent.offsetTop - 20;
    this.isScrolling = true;

    this._updateActiveLinksForSection(sectionId);
    this._animateLinkClick(sectionId);

    mainContent.scrollTo({
      top: sectionTop,
      behavior: "smooth",
    });

    setTimeout(() => {
      this.isScrolling = false;
    }, SETTINGS_CONSTANTS.ANIMATION.SCROLL_COMPLETE_DELAY);
  }

  _updateActiveLinksForSection(sectionId) {
    const targetLinks = Utils.getElements(`[href="#${sectionId}"]`);
    const categoryLinks = Utils.getElements(
      SETTINGS_CONSTANTS.SELECTORS.CATEGORY_LINK
    );

    categoryLinks.forEach((link) => {
      const isTarget = Array.from(targetLinks).includes(link);
      link.classList.toggle(SETTINGS_CONSTANTS.CLASSES.ACTIVE, isTarget);
    });
  }

  _animateLinkClick(sectionId) {
    const targetLinks = Utils.getElements(`[href="#${sectionId}"]`);
    targetLinks.forEach((link) => {
      link.style.transform = "translateX(0) scale(0.98)";
      requestAnimationFrame(() => {
        link.style.transform = "";
      });
    });
  }
}

class HeaderManager {
  constructor() {
    this.scrollThreshold = SETTINGS_CONSTANTS.ANIMATION.SCROLL_OFFSET;
  }

  initialize() {
    const header = Utils.getElement(SETTINGS_CONSTANTS.SELECTORS.MAIN_HEADER);
    if (!header) return;

    window.addEventListener(
      "scroll",
      Utils.throttle(() => this._handleScroll(header), 16),
      { passive: true }
    );

    this._handleScroll(header);
  }

  _handleScroll(header) {
    const scrollY = window.scrollY || window.pageYOffset;
    header.classList.toggle(
      SETTINGS_CONSTANTS.CLASSES.SCROLLED,
      scrollY > this.scrollThreshold
    );
  }
}

class UserDropdownManager {
  initialize() {
    const userChip = Utils.getElement(SETTINGS_CONSTANTS.SELECTORS.USER_CHIP);
    const userDropdown = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.USER_DROPDOWN
    );
    const backdrop = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.USER_DROPDOWN_BACKDROP
    );

    if (!userChip || !userDropdown) return;

    userChip.addEventListener("click", (e) =>
      this._handleChipClick(e, userDropdown, backdrop)
    );
    if (backdrop) {
      backdrop.addEventListener("click", () =>
        this._closeDropdown(userDropdown, backdrop)
      );
    }
  }

  _handleChipClick(e, dropdown, backdrop) {
    e.stopPropagation();
    const isVisible = !dropdown.classList.contains(
      SETTINGS_CONSTANTS.CLASSES.INVISIBLE
    );

    if (isVisible) {
      this._closeDropdown(dropdown, backdrop);
    } else {
      this._openDropdown(dropdown, backdrop);
    }
  }

  _openDropdown(dropdown, backdrop) {
    dropdown.classList.remove(
      SETTINGS_CONSTANTS.CLASSES.INVISIBLE,
      "opacity-0"
    );
    if (backdrop) backdrop.classList.remove("hidden");
  }

  _closeDropdown(dropdown, backdrop) {
    dropdown.classList.add(SETTINGS_CONSTANTS.CLASSES.INVISIBLE, "opacity-0");
    if (backdrop) backdrop.classList.add("hidden");
  }
}

class AvatarManager {
  constructor(messageManager) {
    this.messageManager = messageManager;
    this.maxFileSize = APP_CONSTANTS.VALIDATION.MAX_FILE_SIZE;
  }

  initialize() {
    const avatarInput = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.AVATAR_INPUT
    );
    const avatarPreview = Utils.getElement(
      SETTINGS_CONSTANTS.SELECTORS.AVATAR_PREVIEW
    );

    if (!avatarInput || !avatarPreview) return;

    avatarInput.addEventListener("change", (e) =>
      this._handleFileSelect(e, avatarPreview)
    );
  }

  _handleFileSelect(e, preview) {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > this.maxFileSize) {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.FILE_SIZE_ERROR,
        "error"
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) =>
      this._updatePreview(preview, event.target.result);
    reader.readAsDataURL(file);
  }

  _updatePreview(preview, imageUrl) {
    preview.style.backgroundImage = `url(${imageUrl})`;
    preview.style.backgroundSize = "cover";
    preview.style.backgroundPosition = "center";
    preview.textContent = "";
  }
}

/**
 * Settings Form Manager
 * Handles form submissions and user settings updates
 * Follows Single Responsibility Principle and Dependency Inversion Principle
 */
class SettingsFormManager {
  /**
   * Creates a new SettingsFormManager instance
   * @param {MessageManager} messageManager - Message manager for notifications
   * @param {UserSettingsApiService} apiService - API service for backend communication
   */
  constructor(messageManager, apiService) {
    this.messageManager = messageManager;
    this.apiService = apiService;
    this.originalSettings = null;
  }

  /**
   * Loads user settings from the backend and populates the form
   */
  async loadUserSettings() {
    try {
      const settings = await this.apiService.getUserSettings();
      this.originalSettings = settings;
      this._populateForm(settings);
      this._updateHeaderUserInfo(settings);
    } catch (error) {
      console.error("Failed to load user settings:", error);
      this.messageManager?.show(
        "Failed to load settings. Please refresh the page.",
        "error"
      );
    }
  }

  /**
   * Populates form fields with user settings data
   * @param {Object} settings - User settings object
   * @private
   */
  _populateForm(settings) {
    this._setInputValue("userNameInput", settings.name || "");
    this._setInputValue("userEmailInput", settings.email || "");
    this._setSelectValue(
      "timezoneSelect",
      settings.timezone || "Asia/Singapore"
    );
    this._setSelectValue("currencySelect", settings.currency || "USD");
    this._setSelectValue("unitsSelect", settings.measurementSystem || "metric");
  }

  /**
   * Saves user profile information
   */
  async saveProfile() {
    try {
      const name = this._getInputValue("userNameInput");
      const email = this._getInputValue("userEmailInput");

      if (!name || !email) {
        this.messageManager?.show(
          "Name and email are required fields.",
          "error"
        );
        return;
      }

      const updatedUser = await this.apiService.updateProfile({ name, email });
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PROFILE_SAVED,
        "success"
      );
      this._updateHeaderUserInfo(updatedUser);
      this.originalSettings = { ...this.originalSettings, ...updatedUser };
    } catch (error) {
      console.error("Failed to save profile:", error);
      this.messageManager?.show(
        error.message || "Failed to save profile. Please try again.",
        "error"
      );
    }
  }

  /**
   * Resets profile form to original values
   */
  resetProfile() {
    if (!this.originalSettings) {
      this.messageManager?.show("No original settings to reset to.", "error");
      return;
    }

    this._populateForm(this.originalSettings);
    this.messageManager?.show(APP_CONSTANTS.MESSAGES.PROFILE_RESET, "success");
  }

  /**
   * Saves user preferences (currency, measurement system, timezone)
   */
  async savePreferences() {
    try {
      const currency = this._getSelectValue("currencySelect");
      const measurementSystem = this._getSelectValue("unitsSelect");
      const timezone = this._getSelectValue("timezoneSelect");

      const preferences = {
        ...(currency && { currency }),
        ...(measurementSystem && { measurementSystem }),
        ...(timezone && { timezone }),
      };

      if (Object.keys(preferences).length === 0) {
        this.messageManager?.show("No preferences to save.", "error");
        return;
      }

      const updatedUser = await this.apiService.updatePreferences(preferences);
      this.messageManager?.show("Preferences saved successfully.", "success");
      this.originalSettings = { ...this.originalSettings, ...updatedUser };
    } catch (error) {
      console.error("Failed to save preferences:", error);
      this.messageManager?.show(
        error.message || "Failed to save preferences. Please try again.",
        "error"
      );
    }
  }

  /**
   * Changes user password
   */
  async changePassword() {
    try {
      const current = this._getInputValue("currentPassword");
      const newPass = this._getInputValue("newPassword");
      const confirm = this._getInputValue("confirmPassword");

      if (!this._validatePasswordFields(current, newPass, confirm)) {
        return;
      }

      await this.apiService.updatePassword(current, newPass);
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PASSWORD_UPDATED,
        "success"
      );
      this._clearPasswordFields();
    } catch (error) {
      console.error("Failed to change password:", error);
      this.messageManager?.show(
        error.message || "Failed to change password. Please try again.",
        "error"
      );
    }
  }

  /**
   * Exports user data
   */
  async exportData() {
    try {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.EXPORT_PREPARING,
        "success"
      );

      const settings = await this.apiService.getUserSettings();
      const dataStr = JSON.stringify(settings, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `user-data-${
        new Date().toISOString().split("T")[0]
      }.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setTimeout(() => {
        this.messageManager?.show(
          APP_CONSTANTS.MESSAGES.EXPORT_READY,
          "success"
        );
      }, 500);
    } catch (error) {
      console.error("Failed to export data:", error);
      this.messageManager?.show(
        "Failed to export data. Please try again.",
        "error"
      );
    }
  }

  /**
   * Deletes user account
   */
  async deleteAccount() {
    if (!confirm(APP_CONSTANTS.MESSAGES.DELETE_CONFIRM)) return;
    if (!confirm(APP_CONSTANTS.MESSAGES.DELETE_FINAL)) return;

    try {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.DELETE_PROCESSING,
        "error"
      );
      await this.apiService.deleteAccount();
      setTimeout(() => {
        window.location.href = "/auth";
      }, 2000);
    } catch (error) {
      console.error("Failed to delete account:", error);
      this.messageManager?.show(
        error.message || "Failed to delete account. Please try again.",
        "error"
      );
    }
  }

  _validatePasswordFields(current, newPass, confirm) {
    if (!current || !newPass || !confirm) {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PASSWORD_REQUIRED,
        "error"
      );
      return false;
    }

    if (newPass !== confirm) {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PASSWORD_MISMATCH,
        "error"
      );
      return false;
    }

    if (newPass.length < APP_CONSTANTS.VALIDATION.MIN_PASSWORD_LENGTH) {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PASSWORD_TOO_SHORT,
        "error"
      );
      return false;
    }

    return true;
  }

  _clearPasswordFields() {
    this._setInputValue("currentPassword", "");
    this._setInputValue("newPassword", "");
    this._setInputValue("confirmPassword", "");
  }

  /**
   * Updates header user information display
   * @param {Object} userData - User data object
   * @private
   */
  _updateHeaderUserInfo(userData) {
    const userNameEl = Utils.getElement("#userName");
    const userTimezoneEl = Utils.getElement("#userTimezone");
    if (userNameEl && userData.name) userNameEl.textContent = userData.name;
    if (userTimezoneEl && userData.timezone) {
      // Extract timezone abbreviation from full timezone string
      const timezoneMatch = userData.timezone.match(/GMT([+-]\d+)/);
      userTimezoneEl.textContent = timezoneMatch
        ? timezoneMatch[0]
        : userData.timezone;
    }
  }

  _getInputValue(id) {
    const element = Utils.getElement(`#${id}`);
    return element?.value || "";
  }

  _setInputValue(id, value) {
    const element = Utils.getElement(`#${id}`);
    if (element) element.value = value;
  }

  _getSelectValue(id) {
    const element = Utils.getElement(`#${id}`);
    return element?.value || "";
  }

  _setSelectValue(id, value) {
    const element = Utils.getElement(`#${id}`);
    if (element) element.value = value;
  }
}

class SidebarManager {
  toggleSidebar() {
    if (window.innerWidth <= 768) return;

    const sidebar = Utils.getElement("#settingsSidebar");
    const toggle = Utils.getElement("#sidebarToggle");
    if (!sidebar || !toggle) return;

    const isExpanded = sidebar.classList.contains("expanded");
    sidebar.classList.toggle("expanded", !isExpanded);
    toggle.classList.toggle(SETTINGS_CONSTANTS.CLASSES.ACTIVE, !isExpanded);

    this._reinitializeIcons();
  }

  _reinitializeIcons() {
    setTimeout(() => {
      if (window.lucide?.createIcons) {
        window.lucide.createIcons();
      }
    }, 100);
  }
}

/**
 * Settings Controller
 * Main controller that orchestrates all settings page functionality
 * Follows Dependency Inversion Principle by depending on abstractions
 */
class SettingsController {
  /**
   * Creates a new SettingsController instance
   */
  constructor() {
    this.messageManager = new MessageManager(
      SETTINGS_CONSTANTS.SELECTORS.MESSAGE_CONTAINER
    );
    this.apiService = new UserSettingsApiService();
    this.dropdownManager = new DropdownManager();
    this.scrollNavManager = new ScrollNavigationManager();
    this.headerManager = new HeaderManager();
    this.userDropdownManager = new UserDropdownManager();
    this.avatarManager = new AvatarManager(this.messageManager);
    this.formManager = new SettingsFormManager(
      this.messageManager,
      this.apiService
    );
    this.sidebarManager = new SidebarManager();
  }

  /**
   * Initializes all settings page functionality
   */
  initialize() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () =>
        this._initializeAll()
      );
    } else {
      this._initializeAll();
    }
  }

  /**
   * Initializes all managers and loads user settings
   * @private
   */
  async _initializeAll() {
    this.dropdownManager.initialize(this.messageManager);
    this.scrollNavManager.initialize();
    this.headerManager.initialize();
    this.userDropdownManager.initialize();
    this.avatarManager.initialize();
    this._initializeIcons();
    this._exposeGlobalFunctions();
    await this.formManager.loadUserSettings();
  }

  _initializeIcons() {
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }

  /**
   * Exposes global functions for inline event handlers
   * @private
   */
  _exposeGlobalFunctions() {
    window.scrollToSection = (sectionId) =>
      this.scrollNavManager.scrollToSection(sectionId);
    window.saveProfile = () => this.formManager.saveProfile();
    window.resetProfile = () => this.formManager.resetProfile();
    window.savePreferences = () => this.formManager.savePreferences();
    window.changePassword = () => this.formManager.changePassword();
    window.exportData = () => this.formManager.exportData();
    window.deleteAccount = () => this.formManager.deleteAccount();
    window.toggleSidebar = () => this.sidebarManager.toggleSidebar();
  }
}

const settingsController = new SettingsController();
settingsController.initialize();
