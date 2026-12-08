let activePopup;

const handleEscUp = (evt) => {
  if (evt.key === "Escape") {
    closeModalWindow(activePopup);
  }
};

export const openModalWindow = (modalWindow) => {
  if (activePopup) {
    closeModalWindow(activePopup);
  }

  activePopup = modalWindow;
  modalWindow.classList.add("popup_is-opened");
  document.addEventListener("keyup", handleEscUp);
};

export const closeModalWindow = (modalWindow) => {
  modalWindow.classList.remove("popup_is-opened");

  if (modalWindow === activePopup) {
    activePopup = null;
    document.removeEventListener("keyup", handleEscUp);
  }
};

export const setCloseModalWindowEventListeners = (modalWindow) => {
  const closeButton = modalWindow.querySelector(".popup__close");

  closeButton.addEventListener("click", () => closeModalWindow(modalWindow));

  modalWindow.addEventListener("mousedown", (evt) => {
    if (evt.target === modalWindow) {
      closeModalWindow(modalWindow);
    }
  });
};
