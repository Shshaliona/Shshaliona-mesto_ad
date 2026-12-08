const getErrorElement = (form, input, settings) =>
  form.querySelector(`#${input.id + settings.errorIdSuffix}`);

const renderInputError = (form, input, message, settings) => {
  const hasError = Boolean(message);
  const error = getErrorElement(form, input, settings);

  input.classList.toggle(settings.inputErrorClass, hasError);
  error.textContent = message;
  error.classList.toggle(settings.errorClass, hasError);
};

const checkInputValidity = (form, input, settings) => {
  if (input.validity.patternMismatch && input.dataset.errorMessage) {
    input.setCustomValidity(input.dataset.errorMessage);
  }

  renderInputError(form, input, input.validationMessage, settings);
};

const setButtonState = (button, disabled, settings) => {
  button.classList.toggle(settings.inactiveButtonClass, disabled);
  button.disabled = disabled;
};

const toggleButtonState = (inputs, button, settings) => {
  setButtonState(button, inputs.some((input) => !input.validity.valid), settings);
};

const resetInputValidity = (input) => {
  input.setCustomValidity("");
};

const setEventListeners = (form, settings) => {
  const inputs = Array.from(form.querySelectorAll(settings.inputSelector));
  const button = form.querySelector(settings.submitButtonSelector);

  toggleButtonState(inputs, button, settings);

  const validateInput = (evt) => {
    const input = evt.currentTarget;

    if (evt.type === "input") {
      resetInputValidity(input);
    }

    checkInputValidity(form, input, settings);
    toggleButtonState(inputs, button, settings);
  };

  inputs.forEach((input) => {
    input.addEventListener("input", validateInput);
    input.addEventListener(settings.updateEvent, validateInput);
  });

  form.addEventListener("submit", (evt) => {
    if (button.disabled || inputs.some((input) => !input.validity.valid)) {
      evt.preventDefault();
    }
  });
};

export const clearValidation = (form, settings) => {
  form.querySelectorAll(settings.inputSelector).forEach((input) => {
    resetInputValidity(input);
    renderInputError(form, input, "", settings);
  });

  setButtonState(form.querySelector(settings.submitButtonSelector), true, settings);
};

export const enableValidation = (settings) => {
  document.querySelectorAll(settings.formSelector).forEach((form) => {
    setEventListeners(form, settings);
  });
};
