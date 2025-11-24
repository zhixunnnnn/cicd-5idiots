/**
 * Settings page functionality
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
};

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

class SettingsFormManager {
  constructor(messageManager) {
    this.messageManager = messageManager;
  }

  saveProfile() {
    const name = this._getInputValue("userNameInput");
    const email = this._getInputValue("userEmailInput");
    const timezone = this._getSelectValue("timezoneSelect");

    setTimeout(() => {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PROFILE_SAVED,
        "success"
      );
      this._updateHeaderUserInfo(name, timezone);
    }, 500);
  }

  resetProfile() {
    this._setInputValue("userNameInput", "Explorer");
    this._setInputValue("userEmailInput", "explorer@kosui.com");
    this._setSelectValue("timezoneSelect", "GMT+8");
    this.messageManager?.show(APP_CONSTANTS.MESSAGES.PROFILE_RESET, "success");
  }

  changePassword() {
    const current = this._getInputValue("currentPassword");
    const newPass = this._getInputValue("newPassword");
    const confirm = this._getInputValue("confirmPassword");

    if (!this._validatePasswordFields(current, newPass, confirm)) {
      return;
    }

    setTimeout(() => {
      this.messageManager?.show(
        APP_CONSTANTS.MESSAGES.PASSWORD_UPDATED,
        "success"
      );
      this._clearPasswordFields();
    }, 500);
  }

  exportData() {
    this.messageManager?.show(
      APP_CONSTANTS.MESSAGES.EXPORT_PREPARING,
      "success"
    );
    setTimeout(() => {
      this.messageManager?.show(APP_CONSTANTS.MESSAGES.EXPORT_READY, "success");
    }, 1500);
  }

  deleteAccount() {
    if (!confirm(APP_CONSTANTS.MESSAGES.DELETE_CONFIRM)) return;
    if (!confirm(APP_CONSTANTS.MESSAGES.DELETE_FINAL)) return;

    this.messageManager?.show(
      APP_CONSTANTS.MESSAGES.DELETE_PROCESSING,
      "error"
    );
    setTimeout(() => {
      window.location.href = "/auth";
    }, 2000);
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

  _updateHeaderUserInfo(name, timezone) {
    const userNameEl = Utils.getElement("#userName");
    const userTimezoneEl = Utils.getElement("#userTimezone");
    if (userNameEl) userNameEl.textContent = name;
    if (userTimezoneEl) userTimezoneEl.textContent = timezone;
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

class SettingsController {
  constructor() {
    this.messageManager = new MessageManager(
      SETTINGS_CONSTANTS.SELECTORS.MESSAGE_CONTAINER
    );
    this.dropdownManager = new DropdownManager();
    this.scrollNavManager = new ScrollNavigationManager();
    this.headerManager = new HeaderManager();
    this.userDropdownManager = new UserDropdownManager();
    this.avatarManager = new AvatarManager(this.messageManager);
    this.formManager = new SettingsFormManager(this.messageManager);
    this.sidebarManager = new SidebarManager();
  }

  initialize() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () =>
        this._initializeAll()
      );
    } else {
      this._initializeAll();
    }
  }

  _initializeAll() {
    this.dropdownManager.initialize(this.messageManager);
    this.scrollNavManager.initialize();
    this.headerManager.initialize();
    this.userDropdownManager.initialize();
    this.avatarManager.initialize();
    this._initializeIcons();
    this._exposeGlobalFunctions();
  }

  _initializeIcons() {
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }

  _exposeGlobalFunctions() {
    window.scrollToSection = (sectionId) =>
      this.scrollNavManager.scrollToSection(sectionId);
    window.saveProfile = () => this.formManager.saveProfile();
    window.resetProfile = () => this.formManager.resetProfile();
    window.changePassword = () => this.formManager.changePassword();
    window.exportData = () => this.formManager.exportData();
    window.deleteAccount = () => this.formManager.deleteAccount();
    window.toggleSidebar = () => this.sidebarManager.toggleSidebar();
  }
}

const settingsController = new SettingsController();
settingsController.initialize();
