/**
 * @vitest-environment jsdom
 */

import { beforeEach, describe, expect, it } from "vitest";
import { clearValidation, enableValidation } from "./validation.js";

const validationSettings = {
  formSelector: ".test-form",
  inputSelector: ".test-input",
  submitButtonSelector: ".test-submit",
  inactiveButtonClass: "test-submit_disabled",
  inputErrorClass: "test-input_error",
  errorClass: "test-error_visible",
};

const customErrorMessage =
  "Разрешены только латинские, кириллические буквы, знаки дефиса и пробелы";

const renderTestForm = () => {
  document.body.innerHTML = `
    <form class="test-form" name="new-place" novalidate>
      <label>
        <input
          id="place-name"
          class="test-input"
          type="text"
          minlength="2"
          maxlength="30"
          pattern="[A-Za-zА-Яа-яЁё\\s\\-]+"
          data-error-message="${customErrorMessage}"
          required
        />
        <span class="test-error" id="place-name-error"></span>
      </label>
      <label>
        <input
          id="place-link"
          class="test-input"
          type="url"
          required
        />
        <span class="test-error" id="place-link-error"></span>
      </label>
      <button class="test-submit" type="submit">Создать</button>
    </form>
  `;
};

const getFormElements = () => {
  const formElement = document.querySelector(".test-form");

  return {
    formElement,
    nameInput: formElement.querySelector("#place-name"),
    linkInput: formElement.querySelector("#place-link"),
    nameError: formElement.querySelector("#place-name-error"),
    linkError: formElement.querySelector("#place-link-error"),
    submitButton: formElement.querySelector(".test-submit"),
  };
};

const fillInput = (inputElement, value) => {
  inputElement.value = value;
  inputElement.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("Модуль validation.js", () => {
  beforeEach(() => {
    renderTestForm();
  });

  it("экспортирует только функции enableValidation и clearValidation", async () => {
    const moduleExports = Object.keys(await import("./validation.js")).sort();

    expect(moduleExports).toEqual(["clearValidation", "enableValidation"]);
  });

  it("отключает кнопку отправки при включении валидации, если поля пустые", () => {
    const { submitButton } = getFormElements();

    enableValidation(validationSettings);

    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains("test-submit_disabled")).toBe(true);
  });

  it("включает кнопку отправки, когда все поля валидны", () => {
    const { nameInput, linkInput, submitButton } = getFormElements();

    enableValidation(validationSettings);
    fillInput(nameInput, "Байкал");
    fillInput(linkInput, "https://example.com/image.jpg");

    expect(submitButton.disabled).toBe(false);
    expect(submitButton.classList.contains("test-submit_disabled")).toBe(false);
  });

  it("показывает кастомную ошибку для поля с недопустимыми символами", () => {
    const { nameInput, linkInput, nameError, submitButton } = getFormElements();

    enableValidation(validationSettings);
    fillInput(linkInput, "https://example.com/image.jpg");
    fillInput(nameInput, "Байкал!");

    expect(nameInput.classList.contains("test-input_error")).toBe(true);
    expect(nameError.classList.contains("test-error_visible")).toBe(true);
    expect(nameError.textContent).toBe(customErrorMessage);
    expect(nameInput.validationMessage).toBe(customErrorMessage);
    expect(submitButton.disabled).toBe(true);
  });

  it("показывает стандартную браузерную ошибку, если ошибка не связана с pattern", () => {
    const { nameInput, nameError } = getFormElements();

    enableValidation(validationSettings);
    fillInput(nameInput, "");

    expect(nameInput.classList.contains("test-input_error")).toBe(true);
    expect(nameError.classList.contains("test-error_visible")).toBe(true);
    expect(nameError.textContent).toBe(nameInput.validationMessage);
    expect(nameError.textContent).not.toBe(customErrorMessage);
  });

  it("скрывает ошибку поля после исправления значения", () => {
    const { nameInput, linkInput, nameError, submitButton } = getFormElements();

    enableValidation(validationSettings);
    fillInput(linkInput, "https://example.com/image.jpg");
    fillInput(nameInput, "Байкал!");
    fillInput(nameInput, "Байкал");

    expect(nameInput.classList.contains("test-input_error")).toBe(false);
    expect(nameError.classList.contains("test-error_visible")).toBe(false);
    expect(nameError.textContent).toBe("");
    expect(submitButton.disabled).toBe(false);
  });

  it("отключает кнопку при невалидной ссылке", () => {
    const { nameInput, linkInput, linkError, submitButton } = getFormElements();

    enableValidation(validationSettings);
    fillInput(nameInput, "Байкал");
    fillInput(linkInput, "not-a-link");

    expect(linkInput.classList.contains("test-input_error")).toBe(true);
    expect(linkError.classList.contains("test-error_visible")).toBe(true);
    expect(submitButton.disabled).toBe(true);
  });

  it("показывает асинхронную ошибку поля через стандартный механизм валидации", () => {
    const { nameInput, linkInput, linkError, submitButton } = getFormElements();

    enableValidation(validationSettings);
    fillInput(nameInput, "Байкал");
    linkInput.dataset.asyncError = "true";
    linkInput.setCustomValidity("Ссылка должна вести на изображение");
    linkInput.dispatchEvent(new Event("validation:update", { bubbles: true }));

    expect(linkInput.classList.contains("test-input_error")).toBe(true);
    expect(linkError.classList.contains("test-error_visible")).toBe(true);
    expect(linkError.textContent).toBe("Ссылка должна вести на изображение");
    expect(submitButton.disabled).toBe(true);
  });

  it("очищает ошибки формы и снова делает кнопку неактивной", () => {
    const { formElement, nameInput, linkInput, nameError, submitButton } =
      getFormElements();

    enableValidation(validationSettings);
    fillInput(linkInput, "https://example.com/image.jpg");
    fillInput(nameInput, "Байкал!");
    nameInput.dataset.asyncError = "true";

    clearValidation(formElement, validationSettings);

    expect(nameInput.classList.contains("test-input_error")).toBe(false);
    expect(nameError.classList.contains("test-error_visible")).toBe(false);
    expect(nameError.textContent).toBe("");
    expect(nameInput.validationMessage).not.toBe(customErrorMessage);
    expect(nameInput.dataset.asyncError).toBeUndefined();
    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains("test-submit_disabled")).toBe(true);
  });
});
